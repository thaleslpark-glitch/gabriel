// Roda Camelot (web) — porta do VST3 RodaCamelot (JUCE, dez/2026): roda do WheelComponent, leitura do centro (Camelot.cpp),
// tom do arquivo do FileAnalyzer (HPCP do bpm_key.py + perfil bgate + histograma do baixo) e as relações do SuggestPanel.
// Ficou de fora: ligação com o Ableton Live, análise ao vivo do ChromaEngine (aqui a leitura é do clipe inteiro),
// biblioteca de músicas do disco e o reamostrador de seno janelado (aqui é linear).
(function () {
  'use strict';

  // ------------------------------------------------------------ geometria da roda (Camelot.cpp)
  const mod = (a, m) => ((a % m) + m) % m;
  const wrapKey = k => mod(k - 1, 12) + 1;
  const pcAt = p => mod(2 + 7 * (p - 8), 12);
  function positionOf(pc) { pc = mod(pc, 12); for (let p = 1; p <= 12; p++) if (pcAt(p) === pc) return p; return 1; }
  function pcsOf(key) { const r = []; for (let i = 0; i < 7; i++) r.push(pcAt(key - 3 + i)); return r; }
  const contains = (key, pc) => pcsOf(key).indexOf(mod(pc, 12)) >= 0;
  const majorTonic = key => pcAt(key - 2);
  const minorTonic = key => pcAt(key + 1);
  const keyOfMajorTonic = pc => wrapKey(positionOf(pc) + 2);
  const keyOfMinorTonic = pc => wrapKey(positionOf(pc) - 1);
  const NOMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const NOMES_PT = ['Dó', 'Dó#', 'Ré', 'Ré#', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Lá#', 'Si'];
  const noteName = pc => NOMES[mod(pc, 12)];
  const noteNamePt = pc => NOMES_PT[mod(pc, 12)];
  const keyLabel = (key, letter) => key + letter;
  const keyNote = (key, letter) => letter === 'A' ? noteName(minorTonic(key)) + 'm' : noteName(majorTonic(key));
  function nomeLongo(key, letter) {
    return letter === 'A' ? noteNamePt(minorTonic(key)) + ' menor' : noteNamePt(majorTonic(key)) + ' maior';
  }
  function parseTom(s) {
    const m = /^\s*(\d{1,2})\s*([ABab])\s*$/.exec(String(s || ''));
    if (!m) return null;
    const key = +m[1];
    return key >= 1 && key <= 12 ? { key, letter: m[2].toUpperCase() } : null;
  }

  // Os tons que combinam (SuggestPanel/combina): o mesmo, o relativo (A<->B) e ±1 na mesma letra.
  function combinam(key, letter) {
    const outra = letter === 'A' ? 'B' : 'A';
    return [
      { key, letter, rel: 'mesmo tom' },
      { key, letter: outra, rel: 'relativo ' + (outra === 'A' ? 'menor' : 'maior') },
      { key: wrapKey(key - 1), letter, rel: 'vizinho -1' },
      { key: wrapKey(key + 1), letter, rel: 'vizinho +1' }
    ];
  }

  // ------------------------------------------------------------ encaixe das casas (fitAll/litNotes/readCenter)
  const LV = { off: 0, quase: 1, cabe: 2, forte: 3 };
  const FIT = { cabe: 0.92, quase: 0.80, lit: 0.25, minTotal: 1e-6 };
  const SLACK = 1e-6;
  const total = e => e.reduce((a, b) => a + b, 0);
  function litCount(e, lit) {
    const big = Math.max(...e); if (big <= 0) return 0;
    let n = 0; for (const v of e) if (v > 0 && v >= lit * big - SLACK) n++;
    return n;
  }
  function litNotes(e, ratio = 0.5, maxNotes = 7) {
    const lit = new Array(12).fill(false);
    const big = Math.max(...e); if (big <= 0) return lit;
    for (let pc = 0; pc < 12; pc++) {
      const v = e[pc];
      if (v <= 0 || v < ratio * big - SLACK) continue;
      let stronger = 0;
      for (let q = 0; q < 12; q++) if (e[q] > v || (e[q] === v && q < pc)) stronger++;
      lit[pc] = stronger < maxNotes;
    }
    return lit;
  }
  function fitAll(e, tonicPc) {
    const res = [];
    for (let k = 0; k < 12; k++) res.push({ fit: 0, a: LV.off, b: LV.off, outsidePc: -1 });
    const t = total(e); if (t < FIT.minTotal) return res;
    const lit = litCount(e, FIT.lit);
    for (let key = 1; key <= 12; key++) {
      const f = res[key - 1];
      let inside = 0, bestOut = 0;
      for (let pc = 0; pc < 12; pc++) {
        if (contains(key, pc)) inside += e[pc];
        else if (e[pc] > bestOut) { bestOut = e[pc]; f.outsidePc = pc; }
      }
      f.fit = inside / t;
      let base = LV.off;
      if (f.fit >= FIT.cabe - SLACK) base = LV.cabe;
      else if (f.fit >= FIT.quase - SLACK && lit >= 4) base = LV.quase;
      f.a = f.b = base;
      if (base === LV.cabe && lit >= 3) {
        if (tonicPc === minorTonic(key)) f.a = LV.forte;
        if (tonicPc === majorTonic(key)) f.b = LV.forte;
      }
    }
    return res;
  }
  function modeText(key, tonicPc) {
    if (tonicPc < 0 || !contains(key, tonicPc)) return '';
    const modos = { 0: 'maior', 2: 'dórico', 4: 'frígio', 5: 'lídio', 7: 'mixolídio', 9: 'menor', 11: 'lócrio' };
    const m = modos[mod(tonicPc - majorTonic(key), 12)];
    return m ? noteNamePt(tonicPc) + ' ' + m : '';
  }
  function readCenter(e, tonicPc) {
    if (total(e) < FIT.minTotal) return ['—', 'sem notas'];
    const fits = fitAll(e, tonicPc);
    const best = f => Math.max(f.a, f.b);
    const fitting = [], almost = [];
    for (let key = 1; key <= 12; key++) {
      const l = best(fits[key - 1]);
      if (l >= LV.cabe) fitting.push(key); else if (l === LV.quase) almost.push(key);
    }
    const strongLetter = key => fits[key - 1].a === LV.forte ? 'A' : (fits[key - 1].b === LV.forte ? 'B' : '');
    const strongText = (key, l) => keyLabel(key, l) + ' · ' + keyNote(key, l);
    if (fitting.length === 1) {
      const key = fitting[0], l = strongLetter(key);
      return [l ? strongText(key, l) : keyLabel(key, 'A') + ' / ' + keyLabel(key, 'B'), modeText(key, tonicPc)];
    }
    if (fitting.length > 1) {
      let bk = 0, bl = '', bf = 0;
      for (const key of fitting) for (const l of ['A', 'B']) {
        const f = fits[key - 1];
        if ((l === 'A' ? f.a : f.b) !== LV.forte) continue;
        if (!bl || f.fit > bf + SLACK || (f.fit >= bf - SLACK && l === 'A' && bl === 'B')) { bk = key; bl = l; bf = f.fit; }
      }
      return [bl ? strongText(bk, bl) : '—', fitting.join(', ') + ' servem'];
    }
    if (almost.length === 1) {
      const key = almost[0], out = fits[key - 1].outsidePc, m = minorTonic(key), s7 = mod(m + 11, 12);
      if (out === s7 && tonicPc === m) return [keyLabel(key, 'A'), noteNamePt(tonicPc) + ' menor harmônica'];
      if (out === s7 && tonicPc === mod(m + 7, 12)) return [keyLabel(key, 'A'), noteNamePt(tonicPc) + ' frígio dominante'];
      return [keyLabel(key, 'A') + '/' + keyLabel(key, 'B'), noteName(out) + ' de fora'];
    }
    if (almost.length > 1) return [almost.join(', '), 'quase: 1 fora'];
    return ['—', 'fora da roda'];
  }

  // ------------------------------------------------------------ FFT (radix 2, escrita à mão)
  const fftCache = {};
  function fftPrep(n) {
    if (fftCache[n]) return fftCache[n];
    const rev = new Uint32Array(n), bits = Math.log2(n) | 0;
    for (let i = 0; i < n; i++) { let r = 0, x = i; for (let b = 0; b < bits; b++) { r = (r << 1) | (x & 1); x >>= 1; } rev[i] = r; }
    const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2);
    for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = -Math.sin(2 * Math.PI * i / n); }
    return (fftCache[n] = { rev, cos, sin, re: new Float64Array(n), im: new Float64Array(n) });
  }
  // magnitude |X[k]| de k = 0..n/2 (sem normalizar, como o performFrequencyOnlyForwardTransform do JUCE)
  function fftMag(x, n, out) {
    const P = fftPrep(n), re = P.re, im = P.im;
    for (let i = 0; i < n; i++) { re[P.rev[i]] = x[i]; im[P.rev[i]] = 0; }
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1, step = n / size;
      for (let s = 0; s < n; s += size) {
        for (let j = 0, t = 0; j < half; j++, t += step) {
          const a = s + j, b = a + half, c = P.cos[t], d = P.sin[t];
          const tr = re[b] * c - im[b] * d, ti = re[b] * d + im[b] * c;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        }
      }
    }
    for (let k = 0; k <= n / 2; k++) out[k] = Math.hypot(re[k], im[k]);
    return out;
  }

  // ------------------------------------------------------------ tom do arquivo (FileAnalyzer.cpp)
  const SR = 44100, FS = 4096, NB = FS / 2 + 1, SCALE = (SR / 2) / (NB - 1);
  const BGATE_MAJ = [1.00, 0.00, 0.42, 0.00, 0.53, 0.37, 0.00, 0.77, 0.00, 0.38, 0.21, 0.30];
  const BGATE_MIN = [1.00, 0.00, 0.36, 0.39, 0.00, 0.38, 0.00, 0.74, 0.27, 0.00, 0.42, 0.23];
  const HP_THR = 1e-4, HP_FMIN = 25, HP_FMAX = 3500, MAXPEAKS = 60;

  function harmTable(n = 4, prec = 1e-5) {
    const tab = [];
    for (let i = 0; i <= n; i++) {
      let st = 12 * Math.log2(i + 1);
      const ow = Math.max(1, (st / 12) * 0.5);
      while (st >= 12 - prec) st -= 12;
      const t = tab.find(t => st - prec < t.st && t.st < st + prec);
      if (t) t.w += 1 / ow; else tab.push({ st, w: 1 / ow });
    }
    return tab;
  }
  function envWeights() {
    const pts = [], bands = [], rng = SR / 2;
    for (let k = 0; 100 * k <= 3500 * 1.2 + 1e-6; k++) {
      const f = 100 * k;
      pts.push(f);
      const bf = f - Math.max(50, f * 0.34), ef = f + Math.max(50, f * 0.58);
      let b = Math.trunc(bf / rng * (NB - 1) + 0.5), e = Math.trunc(ef / rng * (NB - 1) + 0.5);
      b = Math.min(NB - 1, Math.max(b, 0));
      e = Math.min(NB, Math.max(e, b + 1));
      const c = b / 2 + e / 2, w = [];
      for (let j = b; j < e; j++) w.push(Math.pow(1 - Math.abs(j - c) / (e - c), 4));
      bands.push({ b, e, w });
    }
    return { pts, bands };
  }
  let HP = null;
  function hpTables() {
    if (HP) return HP;
    const w = new Float64Array(FS); let sum = 0;
    for (let i = 0; i < FS; i++) { w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (FS - 1)); sum += w[i]; }
    for (let i = 0; i < FS; i++) w[i] *= 2 / sum;
    return (HP = { win: w, env: envWeights(), harm: harmTable(), buf: new Float64Array(FS), A: new Float64Array(NB),
      Y: new Float64Array(43), i0: Math.ceil(HP_FMIN / SCALE), c1: Math.ceil(HP_FMAX / SCALE) + 2 });
  }

  // soma o HPCP de um quadro de 4096 amostras (bin 0 = Lá) em hp
  function hpcpFrame(frame, hp) {
    const T = hpTables(), A = T.A, buf = T.buf, env = T.env, Y = T.Y;
    for (let i = 0; i < FS; i++) buf[i] = frame[i] * T.win[i];
    fftMag(buf, FS, A);
    const i0 = T.i0, c0 = i0 + 1, c1 = T.c1;
    const cand = [];
    if (A[i0] > A[i0 + 1] && A[i0] > HP_THR) cand.push({ f: i0 * SCALE, v: A[i0] });
    for (let c = c0; c < c1; c++) {
      const L = A[c - 1], M = A[c], R = A[c + 1];
      if (!(M > L && M > R && M > HP_THR)) continue;
      const dx = 0.5 * (L - R) / (L - 2 * M + R), pos = (c + dx) * SCALE;
      if (pos > HP_FMAX) continue;
      cand.push({ f: pos, v: M - 0.25 * (L - R) * dx });
    }
    if (!cand.length) return;
    cand.forEach((p, i) => { p.i = i; });
    cand.sort((a, b) => b.v - a.v || a.i - b.i);
    const top = cand.slice(0, MAXPEAKS);

    const npts = env.pts.length;
    for (let p = 0; p < npts; p++) {
      const band = env.bands[p]; let num = 0, dn = 0;
      for (let j = band.b; j < band.e; j++) { const e = A[j] * A[j], w = band.w[j - band.b]; num += e * e * w; dn += e * w; }
      Y[p] = dn !== 0 ? num / dn : 0;
    }
    Y[npts - 1] = Y[npts - 2];
    for (let p = 0; p < npts; p++) { const rt = Math.sqrt(Y[p]); Y[p] = rt < 1e-10 ? -200 : 20 * Math.log10(Math.max(rt, 1e-300)); }

    for (const pk of top) {
      const pf = pk.f, pv = pk.v;
      if (!(pv > 0 && pf >= HP_FMIN && pf <= HP_FMAX)) continue;
      let idx = Math.min(Math.max(Math.floor(pf / 100), 0), npts - 2);
      if (pf === idx * 100 && idx > 0) idx--;
      const y0 = Y[idx], y1 = Y[idx + 1];
      const envDb = (pf - idx * 100) * ((y1 - y0) / 100) + y0;
      const amp = pv < 1e-10 ? -200 : 20 * Math.log10(Math.max(pv, 1e-300));
      const wdb = (amp > envDb ? 0 : (amp > envDb - 30 ? amp - envDb : -200)) - 20 * pf / 4000;
      const m2 = Math.pow(10, wdb / 10);
      for (const h of T.harm) {
        const binf = Math.log2(pf * Math.pow(2, -h.st / 12) / 440) * 12;
        const lo = Math.ceil(binf - 0.5), hi = Math.floor(binf + 0.5), g = m2 * h.w * h.w;
        hp[mod(lo, 12)] += Math.cos(Math.PI * Math.abs(binf - lo)) * g;
        if (hi !== lo) hp[mod(hi, 12)] += Math.cos(Math.PI * Math.abs(binf - hi)) * g;
      }
    }
  }

  // key_from_pcp(pcp, 'bgate'); pcp com bin 0 = Lá
  function keyFromPcp(pcpA, thr = 0.2) {
    const r = { tonicPc: -1, minor: false, strength: 0 };
    const mx = Math.max(...pcpA); if (!(mx > 0)) return r;
    const p = pcpA.map(v => { v /= mx; return v < thr ? 0 : v; });
    const pm = total(p) / 12;
    let ps = 0; for (const v of p) ps += (v - pm) * (v - pm); ps = Math.sqrt(ps);
    if (ps === 0) return r;
    const best = [0, 0], bestSh = [-1, -1];
    [BGATE_MAJ, BGATE_MIN].forEach((prof, scale) => {
      const qm = total(prof) / 12;
      let qs = 0; for (const v of prof) qs += (v - qm) * (v - qm); qs = Math.sqrt(qs);
      for (let sh = 0; sh < 12; sh++) {
        let s = 0; for (let i = 0; i < 12; i++) s += (p[i] - pm) * (prof[mod(i - sh, 12)] - qm);
        const corr = s / (ps * qs);
        if (bestSh[scale] < 0 || corr > best[scale]) { best[scale] = corr; bestSh[scale] = sh; }
      }
    });
    const which = best[0] > best[1] ? 0 : 1;
    r.minor = which === 1; r.tonicPc = mod(bestSh[which] + 9, 12); r.strength = best[which];
    return r;
  }

  // mono (média dos canais) a 44,1 kHz, no máximo 8 minutos (interpolação linear)
  function mono44k(buf, maxSec = 480) {
    const ch = buf.numberOfChannels, rate = buf.sampleRate;
    const len = Math.min(buf.length, Math.round(maxSec * rate));
    const dados = []; for (let c = 0; c < ch; c++) dados.push(buf.getChannelData(c));
    const m = new Float32Array(len);
    for (let c = 0; c < ch; c++) { const d = dados[c]; for (let i = 0; i < len; i++) m[i] += d[i] / ch; }
    if (rate === SR) return m;
    const ratio = rate / SR, outLen = Math.floor((len - 1) / ratio), out = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) { const x = i * ratio, j = x | 0, f = x - j; out[i] = m[j] + (m[j + 1] - m[j]) * f; }
    return out;
  }

  // hist_baixo: energia por nota de 35 a 300 Hz (sinal decimado por 8, FFT de 4096)
  function bassHistogram(y) {
    const dec = 8, nfft = 4096, taps = 129, half = 64, bassFft = 32768, bassHop = 8192;
    const lp = new Float64Array(taps); let sum = 0; const fc = 1000 / SR;
    for (let i = 0; i < taps; i++) {
      const m = i - 64, sinc = m === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * m) / (Math.PI * m);
      const bw = 0.42 - 0.5 * Math.cos(2 * Math.PI * i / 128) + 0.08 * Math.cos(4 * Math.PI * i / 128);
      lp[i] = sinc * bw; sum += lp[i];
    }
    for (let i = 0; i < taps; i++) lp[i] /= sum;
    const win = new Float64Array(nfft);
    for (let i = 0; i < nfft; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (nfft - 1));
    const bins = [];
    for (let k = 0; k <= nfft / 2; k++) {
      const f = k * SR / bassFft;
      if (f >= 35 && f <= 300) bins.push({ k, pc: mod(Math.round(12 * Math.log2(f / 440)) + 69, 12) });
    }
    const n = y.length, nd = Math.ceil(n / dec), yd = new Float32Array(nd);
    for (let m = 0; m < nd; m++) {
      const c = m * dec; let acc = 0;
      const j0 = Math.max(0, half - c), j1 = Math.min(taps, n - c + half);
      for (let j = j0; j < j1; j++) acc += lp[j] * y[c + j - half];
      yd[m] = acc;
    }
    const buf = new Float64Array(nfft), mag = new Float64Array(nfft / 2 + 1), acc = new Array(12).fill(0);
    const last = Math.max(1, n - bassFft);
    for (let s = 0; s < last; s += bassHop) {
      const sd = s / dec;
      for (let i = 0; i < nfft; i++) buf[i] = sd + i < nd ? yd[sd + i] * win[i] : 0;
      fftMag(buf, nfft, mag);
      for (const b of bins) acc[b.pc] += mag[b.k];
    }
    const t = total(acc);
    return acc.map(v => v / (t + 1e-12));
  }

  const pausa = () => new Promise(r => setTimeout(r, 0));

  // Lê um AudioBuffer: perfil de notas (pc 0 = Dó, max 1), tom Camelot, força e a nota do baixo.
  async function analisar(buffer, progresso, cancelado) {
    const y = mono44k(buffer);
    const n = y.length, K = Math.ceil((n + FS / 2) / FS);
    const hp = new Array(12).fill(0), raw = new Float64Array(FS);
    for (let k = 0; k < K; k++) {
      if ((k & 63) === 0) { if (cancelado && cancelado()) return null; if (progresso) progresso(0.85 * k / K); await pausa(); }
      const start = k * FS - FS / 2;
      for (let i = 0; i < FS; i++) { const s = start + i; raw[i] = s >= 0 && s < n ? y[s] : 0; }
      hpcpFrame(raw, hp);
    }
    if (progresso) progresso(0.88);
    await pausa();
    const r = { pcp: new Array(12).fill(0), key: 0, letter: '', strength: 0, bassPc: -1, seconds: buffer.length / buffer.sampleRate };
    const mx = Math.max(...hp);
    if (mx > 0) for (let pc = 0; pc < 12; pc++) r.pcp[pc] = hp[mod(pc + 3, 12)] / mx;
    const k = keyFromPcp(hp);
    if (k.tonicPc >= 0) {
      r.key = k.minor ? keyOfMinorTonic(k.tonicPc) : keyOfMajorTonic(k.tonicPc);
      r.letter = k.minor ? 'A' : 'B'; r.strength = k.strength; r.tonicPc = k.tonicPc;
    }
    if (cancelado && cancelado()) return null;
    const hb = bassHistogram(y);
    if (total(hb) > 0) r.bassPc = hb.indexOf(Math.max(...hb));
    if (progresso) progresso(1);
    return r;
  }

  // ------------------------------------------------------------ cores (WheelComponent.cpp)
  const HUES = [172, 138, 96, 62, 42, 22, 354, 322, 288, 262, 228, 198];
  function hsv(h, s, v) {
    h = (h % 360) / 60; const i = Math.floor(h), f = h - i, p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f));
    const [r, g, b] = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6];
    return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
  }
  const casaRGB = (key, letter) => letter === 'B' ? hsv(HUES[mod(key - 1, 12)], 0.58, 1.0) : hsv(HUES[mod(key - 1, 12)], 0.80, 0.92);
  const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  const COR = { fundo: '#15171c', painel: '#1f232b', texto: '#e8eaef', dim: '#8a909c', nota: [93, 202, 165],
    notaTonica: 'rgba(159,225,203,0.85)', borda: 'rgba(255,255,255,0.28)', escuro1: '#111318', escuro2: 'rgba(17,19,24,0.8)' };
  const R = { noteIn: 62, noteOut: 104, aIn: 108, aOut: 150, bIn: 152, bOut: 196, centro: 58 };

  (window.PLUGINS = window.PLUGINS || []).push({
    id: 'rodacamelot',
    nome: 'Roda Camelot',
    tipo: 'ferramenta',
    versao: '1.0-web',
    descricao: 'Mostra a roda Camelot com o tom do projeto e os tons que combinam, e descobre o tom do clipe de áudio.',
    _teste: { pcAt, keyOfMajorTonic, keyOfMinorTonic, keyNote, combinam, fitAll, readCenter, keyFromPcp, analisar, bassHistogram, fftMag, parseTom },
    criar(ctx, saida, api) {
      api = api || {};
      let clipe = null;          // última leitura { pcp, key, letter, strength, bassPc, tonicPc }
      let el = null, cv = null, raf = 0, lendo = false, cancelar = false;

      const tomProjeto = () => parseTom(typeof api.tom === 'function' ? api.tom() : null);

      function desenhar(t) {
        if (!cv) return;
        const dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 340, H = cv.clientHeight || 340;
        if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
        const g = cv.getContext('2d');
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, W, H);
        const cx = W / 2, cy = H / 2, sc = (Math.min(W, H) / 2 - 9) / R.bOut;
        const polar = (r, deg) => { const a = deg * Math.PI / 180; return [cx + r * sc * Math.sin(a), cy - r * sc * Math.cos(a)]; };
        const setor = (r1, r2, pos) => {
          const a0 = (pos * 30 - 15 - 90) * Math.PI / 180, a1 = (pos * 30 + 15 - 90) * Math.PI / 180;
          g.beginPath(); g.arc(cx, cy, r2 * sc, a0, a1); g.arc(cx, cy, r1 * sc, a1, a0, true); g.closePath();
        };
        const main = tomProjeto();
        const pulse = 0.5 + 0.5 * Math.sin((t || 0) / 380);
        const e = clipe ? clipe.pcp : new Array(12).fill(0);
        const tonic = clipe && clipe.tonicPc != null ? clipe.tonicPc : -1;
        const fits = fitAll(e, tonic);
        const lit = litNotes(e);
        const amigos = main ? combinam(main.key, main.letter) : [];

        // casas: B por fora, A no meio
        for (let key = 1; key <= 12; key++) for (const L of ['B', 'A']) {
          const f = fits[key - 1], lvl = L === 'A' ? f.a : f.b;
          const isMain = main && main.key === key && main.letter === L;
          let alpha = 0.40;
          if (isMain) alpha = 1; else if (lvl === LV.forte) alpha = 0.82; else if (lvl === LV.cabe) alpha = 0.70;
          const cor = casaRGB(key, L);
          setor(L === 'B' ? R.bIn : R.aIn, L === 'B' ? R.bOut : R.aOut, key);
          g.fillStyle = COR.painel; g.fill();
          g.fillStyle = rgba(cor, alpha); g.fill();
          if (lvl === LV.quase && !isMain) { g.setLineDash([3 * sc, 3 * sc]); g.strokeStyle = rgba(cor, 0.9); g.lineWidth = 1.5 * sc; }
          else { g.setLineDash([]); g.strokeStyle = 'rgba(21,23,28,0.55)'; g.lineWidth = 1 * sc; }
          g.stroke(); g.setLineDash([]);
          const bright = alpha >= 0.70;
          const [x, y] = polar(((L === 'B' ? R.bIn + R.bOut : R.aIn + R.aOut)) / 2, key * 30);
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = 'bold ' + (16 * sc).toFixed(1) + 'px sans-serif';
          g.fillStyle = bright ? COR.escuro1 : COR.texto;
          g.fillText(keyLabel(key, L), x, y - 8 * sc);
          g.font = (14 * sc).toFixed(1) + 'px sans-serif';
          g.fillStyle = bright ? COR.escuro2 : 'rgba(232,234,239,0.75)';
          g.fillText(keyNote(key, L), x, y + 9 * sc);
        }
        // contorno do tom do projeto, que pulsa
        if (main) {
          setor(main.letter === 'B' ? R.bIn : R.aIn, main.letter === 'B' ? R.bOut : R.aOut, main.key);
          g.lineJoin = 'round';
          g.strokeStyle = 'rgba(255,255,255,' + (0.12 + 0.25 * pulse) + ')'; g.lineWidth = 8 * sc; g.stroke();
          g.strokeStyle = 'rgba(255,255,255,' + (0.45 + 0.55 * pulse) + ')'; g.lineWidth = 3.5 * sc; g.stroke();
        }
        // notas do clipe (anel de dentro)
        let lmax = 0, lmin = Infinity;
        for (let pc = 0; pc < 12; pc++) if (lit[pc]) { lmax = Math.max(lmax, e[pc]); lmin = Math.min(lmin, e[pc]); }
        for (let pos = 1; pos <= 12; pos++) {
          const pc = pcAt(pos);
          const force = lit[pc] ? (lmax > lmin ? (e[pc] - lmin) / (lmax - lmin) : 1) : 0;
          const a = 0.40 + 0.60 * force;
          setor(R.noteIn, R.noteOut, pos);
          g.fillStyle = COR.fundo; g.fill();
          if (lit[pc]) { g.fillStyle = rgba(COR.nota, a); g.fill(); }
          g.strokeStyle = COR.borda; g.lineWidth = 0.75; g.stroke();
          if (pc === tonic) { g.strokeStyle = COR.notaTonica; g.lineWidth = 1.75 * sc; g.stroke(); }
          const [x, y] = polar((R.noteIn + R.noteOut) / 2, pos * 30);
          g.font = 'bold ' + (16 * sc).toFixed(1) + 'px sans-serif';
          g.fillStyle = lit[pc] ? (a > 0.65 ? '#04342c' : COR.texto) : COR.dim;
          g.fillText(noteName(pc), x, y);
        }
        // pontos: casas que combinam com o tom do projeto (cheios) e o tom lido do clipe (anel)
        const ponto = (key, L, cheio, big) => {
          const [x, y] = polar(L === 'B' ? R.bOut : R.aOut, key * 30), r = big ? 7 : 4.5;
          g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI);
          if (cheio) { g.fillStyle = COR.texto; g.fill(); g.strokeStyle = COR.fundo; g.lineWidth = 1.5; g.stroke(); }
          else { g.fillStyle = COR.fundo; g.fill(); g.beginPath(); g.arc(x, y, r - 1, 0, 2 * Math.PI); g.strokeStyle = COR.texto; g.lineWidth = 2; g.stroke(); }
        };
        for (const c of amigos.slice(1)) ponto(c.key, c.letter, true, false);
        if (clipe && clipe.key) ponto(clipe.key, clipe.letter, false, true);

        // centro
        const rc = R.centro * sc;
        g.beginPath(); g.arc(cx, cy, rc, 0, 2 * Math.PI); g.fillStyle = COR.fundo; g.fill();
        g.strokeStyle = main ? rgba(casaRGB(main.key, main.letter), 0.8) : COR.borda; g.lineWidth = main ? 2 * sc : 0.5; g.stroke();
        let l1 = '—', l2 = 'escolha um tom';
        if (main) { l1 = keyLabel(main.key, main.letter) + ' · ' + keyNote(main.key, main.letter); l2 = nomeLongo(main.key, main.letter); }
        g.fillStyle = main ? rgba(casaRGB(main.key, main.letter), 1) : COR.texto;
        g.font = 'bold ' + (20 * sc).toFixed(1) + 'px sans-serif';
        g.fillText(l1, cx, cy - 10 * sc, rc * 1.75);
        g.fillStyle = COR.dim; g.font = (12.5 * sc).toFixed(1) + 'px sans-serif';
        g.fillText(l2, cx, cy + 10 * sc, rc * 1.75);
        g.font = (10.5 * sc).toFixed(1) + 'px sans-serif';
        g.fillText('tom do projeto', cx, cy + 26 * sc, rc * 1.75);
      }

      function laco(t) {
        if (!el || !el.isConnected) { raf = 0; return; }
        desenhar(t);
        raf = requestAnimationFrame(laco);
      }

      function casaNoPonto(px, py) {
        const W = cv.clientWidth, H = cv.clientHeight, sc = (Math.min(W, H) / 2 - 9) / R.bOut;
        const dx = px - W / 2, dy = py - H / 2, r = Math.hypot(dx, dy) / sc;
        let deg = Math.atan2(dx, -dy) * 180 / Math.PI; if (deg < 0) deg += 360;
        const key = wrapKey(Math.round(deg / 30));
        if (r >= R.bIn - 2 && r <= R.bOut + 2) return { key, letter: 'B' };
        if (r >= R.aIn - 2 && r < R.bIn - 2) return { key, letter: 'A' };
        return null;
      }

      function escolher(key, letter) {
        if (typeof api.definirTom === 'function') api.definirTom(keyLabel(key, letter));
        atualizarLado();
      }

      function atualizarLado() {
        if (!el) return;
        const lado = el.querySelector('.rodacamelot-lado');
        const main = tomProjeto();
        let h = '<div class="rodacamelot-tit">Roda Camelot</div>';
        if (main) {
          h += '<div class="rodacamelot-lin">Tom do projeto: <b>' + keyLabel(main.key, main.letter) + '</b> (' + nomeLongo(main.key, main.letter) + ')</div>';
          h += '<div class="rodacamelot-sub">Combinam com ele (clique para trocar):</div><div class="rodacamelot-chips">';
          for (const c of combinam(main.key, main.letter)) {
            const cor = casaRGB(c.key, c.letter);
            h += '<button class="rodacamelot-chip" data-tom="' + c.key + c.letter + '" style="background:' + rgba(cor, 1) + '">' +
              '<b>' + keyLabel(c.key, c.letter) + '</b> ' + keyNote(c.key, c.letter) + '<span>' + c.rel + '</span></button>';
          }
          h += '</div>';
        } else {
          h += '<div class="rodacamelot-lin">O projeto ainda não tem tom. Clique numa casa da roda para escolher.</div>';
        }
        h += '<button class="rodacamelot-bt rodacamelot-analisar">' + (lendo ? 'Parar a leitura' : 'Descobrir o tom do clipe') + '</button>';
        h += '<div class="rodacamelot-res">';
        if (lendo) h += '<div class="rodacamelot-barra"><i style="width:0%"></i></div>Lendo o clipe...';
        else if (clipe && clipe.key) {
          const rd = readCenter(clipe.pcp, clipe.tonicPc != null ? clipe.tonicPc : -1);
          h += 'O clipe está em <b>' + keyLabel(clipe.key, clipe.letter) + '</b> (' + nomeLongo(clipe.key, clipe.letter) + ').<br>' +
            '<span class="rodacamelot-dim">Certeza: ' + Math.round(Math.max(0, clipe.strength) * 100) + '%' +
            (clipe.bassPc >= 0 ? ' · baixo em ' + noteNamePt(clipe.bassPc) : '') + '<br>Notas: ' + rd[0] + (rd[1] ? ' (' + rd[1] + ')' : '') + '</span>';
          if (main && combinam(main.key, main.letter).some(c => c.key === clipe.key && c.letter === clipe.letter))
            h += '<br><span class="rodacamelot-ok">Combina com o tom do projeto.</span>';
          else if (main) h += '<br><span class="rodacamelot-nao">Não combina com o tom do projeto.</span>';
          h += '<button class="rodacamelot-bt rodacamelot-usar">Usar ' + keyLabel(clipe.key, clipe.letter) + ' no projeto</button>';
        } else if (clipe) h += 'Não deu para achar um tom nesse clipe (talvez seja só bateria).';
        else h += '<span class="rodacamelot-dim">Selecione um clipe de áudio e clique acima.</span>';
        h += '</div>';
        lado.innerHTML = h;
      }

      async function lerClipe() {
        if (lendo) { cancelar = true; return; }
        const buf = typeof api.audioDoClipe === 'function' ? api.audioDoClipe() : null;
        if (!buf) { if (api.avisar) api.avisar('Selecione um clipe de áudio primeiro.'); return; }
        lendo = true; cancelar = false; atualizarLado();
        try {
          const r = await analisar(buf, p => {
            const b = el && el.querySelector('.rodacamelot-barra i'); if (b) b.style.width = Math.round(p * 100) + '%';
          }, () => cancelar || !el || !el.isConnected);
          if (r) clipe = r;
        } finally { lendo = false; atualizarLado(); }
      }

      return {
        painel(alvo) {
          el = alvo;
          el.innerHTML =
            '<style>' +
            '.rodacamelot-raiz{display:flex;gap:10px;height:100%;min-height:340px;color:#e8eaef;font:13px sans-serif}' +
            '.rodacamelot-roda{width:340px;height:340px;flex:none;cursor:pointer}' +
            '.rodacamelot-lado{flex:1;overflow:auto;padding-right:4px}' +
            '.rodacamelot-tit{font-weight:bold;font-size:16px;margin:2px 0 8px}' +
            '.rodacamelot-lin{margin-bottom:6px}.rodacamelot-sub,.rodacamelot-dim{color:#8a909c;font-size:12px}' +
            '.rodacamelot-chips{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:4px 0 10px}' +
            '.rodacamelot-chip{border:0;border-radius:6px;padding:4px 6px;color:#111318;text-align:left;cursor:pointer;font:12px sans-serif}' +
            '.rodacamelot-chip span{display:block;font-size:10px;opacity:.75}' +
            '.rodacamelot-bt{display:block;width:100%;margin:6px 0;padding:6px;border:1px solid #3a3f4c;border-radius:6px;background:#262a35;color:#e8eaef;cursor:pointer;font:13px sans-serif}' +
            '.rodacamelot-bt:hover{background:#30364a}.rodacamelot-res{line-height:1.45}' +
            '.rodacamelot-barra{height:6px;background:#262a35;border-radius:3px;margin:4px 0}.rodacamelot-barra i{display:block;height:100%;background:#5dcaa5;border-radius:3px}' +
            '.rodacamelot-ok{color:#5dcaa5}.rodacamelot-nao{color:#f56565}' +
            '</style>' +
            '<div class="rodacamelot-raiz"><canvas class="rodacamelot-roda" title="Clique numa casa para mudar o tom do projeto"></canvas><div class="rodacamelot-lado"></div></div>';
          cv = el.querySelector('canvas');
          cv.addEventListener('click', ev => {
            const b = cv.getBoundingClientRect(), c = casaNoPonto(ev.clientX - b.left, ev.clientY - b.top);
            if (c) escolher(c.key, c.letter);
          });
          el.querySelector('.rodacamelot-lado').addEventListener('click', ev => {
            const chip = ev.target.closest('.rodacamelot-chip');
            if (chip) { const t = parseTom(chip.dataset.tom); if (t) escolher(t.key, t.letter); return; }
            if (ev.target.closest('.rodacamelot-analisar')) { lerClipe(); return; }
            if (ev.target.closest('.rodacamelot-usar') && clipe && clipe.key) escolher(clipe.key, clipe.letter);
          });
          atualizarLado();
          if (!raf) raf = requestAnimationFrame(laco);
        },
        estado() { return clipe ? { clipe: { pcp: clipe.pcp.slice(), key: clipe.key, letter: clipe.letter, strength: clipe.strength, bassPc: clipe.bassPc, tonicPc: clipe.tonicPc } } : {}; },
        carregar(obj) { clipe = obj && obj.clipe && Array.isArray(obj.clipe.pcp) ? obj.clipe : null; atualizarLado(); },
        destruir() { cancelar = true; if (raf) cancelAnimationFrame(raf); raf = 0; el = null; cv = null; }
      };
    }
  });
})();
