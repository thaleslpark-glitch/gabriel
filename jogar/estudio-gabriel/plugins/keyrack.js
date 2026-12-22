/* Key Rack 0.2 (JUCE/C++, C:\Projetos\Ableton\KeyRack) portado para o Estúdio do Gabriel.
   Entrou: 16 pads (notas 36-51), detecção de nota/tom de cada amostra (SampleAnalyzer), seguir o tom do projeto,
   modos One-shot/Gate/Loop, choke, reverso, ataque/release e "Encaixar na nota" (FitCurve) com a duração da nota da DAW.
   Ficou de fora: a leitura dos clipes do Ableton (LiveLink/LiveSnapshot/NoteLookup), que aqui não precisa:
   a DAW já entrega a duração de cada nota. Pads sem amostra tocam sons sintetizados (3 kits). */
(function () {
  'use strict';

  // ------------------------------------------------------------------ tom: nomes, Camelot, perfis
  const NOMES_PC = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const PERFIL_MAIOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  const PERFIL_MENOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

  function nomeTom(k) { return k < 0 ? '--' : NOMES_PC[k % 12] + (k < 12 ? ' maior' : ' menor'); }
  function nomeTomCurto(k) { return k < 0 ? '--' : NOMES_PC[k % 12] + (k < 12 ? '' : 'm'); }
  function nomeNotaMidi(n) { return n < 0 ? '-' : NOMES_PC[n % 12] + (Math.floor(n / 12) - 2); } // C3 = 60, como no Ableton
  function camelot(k) {
    if (k < 0) return '';
    const maiorPc = k < 12 ? k : (k % 12 + 3) % 12;            // menor: usa o relativo maior
    return (((maiorPc * 7) % 12 + 7) % 12 + 1) + (k < 12 ? 'B' : 'A');
  }
  function camelotParaTom(c) {
    const m = /^\s*(\d{1,2})\s*([ABab])\s*$/.exec(c || '');
    if (!m) return -1;
    const n = +m[1];
    if (n < 1 || n > 12) return -1;
    const maiorPc = (((n - 8) % 12 + 12) * 7) % 12;
    return m[2].toUpperCase() === 'B' ? maiorPc : (maiorPc + 9) % 12 + 12;
  }

  function pearson(a, b) {
    let ma = 0, mb = 0;
    for (let i = 0; i < 12; i++) { ma += a[i]; mb += b[i]; }
    ma /= 12; mb /= 12;
    let num = 0, da = 0, db = 0;
    for (let i = 0; i < 12; i++) {
      const x = a[i] - ma, y = b[i] - mb;
      num += x * y; da += x * x; db += y * y;
    }
    return da > 0 && db > 0 ? num / Math.sqrt(da * db) : 0;
  }

  function estimarTom(chroma) {
    let soma = 0;
    for (const v of chroma) soma += v;
    if (soma <= 0) return { tom: -1, corr: 0 };
    let melhor = -2, tom = -1;
    const rMaj = new Array(12), rMin = new Array(12);
    for (let t = 0; t < 12; t++) {
      for (let i = 0; i < 12; i++) { rMaj[i] = PERFIL_MAIOR[(i - t + 12) % 12]; rMin[i] = PERFIL_MENOR[(i - t + 12) % 12]; }
      const cm = pearson(chroma, rMaj), cn = pearson(chroma, rMin);
      if (cm > melhor) { melhor = cm; tom = t; }
      if (cn > melhor) { melhor = cn; tom = t + 12; }
    }
    return { tom, corr: melhor };
  }

  // ------------------------------------------------------------------ FFT (radix 2, escrita à mão)
  const tabelas = {};
  function tabelaFFT(n) {
    if (tabelas[n]) return tabelas[n];
    const bits = Math.round(Math.log2(n));
    const rev = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      let r = 0;
      for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
      rev[i] = r;
    }
    const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2);
    for (let k = 0; k < n / 2; k++) { cos[k] = Math.cos(2 * Math.PI * k / n); sin[k] = Math.sin(2 * Math.PI * k / n); }
    return (tabelas[n] = { rev, cos, sin });
  }
  function fft(re, im) {
    const n = re.length, t = tabelaFFT(n);
    for (let i = 0; i < n; i++) {
      const j = t.rev[i];
      if (j > i) { let x = re[i]; re[i] = re[j]; re[j] = x; x = im[i]; im[i] = im[j]; im[j] = x; }
    }
    for (let tam = 2; tam <= n; tam <<= 1) {
      const meio = tam >> 1, passo = n / tam;
      for (let i = 0; i < n; i += tam) {
        for (let j = 0; j < meio; j++) {
          const c = t.cos[j * passo], s = t.sin[j * passo];
          const a = i + j, b = a + meio;
          const tr = re[b] * c + im[b] * s, ti = im[b] * c - re[b] * s;
          re[b] = re[a] - tr; im[b] = im[a] - ti;
          re[a] += tr; im[a] += ti;
        }
      }
    }
  }

  // biquad no formato do juce::IIRCoefficients (passa-baixa)
  function passaBaixa(sr, f, q) {
    const n = 1 / Math.tan(Math.PI * f / sr), n2 = n * n, c1 = 1 / (1 + n / q + n2);
    return { b0: c1, b1: 2 * c1, b2: c1, a1: c1 * 2 * (1 - n2), a2: c1 * (1 - n / q + n2), x1: 0, x2: 0, y1: 0, y2: 0 };
  }
  function filtrar(f, x) {
    const y = f.b0 * x + f.b1 * f.x1 + f.b2 * f.x2 - f.a1 * f.y1 - f.a2 * f.y2;
    f.x2 = f.x1; f.x1 = x; f.y2 = f.y1; f.y1 = y;
    return y;
  }
  function picoRefinado(mag, k) {
    const la = Math.log(mag[k - 1] + 1e-12), lb = Math.log(mag[k] + 1e-12), lc = Math.log(mag[k + 1] + 1e-12);
    const den = la - 2 * lb + lc;
    const p = Math.abs(den) > 1e-12 ? 0.5 * (la - lc) / den : 0;
    return k + Math.max(-0.5, Math.min(0.5, p));
  }

  // ------------------------------------------------------------------ SampleAnalyzer (análise da amostra inteira)
  function analisarAmostra(canais, taxa) {
    const out = { valido: true, tonal: false, notaUnica: false, tom: -1, conf: 0, raizMidi: -1, forcaRaiz: 0, planura: 1, chroma: new Array(12).fill(0) };
    const nCh = canais.length, numIn = nCh ? canais[0].length : 0;
    if (!nCh || !numIn || taxa <= 0) return out;

    // mono + passa-baixa + decimação para ~11 kHz (até 60 s)
    const dec = Math.max(1, Math.round(taxa / 11025));
    const rate = taxa / dec;
    const maxIn = Math.min(numIn, Math.floor(60 * taxa));
    const corte = Math.min(5000, rate * 0.42);
    const lp1 = passaBaixa(taxa, corte, 0.54), lp2 = passaBaixa(taxa, corte, 1.31);
    const mono = new Float64Array(Math.floor((maxIn - 1) / dec) + 1);
    let m = 0;
    for (let i = 0; i < maxIn; i++) {
      let s = 0;
      for (let c = 0; c < nCh; c++) s += canais[c][i];
      const y = filtrar(lp2, filtrar(lp1, s / nCh));
      if (i % dec === 0) mono[m++] = y;
    }
    const n = m;
    const N = 8192, hop = 1024, half = N / 2, binHz = rate / N;
    const frameLen = Math.min(N, n);
    const starts = [];
    for (let st = 0; st === 0 || st + frameLen <= n; st += hop) {
      starts.push(st);
      if (frameLen < N) break;   // amostra curta: um quadro só, com zeros
    }
    const rmsList = [];
    let maxRms = 0;
    for (const st of starts) {
      let s = 0;
      for (let i = 0; i < frameLen; i++) s += mono[st + i] * mono[st + i];
      const r = frameLen > 0 ? Math.sqrt(s / frameLen) : 0;
      rmsList.push(r); maxRms = Math.max(maxRms, r);
    }
    if (maxRms < 1e-4) return out;   // silêncio

    const win = new Float64Array(frameLen);
    for (let i = 0; i < frameLen; i++) win[i] = frameLen > 1 ? 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (frameLen - 1)) : 1;
    const re = new Float64Array(N), im = new Float64Array(N), mag = new Float64Array(half);
    const chroma = new Float64Array(12), hist = new Float64Array(1200);
    let pesoTotal = 0, planAcc = 0, planW = 0;
    const kMin = Math.max(2, Math.floor(40 / binHz)), kMax = Math.min(half - 2, Math.floor(4500 / binHz));
    const fMin = Math.max(2, Math.floor(30 / binHz)), fMax = Math.min(half - 2, Math.floor(1200 / binHz));

    for (let fi = 0; fi < starts.length; fi++) {
      const rms = rmsList[fi];
      if (rms < maxRms * 0.03 || rms < 1e-4) continue;
      const st = starts[fi];
      re.fill(0); im.fill(0);
      for (let i = 0; i < frameLen; i++) re[i] = mono[st + i] * win[i];
      fft(re, im);
      let maxMag = 0;
      for (let k = 0; k < half; k++) { mag[k] = Math.sqrt(re[k] * re[k] + im[k] * im[k]); if (mag[k] > maxMag) maxMag = mag[k]; }
      if (maxMag <= 0) continue;

      // planura espectral
      let logSum = 0, linSum = 0, cnt = 0;
      for (let k = kMin; k <= kMax; k++) { const p = mag[k] * mag[k] + 1e-20; logSum += Math.log(p); linSum += p; cnt++; }
      if (cnt > 0 && linSum > 0) { planAcc += rms * (Math.exp(logSum / cnt) / (linSum / cnt)); planW += rms; }

      // cromagrama por picos (40 Hz .. 4,5 kHz)
      const lim = maxMag * 0.01;
      const quadro = new Float64Array(12);
      for (let k = kMin; k <= kMax; k++) {
        const a = mag[k - 1], b = mag[k], c = mag[k + 1];
        if (b <= lim || b <= a || b < c) continue;
        const f = picoRefinado(mag, k) * binHz;
        const midi = 69 + 12 * Math.log2(f / 440);
        const perto = Math.round(midi);
        const peso = Math.cos(Math.abs(midi - perto) * Math.PI);
        quadro[((perto % 12) + 12) % 12] += Math.sqrt(b) * peso * (f > 800 ? 800 / f : 1);
      }
      let fs = 0;
      for (const v of quadro) fs += v;
      if (fs > 0) for (let i = 0; i < 12; i++) chroma[i] += rms * quadro[i] / fs;

      // fundamental: o pico mais grave que seja forte (>= 30% do maior entre 30 Hz e 1,2 kHz)
      let localMax = 0;
      for (let k = fMin; k <= fMax; k++) if (mag[k] > localMax) localMax = mag[k];
      if (localMax > maxMag * 0.05) {
        for (let k = fMin; k <= fMax; k++) {
          const a = mag[k - 1], b = mag[k], c = mag[k + 1];
          if (b < localMax * 0.3 || b <= a || b < c) continue;
          const f = picoRefinado(mag, k) * binHz;
          const bin = Math.round((69 + 12 * Math.log2(f / 440)) * 10);
          if (bin >= 0 && bin < 1200) hist[bin] += rms;
          break;
        }
      }
      pesoTotal += rms;
    }
    if (pesoTotal <= 0) return out;
    out.planura = planW > 0 ? planAcc / planW : 1;

    // nota fundamental: moda do histograma (janela de ±30 cents)
    let melhor = 0, melhorBin = -1;
    for (let b = 0; b < 1200; b++) {
      let s = 0;
      for (let d = -3; d <= 3; d++) if (b + d >= 0 && b + d < 1200) s += hist[b + d];
      if (s > melhor) { melhor = s; melhorBin = b; }
    }
    if (melhorBin >= 0) {
      let ws = 0, ms = 0;
      for (let d = -5; d <= 5; d++) {
        const b = melhorBin + d;
        if (b < 0 || b >= 1200) continue;
        ws += hist[b]; ms += hist[b] * b / 10;
      }
      out.raizMidi = ws > 0 ? ms / ws : -1;
      const raizPc = out.raizMidi % 12;
      let concorda = 0;
      for (let b = 0; b < 1200; b++) {
        let d = ((b / 10 - raizPc + 1200) % 12);
        if (d > 6) d -= 12;
        if (Math.abs(d) <= 0.5) concorda += hist[b];
      }
      out.forcaRaiz = concorda / pesoTotal;
    }

    // tom: cromagrama + peso das notas do baixo
    const raizHist = new Float64Array(12);
    for (let b = 0; b < 1200; b++) raizHist[Math.round(b / 10) % 12] += hist[b];
    let cMax = 0, rMax = 0;
    for (const v of chroma) cMax = Math.max(cMax, v);
    for (const v of raizHist) rMax = Math.max(rMax, v);
    const mistura = new Array(12);
    for (let i = 0; i < 12; i++) {
      const c = cMax > 0 ? chroma[i] / cMax : 0, r = rMax > 0 ? raizHist[i] / rMax : 0;
      out.chroma[i] = c;
      mistura[i] = c + 0.6 * r;
    }
    const e = estimarTom(mistura);
    out.tom = e.tom; out.conf = e.corr;

    // uma nota só? (fora a tônica e a quinta, nenhuma classe forte)
    const rpc = raizPc(out);
    let outras = 0;
    for (let i = 0; i < 12; i++) {
      if (i === rpc || i === (rpc + 7) % 12) continue;
      if (out.chroma[i] > 0.45) outras++;
    }
    out.notaUnica = rpc >= 0 && out.forcaRaiz > 0.6 && outras === 0;
    out.tonal = out.planura < 0.30 && (out.notaUnica || out.forcaRaiz > 0.35 || out.conf > 0.60);
    return out;
  }
  function raizPc(a) { return a.raizMidi < 0 ? -1 : ((Math.round(a.raizMidi) % 12) + 12) % 12; }
  function raizCents(a) { return a.raizMidi < 0 ? 0 : 100 * (a.raizMidi - Math.round(a.raizMidi)); }

  function rotuloCurto(a) {
    if (!a) return '...';
    if (!a.tonal) return 'sem tom';
    if (a.notaUnica) return nomeNotaMidi(Math.round(a.raizMidi));
    return nomeTomCurto(a.tom) + ' · ' + camelot(a.tom);
  }
  function rotuloLongo(a) {
    if (!a) return 'analisando...';
    if (!a.tonal) return 'Sem tom definido (percussão ou ruído)';
    if (a.notaUnica && a.raizMidi >= 0) {
      const c = Math.round(raizCents(a));
      return 'Nota: ' + nomeNotaMidi(Math.round(a.raizMidi)) + (c ? (c > 0 ? ' +' : ' ') + c + ' cents' : '');
    }
    return 'Tom: ' + nomeTom(a.tom) + ' (' + camelot(a.tom) + ') · ' + Math.round(Math.max(0, Math.min(1, a.conf)) * 100) + '%';
  }

  // semitons (-6..+5) para levar a amostra ao tom do projeto (KeyUtils::semitonesToKey)
  function semitonsParaTom(a, tomProjeto) {
    if (tomProjeto < 0 || !a || !a.tonal) return 0;
    let de = -1, para = tomProjeto % 12;
    if (a.notaUnica) de = raizPc(a);
    else if (a.tom >= 0) {
      de = a.tom % 12;
      const amostraMenor = a.tom >= 12, projetoMenor = tomProjeto >= 12;
      if (amostraMenor !== projetoMenor) para = projetoMenor ? (para + 3) % 12 : (para + 9) % 12;
    }
    if (de < 0) return 0;
    let d = ((para - de) % 12 + 12) % 12;
    if (d > 5) d -= 12;
    return d;
  }

  // ------------------------------------------------------------------ FitCurve (encaixar na nota)
  function curvaEncaixe(tipo, tamanhoPct, forma) {
    const len = Math.max(0, Math.min(1, tamanhoPct / 100));
    let rs = 0, re = 0;
    if (tipo === 1) re = len; else if (tipo === 2) rs = len; else if (tipo === 3) rs = re = Math.min(len, 0.5);
    const k = Math.pow(2, Math.max(-100, Math.min(100, forma)) / 50);
    const f1 = rs / (k + 1) + (1 - rs - re) + re / (k + 1);
    return function velocidade(p) {
      p = Math.max(0, Math.min(1, p));
      let v = 1;
      if (rs > 0 && p < rs) v = Math.pow(p / rs, k);
      else if (re > 0 && p > 1 - re) v = Math.pow((1 - p) / re, k);
      return v / f1;
    };
  }

  // ------------------------------------------------------------------ sons sintetizados dos pads vazios
  function aleatorio(semente) {   // mulberry32: o mesmo som em todo play
    let a = semente >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const NOMES_SINT = ['Bumbo', 'Aro', 'Caixa', 'Palma', 'Chimbal', 'Chimbal aberto', 'Tom grave', 'Tom agudo',
    'Prato', 'Chocalho', 'Sub 808', 'Baixo', 'Acorde', 'Dedilhado', 'Sino', 'Zap'];
  const KITS = {
    eletronico: { dec: 1, bumboDe: 150, bumboPara: 50, crush: 0 },
    '808': { dec: 1.8, bumboDe: 120, bumboPara: 44, crush: 0 },
    lofi: { dec: 0.8, bumboDe: 140, bumboPara: 55, crush: 6 }
  };
  const cacheKits = {};
  function gerarKit(nomeKit, sr) {
    const chave = nomeKit + '@' + sr;
    if (cacheKits[chave]) return cacheKits[chave];
    const K = KITS[nomeKit] || KITS.eletronico;
    const sons = [];
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    const METAL = [3150, 4270, 5340, 6870], ACORDE = [57, 60, 64, 69].map(hz);
    for (let p = 0; p < 16; p++) {
      const rnd = aleatorio(1000 + p * 77);
      const dur = [0.5 * K.dec, 0.12, 0.3, 0.35, 0.09, 0.45 * K.dec, 0.5, 0.4, 1.4, 0.18, 1.4 * K.dec, 0.6, 0.8, 0.7, 1.6, 0.3][p];
      const n = Math.floor(dur * sr);
      const x = new Float32Array(n);
      let fase = 0, f1 = 0, f2 = 0, ant = 0, ant2 = 0;
      const ruido = () => rnd() * 2 - 1;
      const agudo = () => { const r = ruido(); const y = r - ant; ant = r; const z = y - ant2; ant2 = y; return z * 0.5; };
      const ks = [];   // Karplus-Strong do dedilhado
      if (p === 13) { const per = Math.round(sr / hz(64)); for (let i = 0; i < per; i++) ks.push(ruido()); }
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        let v = 0;
        switch (p) {
          case 0: { const f = K.bumboPara + (K.bumboDe - K.bumboPara) * Math.exp(-t / 0.04); fase += f / sr; v = Math.sin(2 * Math.PI * fase) * Math.exp(-t / (0.16 * K.dec)) + (t < 0.004 ? ruido() * 0.3 : 0); break; }
          case 1: fase += 1700 / sr; v = (Math.sin(2 * Math.PI * fase) * 0.6 + ruido() * 0.4) * Math.exp(-t / 0.018); break;
          case 2: fase += (190 + 40 * Math.exp(-t / 0.02)) / sr; v = Math.sin(2 * Math.PI * fase) * Math.exp(-t / 0.05) * 0.6 + agudo() * Math.exp(-t / 0.09); break;
          case 3: { const env = Math.exp(-t / 0.006) + (t >= 0.011 ? Math.exp(-(t - 0.011) / 0.006) : 0) + (t >= 0.022 ? Math.exp(-(t - 0.022) / 0.09) : 0); f1 += 0.35 * (agudo() - f1); v = f1 * env * 2.2; break; }
          case 4: v = agudo() * Math.exp(-t / 0.018); break;
          case 5: v = agudo() * Math.exp(-t / (0.14 * K.dec)); break;
          case 6: fase += (85 + 40 * Math.exp(-t / 0.05)) / sr; v = Math.sin(2 * Math.PI * fase) * Math.exp(-t / 0.15); break;
          case 7: fase += (145 + 50 * Math.exp(-t / 0.05)) / sr; v = Math.sin(2 * Math.PI * fase) * Math.exp(-t / 0.12); break;
          case 8: { let met = 0; for (let q = 0; q < 4; q++) met += Math.sign(Math.sin(2 * Math.PI * METAL[q] * t)); v = (agudo() * 0.7 + met * 0.06) * Math.exp(-t / 0.45); break; }
          case 9: v = agudo() * Math.min(1, t / 0.02) * Math.exp(-t / 0.05); break;
          case 10: { fase += hz(33) * (1 + 0.5 * Math.exp(-t / 0.03)) / sr; const s = Math.sin(2 * Math.PI * fase); v = Math.tanh(1.8 * s) * Math.exp(-t / (0.5 * K.dec)); break; }
          case 11: { fase = (fase + hz(45) / sr) % 1; const saw = 2 * fase - 1; const corte = 0.02 + 0.15 * Math.exp(-t / 0.08); f1 += corte * (saw - f1); f2 += corte * (f1 - f2); v = f2 * Math.exp(-t / 0.35) * 1.5; break; }
          case 12: { let s = 0; for (let q = 0; q < 4; q++) s += ((ACORDE[q] * t) % 1) * 2 - 1; const corte = 0.05 + 0.25 * Math.exp(-t / 0.12); f1 += corte * (s / 4 - f1); v = f1 * Math.exp(-t / 0.35); break; }
          case 13: { const j = i % ks.length; const viz = ks[(j + 1) % ks.length]; v = ks[j]; ks[j] = 0.497 * (ks[j] + viz); break; }
          case 14: { const mod = Math.sin(2 * Math.PI * hz(81) * 3.5 * t) * 2.5 * Math.exp(-t / 0.4); v = Math.sin(2 * Math.PI * hz(81) * t + mod) * Math.exp(-t / 0.6); break; }
          case 15: { const f = 100 + 2400 * Math.exp(-t / 0.05); fase += f / sr; v = Math.sin(2 * Math.PI * fase) * Math.exp(-t / 0.1); break; }
        }
        x[i] = v;
      }
      // lo-fi: menos bits e taxa menor
      if (K.crush) {
        const passo = Math.max(1, Math.round(sr / 11025)), q = Math.pow(2, K.crush);
        for (let i = 0; i < n; i++) x[i] = Math.round(x[Math.floor(i / passo) * passo] * q) / q;
      }
      let pico = 0;
      for (let i = 0; i < n; i++) pico = Math.max(pico, Math.abs(x[i]));
      if (pico > 0) for (let i = 0; i < n; i++) x[i] *= 0.8 / pico;
      for (let i = 0; i < Math.min(n, 64); i++) x[n - 1 - i] *= i / 64;   // sem estalo no fim
      // a nota de cada som sintetizado é conhecida: não precisa analisar. Bateria e zap ficam sem tom
      // (não são transpostos ao seguir o tom do projeto)
      const nota = { 10: 33, 11: 45, 13: 64, 14: 81 }[p];
      const analise = { valido: true, tonal: nota != null || p === 12, notaUnica: nota != null, tom: p === 12 ? 21 : -1,
        conf: p === 12 ? 0.9 : 0, raizMidi: nota != null ? nota : -1, forcaRaiz: nota != null ? 1 : 0, planura: 0.1, chroma: new Array(12).fill(0) };
      sons.push({ nome: NOMES_SINT[p], canais: [x], sr, analise });
    }
    return (cacheKits[chave] = sons);
  }

  // ------------------------------------------------------------------ guardar amostras no estado
  const MAX_SEG_ESTADO = 30;
  function codificar(canais, sr) {
    const nch = Math.min(2, canais.length), len = Math.min(canais[0].length, Math.floor(sr * MAX_SEG_ESTADO));
    const i16 = new Int16Array(len * nch);
    for (let i = 0; i < len; i++)
      for (let c = 0; c < nch; c++) i16[i * nch + c] = Math.max(-32768, Math.min(32767, Math.round(canais[c][i] * 32767)));
    const bytes = new Uint8Array(i16.buffer);
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return { sr, ch: nch, b64: btoa(s) };
  }
  function decodificar(o) {
    const bin = atob(o.b64), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const i16 = new Int16Array(bytes.buffer, 0, bytes.length >> 1), nch = o.ch || 1, len = Math.floor(i16.length / nch);
    const canais = [];
    for (let c = 0; c < nch; c++) {
      const x = new Float32Array(len);
      for (let i = 0; i < len; i++) x[i] = i16[i * nch + c] / 32767;
      canais.push(x);
    }
    return canais;
  }

  const PADRAO_PAD = { afinacao: 0, fino: 0, volume: 0, pan: 0, ataque: 0, release: 60, modo: 0, choke: 0,
    reverso: false, seguirTom: true, encaixar: false, curva: 0, curvaTam: 25, forma: 0 };

  // ------------------------------------------------------------------ o plugin
  (window.PLUGINS = window.PLUGINS || []).push({
    id: 'keyrack',
    nome: 'Key Rack',
    tipo: 'instrumento',
    versao: '0.2-web',
    descricao: 'Bateria de 16 pads que descobre o tom de cada amostra e pode afinar tudo no tom da música.',
    _analise: { analisarAmostra, semitonsParaTom, camelot, camelotParaTom, nomeTom, nomeNotaMidi, rotuloCurto, curvaEncaixe, gerarKit },

    criar(ctx, saida, api) {
      api = api || {};
      const mestre = ctx.createGain();
      mestre.connect(saida);
      const geral = { tomProjeto: 'off', volume: 0, kit: 'eletronico' };
      const pads = [];
      for (let i = 0; i < 16; i++) pads.push(Object.assign({ amostra: null }, PADRAO_PAD));
      // amostra: { nome, canais, sr, analise, salvo, buf, bufRev }
      let sint = gerarKit(geral.kit, ctx.sampleRate);
      const vozes = [];
      let selecionado = 0, redesenhar = null;

      const dB = (v) => Math.pow(10, v / 20);
      function aplicarVolume() { mestre.gain.setValueAtTime(dB(geral.volume), ctx.currentTime); }
      aplicarVolume();

      function fonte(i) { return pads[i].amostra || sint[i]; }
      function tomDoProjeto() {
        if (geral.tomProjeto === 'off') return -1;
        if (geral.tomProjeto === 'daw') return camelotParaTom(api.tom ? api.tom() : null);
        return +geral.tomProjeto;
      }
      function semitonsAuto(i) {
        if (!pads[i].seguirTom) return 0;
        return semitonsParaTom(fonte(i).analise, tomDoProjeto());
      }
      function centsAuto(i) {
        const a = fonte(i).analise;
        if (tomDoProjeto() < 0 || !pads[i].seguirTom || !a) return 0;
        return a.tonal && a.notaUnica ? -raizCents(a) : 0;
      }
      function bufferDe(i, reverso) {
        const f = fonte(i);
        if (!f.buf) {
          const len = f.canais[0].length;
          f.buf = ctx.createBuffer(f.canais.length, len, f.sr);
          f.canais.forEach((c, k) => f.buf.getChannelData(k).set(c));
        }
        if (!reverso) return f.buf;
        if (!f.bufRev) {
          f.bufRev = ctx.createBuffer(f.buf.numberOfChannels, f.buf.length, f.sr);
          for (let k = 0; k < f.buf.numberOfChannels; k++) f.bufRev.getChannelData(k).set(f.canais[k].slice().reverse());
        }
        return f.bufRev;
      }
      function parar(v, t) { try { v.src.stop(t); } catch (e) { /* já parada */ } }
      function cortar(v, t) {
        t = Math.max(t, v.inicio);
        const g = v.g.gain;
        if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else g.cancelScheduledValues(t);
        g.setTargetAtTime(0, t, 0.0015);   // 5 ms, como no original
        parar(v, t + 0.03);
        v.fim = t + 0.03;
      }

      function tocar(nota, t, dur, vel) {
        const i = nota - 36;
        if (i < 0 || i > 15) return;
        const p = pads[i];
        t = Math.max(t || 0, ctx.currentTime);
        dur = Math.max(0.01, dur || 0.25);
        vel = vel == null ? 0.8 : vel;

        // mesmo pad = monofônico; grupo de choke corta os outros do grupo
        for (let k = vozes.length - 1; k >= 0; k--) {
          const v = vozes[k];
          if (v.fim <= ctx.currentTime) { vozes.splice(k, 1); continue; }
          if (v.fim > t && (v.pad === i || (p.choke > 0 && pads[v.pad].choke === p.choke))) cortar(v, t);
        }
        if (vozes.length >= 32) cortar(vozes.shift(), t);

        const buf = bufferDe(i, p.reverso);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const loop = p.modo === 2;
        src.loop = loop;
        let tocaAte;
        if (p.encaixar) {
          // a amostra inteira dura a nota; afinação e seguir tom não valem
          const base = buf.duration / dur;
          if (p.curva === 0 || loop) src.playbackRate.setValueAtTime(base, t);
          else {
            const vel2 = curvaEncaixe(p.curva, p.curvaTam, p.forma), pts = new Float32Array(64);
            for (let k = 0; k < 64; k++) pts[k] = base * vel2(k / 63);
            src.playbackRate.setValueCurveAtTime(pts, t, dur);
          }
          tocaAte = t + dur;
        } else {
          const semis = p.afinacao + p.fino / 100 + semitonsAuto(i) + centsAuto(i) / 100;
          const taxa = Math.pow(2, semis / 12);
          src.playbackRate.setValueAtTime(taxa, t);
          tocaAte = t + buf.duration / taxa;
        }

        const g = ctx.createGain(), pan = ctx.createStereoPanner();
        pan.pan.setValueAtTime(p.pan, t);
        const nivel = vel * dB(p.volume);
        const at = p.ataque / 1000;
        const tSolta = t + dur;
        g.gain.setValueAtTime(0, t);
        if (at <= 0) g.gain.setValueAtTime(nivel, t);
        else if (p.modo !== 0 && t + at > tSolta) g.gain.linearRampToValueAtTime(nivel * dur / at, tSolta);
        else g.gain.linearRampToValueAtTime(nivel, t + at);

        let fim = loop ? Infinity : tocaAte;
        if (p.modo !== 0 && tSolta < fim) {   // Gate e Loop soltam no fim da nota; One-shot toca até o fim
          const rel = Math.max(0.005, p.release / 1000);
          g.gain.setTargetAtTime(0, tSolta, rel / 6.91);
          fim = Math.min(fim, tSolta + rel * 1.2 + 0.02);
        }
        src.connect(g); g.connect(pan); pan.connect(mestre);
        src.start(t);
        if (isFinite(fim)) parar({ src }, fim + 0.01);
        const v = { pad: i, src, g, pan, inicio: t, fim };
        src.onended = () => {
          try { src.disconnect(); g.disconnect(); pan.disconnect(); } catch (e) { /* ok */ }
          const k = vozes.indexOf(v);
          if (k >= 0) vozes.splice(k, 1);
        };
        vozes.push(v);
      }

      function definirAmostra(i, nome, canais, sr, analise, salvo) {
        if (canais[0].length > sr * 600) canais = canais.map((c) => c.subarray(0, Math.floor(sr * 600)));
        const am = { nome, canais, sr, analise: analise || null, salvo: salvo || null };
        pads[i].amostra = am;
        if (!am.analise) {
          setTimeout(() => {
            if (pads[i].amostra !== am) return;
            am.analise = analisarAmostra(canais, sr);
            if (redesenhar) redesenhar();
          }, 0);
        }
        if (redesenhar) redesenhar();
      }
      function amostraDeBuffer(i, ab, nome) {
        const canais = [];
        for (let c = 0; c < Math.min(2, ab.numberOfChannels); c++) canais.push(new Float32Array(ab.getChannelData(c)));
        definirAmostra(i, nome, canais, ab.sampleRate);
      }

      function estado() {
        return {
          versao: 1, tomProjeto: geral.tomProjeto, volume: geral.volume, kit: geral.kit,
          pads: pads.map((p) => {
            const o = {};
            for (const k in PADRAO_PAD) o[k] = p[k];
            if (p.amostra) {
              if (!p.amostra.salvo) p.amostra.salvo = codificar(p.amostra.canais, p.amostra.sr);
              o.amostra = Object.assign({ nome: p.amostra.nome, analise: p.amostra.analise }, p.amostra.salvo);
            }
            return o;
          })
        };
      }
      function carregar(obj) {
        if (!obj) return;
        if (obj.tomProjeto != null) geral.tomProjeto = obj.tomProjeto;
        if (obj.volume != null) geral.volume = +obj.volume;
        if (obj.kit && KITS[obj.kit]) { geral.kit = obj.kit; sint = gerarKit(geral.kit, ctx.sampleRate); }
        aplicarVolume();
        (obj.pads || []).slice(0, 16).forEach((o, i) => {
          for (const k in PADRAO_PAD) if (o[k] != null) pads[i][k] = o[k];
          pads[i].amostra = null;
          if (o.amostra && o.amostra.b64) {
            const s = { sr: o.amostra.sr, ch: o.amostra.ch, b64: o.amostra.b64 };
            definirAmostra(i, o.amostra.nome || 'amostra', decodificar(s), s.sr, o.amostra.analise, s);
          }
        });
        if (redesenhar) redesenhar();
      }

      const presets = [
        { nome: 'Kit eletrônico', valores: { kit: 'eletronico' } },
        { nome: 'Kit 808', valores: { kit: '808' } },
        { nome: 'Kit lo-fi', valores: { kit: 'lofi' } }
      ];
      function usarPreset(i) {
        const pr = presets[i];
        if (!pr) return;
        geral.kit = pr.valores.kit;
        sint = gerarKit(geral.kit, ctx.sampleRate);   // só os pads sem amostra mudam
        if (redesenhar) redesenhar();
      }

      // ---------------------------------------------------------------- interface
      function painel(el) {
        const opcoesTom = ['<option value="off">Desligado</option>', '<option value="daw">Seguir a DAW</option>']
          .concat(Array.from({ length: 24 }, (_, k) => `<option value="${k}">${nomeTom(k)} (${camelot(k)})</option>`)).join('');
        el.innerHTML = `
<style>
.keyrack-r{font:12px system-ui,sans-serif;color:#e8e8f0;display:flex;flex-direction:column;gap:6px;height:100%;box-sizing:border-box;padding:6px}
.keyrack-top{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.keyrack-top select,.keyrack-ed select{background:#262838;color:#e8e8f0;border:1px solid #3a3d55;border-radius:4px;font-size:11px}
.keyrack-corpo{display:flex;gap:8px;flex:1;min-height:0}
.keyrack-grade{display:grid;grid-template-columns:repeat(4,64px);grid-template-rows:repeat(4,1fr);gap:4px}
.keyrack-pad{background:#262838;border:1px solid #3a3d55;border-radius:6px;padding:3px;cursor:pointer;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;user-select:none}
.keyrack-pad.sel{border-color:#ffb347;box-shadow:0 0 0 1px #ffb347}
.keyrack-pad.cheio{background:#2e3350}
.keyrack-pad.arrasta{background:#41507a}
.keyrack-pad.bate{background:#ffb34755}
.keyrack-pad b{font-size:10px;color:#8a90a8}
.keyrack-pad span{font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.keyrack-pad i{font-style:normal;font-size:10px;color:#7fd1ff}
.keyrack-ed{flex:1;display:flex;flex-direction:column;gap:3px;min-width:0;overflow:auto}
.keyrack-ed .tit{font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.keyrack-ed .info{color:#7fd1ff;font-size:11px;min-height:14px}
.keyrack-lin{display:grid;grid-template-columns:72px 1fr 44px;align-items:center;gap:4px;font-size:11px}
.keyrack-lin input[type=range]{width:100%}
.keyrack-btns{display:flex;gap:4px;flex-wrap:wrap}
.keyrack-btns button{background:#34385a;color:#e8e8f0;border:1px solid #4a4f78;border-radius:4px;font-size:11px;padding:2px 6px;cursor:pointer}
.keyrack-chk{display:flex;gap:8px;flex-wrap:wrap;font-size:11px}
.keyrack-dica{color:#8a90a8;font-size:10px}
</style>
<div class="keyrack-r">
  <div class="keyrack-top">
    <label>Tom do projeto <select data-g="tomProjeto">${opcoesTom}</select></label>
    <label>Volume geral <input type="range" data-g="volume" min="-48" max="6" step="0.5" style="width:80px"></label>
    <label>Kit <select data-g="kit"><option value="eletronico">Eletrônico</option><option value="808">808</option><option value="lofi">Lo-fi</option></select></label>
  </div>
  <div class="keyrack-corpo">
    <div class="keyrack-grade"></div>
    <div class="keyrack-ed"></div>
  </div>
  <div class="keyrack-dica">Arraste um arquivo de áudio para um pad. Notas 36 a 51 tocam os pads 1 a 16.</div>
</div>`;
        const grade = el.querySelector('.keyrack-grade'), ed = el.querySelector('.keyrack-ed');
        const arquivo = document.createElement('input');
        arquivo.type = 'file'; arquivo.accept = 'audio/*'; arquivo.style.display = 'none';
        el.appendChild(arquivo);

        function carregarArquivo(i, file) {
          if (!file) return;
          file.arrayBuffer().then((ab) => new Promise((ok, erro) => {
            const pr = ctx.decodeAudioData(ab, ok, erro);
            if (pr && pr.then) pr.then(ok, erro);
          })).then((buf) => amostraDeBuffer(i, buf, file.name.replace(/\.[^.]+$/, '')))
            .catch(() => api.avisar && api.avisar('Não consegui abrir esse arquivo de áudio.'));
        }
        arquivo.onchange = () => { carregarArquivo(selecionado, arquivo.files[0]); arquivo.value = ''; };

        // pads: ordem de baixo para cima, como numa MPC (pad 1 embaixo à esquerda)
        const elPads = [];
        for (let lin = 3; lin >= 0; lin--) {
          for (let col = 0; col < 4; col++) {
            const i = lin * 4 + col, d = document.createElement('div');
            d.className = 'keyrack-pad';
            d.onmousedown = () => {
              selecionado = i;
              tocar(36 + i, ctx.currentTime, 0.4, 0.8);
              d.classList.add('bate'); setTimeout(() => d.classList.remove('bate'), 120);
              desenhar();
            };
            d.ondragover = (e) => { e.preventDefault(); d.classList.add('arrasta'); };
            d.ondragleave = () => d.classList.remove('arrasta');
            d.ondrop = (e) => {
              e.preventDefault(); d.classList.remove('arrasta');
              selecionado = i;
              const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
              if (f) carregarArquivo(i, f);
            };
            grade.appendChild(d);
            elPads[i] = d;
          }
        }

        el.querySelectorAll('[data-g]').forEach((c) => {
          c.oninput = c.onchange = () => {
            const k = c.dataset.g;
            if (k === 'volume') { geral.volume = +c.value; aplicarVolume(); }
            else if (k === 'kit') usarPreset(presets.findIndex((p) => p.valores.kit === c.value));
            else { geral.tomProjeto = c.value; desenhar(); }
          };
        });

        function linha(rot, k, min, max, passo, fmt) {
          return `<div class="keyrack-lin"><span>${rot}</span><input type="range" data-p="${k}" min="${min}" max="${max}" step="${passo}"><span data-v="${k}"></span></div>`;
        }
        ed.innerHTML = `
<div class="tit"></div><div class="info"></div>
<div class="keyrack-btns">
  <button data-a="clipe">Pegar do clipe selecionado</button><button data-a="abrir">Abrir arquivo</button><button data-a="limpar">Limpar pad</button>
</div>
${linha('Afinação', 'afinacao', -24, 24, 1)}${linha('Fino', 'fino', -100, 100, 1)}${linha('Volume', 'volume', -48, 12, 0.5)}
${linha('Pan', 'pan', -1, 1, 0.01)}${linha('Ataque', 'ataque', 0, 2000, 1)}${linha('Release', 'release', 5, 5000, 5)}
<div class="keyrack-chk">
  <label>Modo <select data-p="modo"><option value="0">One-shot</option><option value="1">Gate</option><option value="2">Loop</option></select></label>
  <label>Choke <select data-p="choke"><option value="0">Nenhum</option><option>1</option><option>2</option><option>3</option><option>4</option></select></label>
</div>
<div class="keyrack-chk">
  <label><input type="checkbox" data-p="seguirTom"> Seguir tom</label>
  <label><input type="checkbox" data-p="reverso"> Reverso</label>
  <label><input type="checkbox" data-p="encaixar"> Encaixar na nota</label>
</div>
<div class="keyrack-chk">
  <label>Curva <select data-p="curva"><option value="0">Constante</option><option value="1">Tape stop</option><option value="2">Tape start</option><option value="3">Start + stop</option></select></label>
</div>
${linha('Tam. curva', 'curvaTam', 0, 100, 1)}${linha('Forma', 'forma', -100, 100, 1)}`;

        ed.querySelectorAll('[data-p]').forEach((c) => {
          c.oninput = c.onchange = () => {
            const k = c.dataset.p, p = pads[selecionado];
            if (c.type === 'checkbox') p[k] = c.checked;
            else p[k] = +c.value;
            desenhar();
          };
        });
        ed.querySelector('[data-a="clipe"]').onclick = () => {
          const ab = api.audioDoClipe ? api.audioDoClipe() : null;
          if (!ab) { if (api.avisar) api.avisar('Selecione um clipe de áudio primeiro.'); return; }
          amostraDeBuffer(selecionado, ab, 'Clipe');
        };
        ed.querySelector('[data-a="abrir"]').onclick = () => arquivo.click();
        ed.querySelector('[data-a="limpar"]').onclick = () => { pads[selecionado].amostra = null; desenhar(); };

        function texto(k, v) {
          if (k === 'volume') return v.toFixed(1) + ' dB';
          if (k === 'pan') return v === 0 ? 'C' : (v < 0 ? 'E ' : 'D ') + Math.round(Math.abs(v) * 100);
          if (k === 'ataque' || k === 'release') return Math.round(v) + ' ms';
          if (k === 'fino') return v + ' c';
          if (k === 'curvaTam') return v + '%';
          return String(v);
        }
        function desenhar() {
          el.querySelector('[data-g="tomProjeto"]').value = String(geral.tomProjeto);
          el.querySelector('[data-g="volume"]').value = geral.volume;
          el.querySelector('[data-g="kit"]').value = geral.kit;
          for (let i = 0; i < 16; i++) {
            const f = fonte(i), s = semitonsAuto(i);
            elPads[i].className = 'keyrack-pad' + (i === selecionado ? ' sel' : '') + (pads[i].amostra ? ' cheio' : '');
            elPads[i].innerHTML = `<b>${i + 1}</b><span title="${f.nome}">${f.nome}</span><i>${rotuloCurto(f.analise)}${s && !pads[i].encaixar ? ' ' + (s > 0 ? '+' : '') + s : ''}</i>`;
          }
          const p = pads[selecionado], f = fonte(selecionado), s = semitonsAuto(selecionado);
          ed.querySelector('.tit').textContent = `Pad ${selecionado + 1} · ${f.nome}${p.amostra ? '' : ' (sintetizado)'}`;
          let info = rotuloLongo(f.analise);
          if (tomDoProjeto() >= 0 && p.seguirTom && f.analise && f.analise.tonal)
            info += p.encaixar ? ' · encaixe ligado: não afina' : ` · afinado ${s > 0 ? '+' : ''}${s} st para ${nomeTomCurto(tomDoProjeto())}`;
          ed.querySelector('.info').textContent = info;
          ed.querySelectorAll('[data-p]').forEach((c) => {
            const k = c.dataset.p;
            if (c.type === 'checkbox') c.checked = !!p[k]; else c.value = String(p[k]);
            const v = ed.querySelector(`[data-v="${k}"]`);
            if (v) v.textContent = texto(k, p[k]);
          });
        }
        redesenhar = () => { if (!el.isConnected) { redesenhar = null; return; } desenhar(); };
        desenhar();
      }

      function destruir() {
        for (const v of vozes) { parar(v, 0); try { v.src.disconnect(); v.g.disconnect(); v.pan.disconnect(); } catch (e) { /* ok */ } }
        vozes.length = 0;
        redesenhar = null;
        try { mestre.disconnect(); } catch (e) { /* ok */ }
      }

      return { painel, estado, carregar, destruir, tocar, presets, usarPreset };
    }
  });
})();
