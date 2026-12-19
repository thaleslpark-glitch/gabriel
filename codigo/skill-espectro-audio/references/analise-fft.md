# Análise: AnalyserNode, FFT, bandas log, picos, escalas, beat

## AnalyserNode (Web Audio)
| Propriedade | Padrão | Notas |
|---|---|---|
| `fftSize` | 2048 | potência de 2 de 32 a 32768; `frequencyBinCount = fftSize/2` |
| `smoothingTimeConstant` | 0.8 | média exponencial entre frames (0 = sem suavização, 0.9 = muito lento) |
| `minDecibels` / `maxDecibels` | −100 / −30 | só afetam `getByteFrequencyData` (mapeamento para 0..255) |
- Métodos: `getFloatFrequencyData(Float32Array)` (dB), `getByteFrequencyData(Uint8Array)` (0..255 já escalado),
  `getFloatTimeDomainData` (−1..1), `getByteTimeDomainData` (128 = zero).
- Janela Blackman fixa (spec). Resolução: `fs/fftSize` Hz por bin (48 kHz/2048 = 23,4 Hz — grave pobre;
  8192 → 5,9 Hz, mas mais latência/menos resposta).
- Frequência do bin k: `f = k · fs / fftSize`. Bin de f: `k = round(f · fftSize / fs)`.
- Para o osciloscópio use `fftSize` = nº de amostras que quer mostrar (2048 ≈ 43 ms a 48 kHz).
- Para estéreo (Lissajous/vectorscope): `ChannelSplitterNode(2)` → dois analysers.
- `smoothingTimeConstant` baixo (0.3–0.5) + picos com queda = barras "nervosas" estilo anos 2000.

## Bandas logarítmicas
```js
// N bandas entre fMin e fMax, espaçamento log; cada banda = máximo (ou média de potência) dos bins
function makeBands(n, fMin, fMax, fs, fftSize) {
  const edges = [];
  for (let i = 0; i <= n; i++) edges.push(fMin * Math.pow(fMax / fMin, i / n));
  return edges.slice(0, -1).map((lo, i) => {
    const hi = edges[i + 1];
    let a = Math.floor(lo * fftSize / fs), b = Math.ceil(hi * fftSize / fs);
    if (b <= a) b = a + 1;                       // graves: banda menor que 1 bin → usa 1 bin (ou interpola)
    return [a, Math.min(b, fftSize / 2)];
  });
}
function bandLevels(dbData, bands, out, minDb = -90, maxDb = -20) {
  for (let i = 0; i < bands.length; i++) {
    const [a, b] = bands[i];
    let m = -Infinity; for (let k = a; k < b; k++) if (dbData[k] > m) m = dbData[k];
    out[i] = Math.min(1, Math.max(0, (m - minDb) / (maxDb - minDb)));
  }
}
```
- Típico: 16–20 bandas (retrô), 32/64 (moderno), 1/3 de oitava = 31 bandas de 20 Hz a 20 kHz (ISO).
- Graves com poucos bins: use `fftSize` maior ou interpolação entre bins (bandas "duplicadas" ficam com degrau).
- Inclinação (tilt) +3 dB/oitava (`db += 3·log2(f/1000)`) deixa música "rosa" visualmente plana; opção "pesagem A".

## Picos com queda (peak hold + falloff)
```js
// por banda: level 0..1; dt em segundos
if (level >= peak[i]) { peak[i] = level; hold[i] = 0.5; vel[i] = 0; }
else if (hold[i] > 0) hold[i] -= dt;
else { vel[i] += 1.5 * dt; peak[i] = Math.max(0, peak[i] - vel[i] * dt); }   // gravidade
// barras também caem suave: bar[i] = Math.max(level, bar[i] - 2.5 * dt)
```

## Escalas
- **Frequência**: log (padrão musical), linear (debug), Bark/Mel (perceptual: `mel = 2595·log10(1+f/700)`).
- **Amplitude**: dB (padrão), linear (barras "estouram" demais), raiz (meio-termo).
- Eixo e grade opcionais: 50/100/200/500/1k/2k/5k/10k Hz; linhas a cada 10 dB.

## Detecção de beat (energia dos graves)
```js
// bass = energia média dos bins 40–150 Hz (linear: 10^(dB/10))
hist.push(bass); if (hist.length > 43) hist.shift();       // ~0,7 s a 60 fps
const avg = hist.reduce((s, v) => s + v, 0) / hist.length;
const variance = hist.reduce((s, v) => s + (v - avg) ** 2, 0) / hist.length;
const C = 1.5 - 0.0025 * variance / (avg * avg + 1e-9);     // limiar adaptativo (heurística clássica)
beat = bass > Math.max(1.3, C) * avg && now - lastBeat > 0.25;
if (beat) lastBeat = now;
beatEnv = beat ? 1 : beatEnv * Math.exp(-dt / 0.15);          // envelope para animar (pulso, zoom)
```
- Use dados **sem** smoothing do analyser (um analyser separado com `smoothingTimeConstant = 0`) para o beat.
- Mais robusto: spectral flux (soma das diferenças positivas entre frames) com média móvel e mediana.
- Nível geral (`rms` do time domain) para sensibilidade automática (AGC lento: normalizar pelo máximo dos últimos 5 s).
