#!/usr/bin/env python3
"""Compara o espectro de dois áudios (referência x synth) e gera uma imagem + métricas.

Uso:
    python3 comparar_espectro.py referencia.wav synth.wav [-o comparacao.png] [--seg 0 4] [--fmax 20000]

Dependências: numpy, scipy, matplotlib (obrigatórias); soundfile ou librosa (opcionais, para mp3/flac/ogg).
Saída: PNG com 5 painéis (espectrograma ref, espectrograma synth, diferença em dB, espectro médio
sobreposto, envelope RMS) e um resumo de métricas no terminal (também salvo em <saida>.txt).
"""
import argparse
import sys

import numpy as np
from scipy import signal

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402


def carregar(caminho, sr_alvo=None):
    """Retorna (mono float32, sr). Tenta soundfile, depois librosa, depois scipy (só WAV)."""
    x = sr = None
    try:
        import soundfile as sf
        x, sr = sf.read(caminho, dtype="float32", always_2d=True)
        x = x.mean(axis=1)
    except Exception:
        try:
            import librosa
            x, sr = librosa.load(caminho, sr=None, mono=True)
        except Exception:
            from scipy.io import wavfile
            sr, d = wavfile.read(caminho)
            if d.dtype.kind == "i":
                d = d.astype(np.float32) / float(np.iinfo(d.dtype).max)
            elif d.dtype.kind == "u":
                d = (d.astype(np.float32) - 128.0) / 128.0
            x = d.astype(np.float32)
            if x.ndim > 1:
                x = x.mean(axis=1)
    if sr_alvo and sr != sr_alvo:
        g = np.gcd(int(sr), int(sr_alvo))
        x = signal.resample_poly(x, int(sr_alvo) // g, int(sr) // g).astype(np.float32)
        sr = sr_alvo
    return x, int(sr)


def recortar(x, sr, seg):
    if seg is None:
        return x
    a, b = int(seg[0] * sr), int(seg[1] * sr)
    return x[a:b]


def normalizar_rms(x):
    rms = np.sqrt(np.mean(x ** 2)) + 1e-12
    return x / rms * 0.1  # -20 dBFS RMS: compara timbre, não volume


def espectrograma(x, sr, nfft=4096):
    f, t, S = signal.stft(x, fs=sr, window="hann", nperseg=nfft, noverlap=nfft * 3 // 4)
    return f, t, 20 * np.log10(np.abs(S) + 1e-9)


def espectro_medio(x, sr, nfft=8192):
    f, p = signal.welch(x, fs=sr, window="hann", nperseg=min(nfft, len(x)))
    return f, 10 * np.log10(p + 1e-20)


def suavizar_oitava(f, db, fracao=6):
    """Suavização em 1/fracao de oitava (lê melhor que a curva crua)."""
    out = np.empty_like(db)
    p = 10 ** (db / 10)
    for i, fc in enumerate(f):
        if fc <= 0:
            out[i] = db[i]
            continue
        lo, hi = fc * 2 ** (-0.5 / fracao), fc * 2 ** (0.5 / fracao)
        m = (f >= lo) & (f <= hi)
        out[i] = 10 * np.log10(p[m].mean() + 1e-20)
    return out


def metricas(x, sr):
    f, db = espectro_medio(x, sr)
    p = 10 ** (db / 10)
    centroide = float((f * p).sum() / (p.sum() + 1e-20))
    acum = np.cumsum(p) / (p.sum() + 1e-20)
    rolloff = float(f[np.searchsorted(acum, 0.85)])
    pico = float(np.max(np.abs(x)) + 1e-12)
    rms = float(np.sqrt(np.mean(x ** 2)) + 1e-12)
    crest = 20 * np.log10(pico / rms)
    planicidade = float(np.exp(np.mean(np.log(p + 1e-20))) / (np.mean(p) + 1e-20))
    return {"centroide_hz": centroide, "rolloff85_hz": rolloff, "crest_db": crest, "planicidade": planicidade}


BANDAS = [(20, 60, "sub"), (60, 250, "grave"), (250, 500, "médio-grave"), (500, 2000, "médio"),
          (2000, 4000, "médio-agudo"), (4000, 8000, "presença"), (8000, 20000, "brilho/ar")]


def diff_bandas(fa, da, fb, db_):
    linhas = []
    pa, pb = 10 ** (da / 10), 10 ** (db_ / 10)
    for lo, hi, nome in BANDAS:
        ma, mb = (fa >= lo) & (fa < hi), (fb >= lo) & (fb < hi)
        if not ma.any() or not mb.any():
            continue
        ea = 10 * np.log10(pa[ma].mean() + 1e-20)
        eb = 10 * np.log10(pb[mb].mean() + 1e-20)
        linhas.append((nome, lo, hi, eb - ea))
    return linhas


def envelope_rms(x, sr, janela_ms=10):
    n = max(1, int(sr * janela_ms / 1000))
    k = len(x) // n
    if k == 0:
        return np.array([0.0]), np.array([-120.0])
    e = np.sqrt(np.mean(x[: k * n].reshape(k, n) ** 2, axis=1))
    return np.arange(k) * n / sr, 20 * np.log10(e + 1e-9)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("referencia")
    ap.add_argument("synth")
    ap.add_argument("-o", "--saida", default="comparacao.png")
    ap.add_argument("--seg", nargs=2, type=float, metavar=("INI", "FIM"), help="trecho em segundos (ambos)")
    ap.add_argument("--fmax", type=float, default=20000)
    ap.add_argument("--nfft", type=int, default=4096)
    ap.add_argument("--sem-normalizar", action="store_true", help="não igualar RMS antes de comparar")
    a = ap.parse_args()

    xr, sr = carregar(a.referencia)
    xs, _ = carregar(a.synth, sr_alvo=sr)
    xr, xs = recortar(xr, sr, a.seg), recortar(xs, sr, a.seg)
    n = min(len(xr), len(xs))
    if n < a.nfft:
        sys.exit("Áudio curto demais para o nfft escolhido.")
    xr, xs = xr[:n], xs[:n]
    if not a.sem_normalizar:
        xr, xs = normalizar_rms(xr), normalizar_rms(xs)

    f, t, Sr = espectrograma(xr, sr, a.nfft)
    _, _, Ss = espectrograma(xs, sr, a.nfft)
    fa, da = espectro_medio(xr, sr)
    fb, dbs = espectro_medio(xs, sr)
    das, dbss = suavizar_oitava(fa, da), suavizar_oitava(fb, dbs)
    tr, er = envelope_rms(xr, sr)
    ts, es = envelope_rms(xs, sr)

    fmin = 20
    vmax = max(Sr.max(), Ss.max())
    vmin = vmax - 90
    fig, ax = plt.subplots(5, 1, figsize=(12, 18), constrained_layout=True)
    for i, (S, nome) in enumerate([(Sr, "REFERÊNCIA"), (Ss, "SYNTH")]):
        im = ax[i].pcolormesh(t, f, S, shading="auto", vmin=vmin, vmax=vmax, cmap="magma")
        ax[i].set_yscale("log"); ax[i].set_ylim(fmin, a.fmax)
        ax[i].set_title(f"Espectrograma — {nome} (dB, escala log de frequência)")
        ax[i].set_ylabel("Hz"); fig.colorbar(im, ax=ax[i])
    D = np.clip(Ss - Sr, -30, 30)
    im = ax[2].pcolormesh(t, f, D, shading="auto", cmap="coolwarm", vmin=-30, vmax=30)
    ax[2].set_yscale("log"); ax[2].set_ylim(fmin, a.fmax)
    ax[2].set_title("Diferença SYNTH − REFERÊNCIA (vermelho = synth mais forte, azul = mais fraco)")
    ax[2].set_ylabel("Hz"); ax[2].set_xlabel("s"); fig.colorbar(im, ax=ax[2])
    ax[3].semilogx(fa, das, label="referência", lw=1.6)
    ax[3].semilogx(fb, dbss, label="synth", lw=1.6)
    ax[3].set_xlim(fmin, a.fmax); ax[3].grid(True, which="both", alpha=0.3)
    ax[3].set_title("Espectro médio (Welch, suavizado 1/6 oitava)"); ax[3].set_xlabel("Hz"); ax[3].set_ylabel("dB")
    for lo, _, nome in BANDAS:
        ax[3].axvline(lo, color="gray", alpha=0.2)
    ax[3].legend()
    ax[4].plot(tr, er, label="referência"); ax[4].plot(ts, es, label="synth")
    ax[4].set_ylim(-80, max(er.max(), es.max()) + 3); ax[4].grid(alpha=0.3)
    ax[4].set_title("Envelope RMS (10 ms) — ataque, decay, sustain, release, ecos"); ax[4].set_xlabel("s")
    ax[4].set_ylabel("dB"); ax[4].legend()
    fig.savefig(a.saida, dpi=110)

    mr, ms = metricas(xr, sr), metricas(xs, sr)
    piso = vmax - 80  # ignora diferenças abaixo do piso de ruído (senão o LSD explode no silêncio)
    Dl = np.maximum(Ss, piso) - np.maximum(Sr, piso)
    lsd = float(np.sqrt(np.mean(Dl[(f >= fmin) & (f <= a.fmax)] ** 2)))
    linhas = [f"Imagem: {a.saida}", f"Taxa: {sr} Hz, trecho: {n / sr:.2f} s, normalizado RMS: {not a.sem_normalizar}",
              "", f"{'métrica':<16}{'referência':>14}{'synth':>14}"]
    for k in mr:
        linhas.append(f"{k:<16}{mr[k]:>14.4g}{ms[k]:>14.4g}")
    linhas += ["", f"Distância espectral log (LSD, dB): {lsd:.2f}  (< 6 parecido; > 12 bem diferente)", "",
               "Diferença por banda (synth − ref, dB):"]
    for nome, lo, hi, d in diff_bandas(fa, da, fb, dbs):
        aviso = "  <-- ajustar" if abs(d) > 3 else ""
        linhas.append(f"  {nome:<12} {lo:>5}-{hi:<5} Hz {d:+6.1f}{aviso}")
    txt = "\n".join(linhas)
    print(txt)
    with open(a.saida.rsplit(".", 1)[0] + ".txt", "w", encoding="utf-8") as fh:
        fh.write(txt + "\n")


if __name__ == "__main__":
    main()
