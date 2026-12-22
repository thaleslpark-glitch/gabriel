/* SawBass 0.13 (VST JUCE/C++ do Thales, F:\SawBassBuild) portado para Web Audio no Estúdio do Gabriel.
   Entrou: 4 osciladores + núcleo SawBass (6 modos) + sub, filtros A/B, 4 envelopes, 2 LFOs, glide, Thump,
   distorção (5 tipos), chorus, EQ, delay, reverb, compressor, Clean (grave mono + teto) e Pump no tempo.
   Ficou de fora: arpejador/sequencer, sidechain por outra faixa, Sync Env do núcleo, modulação de ressonância,
   rotação de fase do Clean e o Dive/Analog/LoFi/ducking do delay. Fase constante: toda nota começa na mesma fase. */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const frac = x => x - Math.floor(x);
  const notaHz = n => 440 * Math.pow(2, (n - 69) / 12);
  const dbGanho = db => Math.pow(10, db / 20);
  const LFO_DIV = [0, 4, 2, 1, 0.5, 0.25, 0.125, 2 / 3, 1 / 3, 1 / 6, 1.5, 0.75, 0.375];
  const DLY_DIV = [0.125, 1 / 6, 0.25, 1 / 3, 0.375, 0.5, 2 / 3, 0.75, 1, 1.5, 2, 4];

  // ---------- parâmetros (mesmos ids e padrões do Params.h) ----------
  const DEF = {
    mixA: 1, mixB: 1, p3Route: 0,
    coreOn: 0, coreMode: 0, coreVoices: 1, coreDetune: 0.2, coreShape: 0, coreSyncEnv: 0, coreOct: 0, coreStereo: 0.5, coreVol: 0.8, coreBite: 0,
    subWave: 0, subOct: 0, subVol: 0, subPost: 1,
    faType: 2, faCut: 1200, faReso: 0.2, faDrive: 0, faKey: 0.5, faEnv: 0.4,
    fbType: 0, fbCut: 3000, fbReso: 0.2, fbDrive: 0, fbKey: 0.5, fbEnv: 0,
    feA: 0.001, feD: 0.25, feS: 0, feR: 0.1, aeA: 0.001, aeD: 0.3, aeS: 0.8, aeR: 0.08,
    abA: 0.001, abD: 0.3, abS: 0.8, abR: 0.08, velSens: 0.5,
    meA: 0.001, meD: 0.2, meS: 0, meR: 0.1, meDest: 0, meAmt: 0,
    l1On: 0, l1Phase: 0, l1Wave: 0, l1Sync: 4, l1Rate: 2, l1Dest: 0, l1Amt: 0, l1Retrig: 1,
    l2On: 0, l2Phase: 0, l2Wave: 1, l2Sync: 0, l2Rate: 0.5, l2Dest: 0, l2Amt: 0, l2Retrig: 0,
    voiceMode: 0, glide: 0.04, glideMode: 0, legato: 1, portCurve: 0, portType: 0, master: 0.7,
    distOn: 0, distType: 0, distAmt: 0.3, distMix: 1,
    choOn: 0, choRate: 0.6, choDepth: 0.4, choMix: 0.35,
    eqOn: 0, eqLow: 0, eqHigh: 0,
    dlyOn: 0, dlyL: 7, dlyR: 5, dlyFb: 0.3, dlyPing: 1, dlyLp: 8000, dlyHp: 150, dlyWidth: 1, dlyMix: 0.2, dlySync: 1, dlyMs: 350, dlyOffs: 0,
    revOn: 0, revSize: 0.6, revDamp: 0.5, revWidth: 1, revPre: 10, revMix: 0.15,
    cmpOn: 0, cmpThresh: -18, cmpRatio: 4, cmpAtt: 5, cmpRel: 150, cmpMakeup: 0,
    scOn: 0, scSrc: 0, scDepth: 1, scLen: 0.4, scTime: 0, pumpRate: 8,
    clnOn: 1, clnMono: 120, clnPhase: 0, clnGlue: 0.3, clnCeil: -1,
    thOn: 0, thA: 0.0005, thD: 0.18, thS: 0, thR: 0.05, thMix: 0.5, thPitch: 24, thSweep: 0.035, thTune: 1, thFreq: 50,
    thClick: 0.3, thDrive: 0.2, thPunch: 0, thRoute: 0, thWave: 0, thCurve: 0, thEnd: 0, thClkType: 0, thClkTone: 6000, thDrvType: 0,
    outTrim: 0
  };
  const OSC_DEF = { Wave: 2, Voices: 1, Detune: 0.15, Oct: 0, Note: 0, Fine: 0, Pw: 0.5, Stereo: 0.5, Vol: 0 };
  for (let o = 1; o <= 4; o++) for (const k in OSC_DEF) DEF['o' + o + k] = OSC_DEF[k];
  DEF.o1Vol = 0.8; DEF.o2Wave = 3;

  // ---------- presets de fábrica (valores iguais ao Presets.h) ----------
  const PRESETS_SRC = [
    { nome: 'EH Motosserra BR 2010', cat: 'eh', v: { outTrim: -4.205, coreOn: 1, coreMode: 5, coreVoices: 1, coreShape: 0.4, coreBite: 1, coreStereo: 0, coreVol: 0.8,
      o1Vol: 0, faType: 0, aeA: 0.0005, aeD: 0.2, aeS: 0.65, aeR: 0.005, distOn: 1, distType: 4, distAmt: 0.56, distMix: 1,
      clnOn: 1, clnMono: 150, clnGlue: 0, master: 0.7, scOn: 1, scSrc: 1, pumpRate: 8, scDepth: 0.5, scLen: 0.35 } },
    { nome: 'BR Dirt Electro', cat: 'br', v: { outTrim: -10.54, coreOn: 1, coreMode: 5, coreVoices: 1, coreShape: 0.7, coreBite: 0.6, coreStereo: 0, coreVol: 0.8,
      o1Vol: 0.35, o1Wave: 3, o1Pw: 0.15, o1Oct: 1, o1Voices: 2, o1Detune: 0.2, o1Stereo: 0.6,
      faType: 2, faCut: 6500, faReso: 0.35, faDrive: 0.5, faEnv: -0.45, feA: 0.08, feD: 0.18, feS: 0.3,
      aeA: 0.0005, aeD: 0.25, aeS: 0.75, aeR: 0.01, distOn: 1, distType: 4, distAmt: 0.72, distMix: 1,
      clnOn: 1, clnMono: 150, clnGlue: 0.2, scOn: 1, scSrc: 1, pumpRate: 8, scDepth: 0.5, scLen: 0.35, master: 0.7 } },
    { nome: 'BR Dirtyloud What U Think', cat: 'br', v: { outTrim: -9.76, coreOn: 1, p3Route: 0, aeA: 0.0005, aeR: 0.01, aeS: 0.9, clnOn: 1, clnMono: 120, voiceMode: 0, legato: 0, glide: 0,
      coreMode: 4, coreVoices: 6, coreDetune: 0.835, coreShape: 0.218, coreBite: 0.354, coreStereo: 1, coreOct: 1, subVol: 0.0946,
      o1Vol: 0.689, o1Wave: 3, o1Voices: 4, o1Detune: 0.475, o1Oct: 0, o1Pw: 0.338, faType: 0, faCut: 2120, faReso: 0.229, faDrive: 0.165, faEnv: -0.481,
      feD: 0.0224, feS: 1, distOn: 1, distType: 1, distAmt: 0.743, l1On: 1, l1Sync: 5, l1Dest: 5, l1Amt: 0.835, l1Wave: 4,
      eqOn: 1, eqLow: 6.84, eqHigh: 8, choOn: 0, master: 0.7, scOn: 1, scSrc: 1, pumpRate: 8, scDepth: 0.5, scLen: 0.35 } },
    { nome: 'BR FTampa Rush', cat: 'br', v: { outTrim: -2.357, coreOn: 1, p3Route: 0, aeA: 0.0005, aeR: 0.01, aeS: 0.9, clnOn: 1, clnMono: 120, voiceMode: 0, legato: 0, glide: 0,
      coreMode: 2, coreVoices: 7, coreDetune: 0.277, coreShape: 0.407, coreBite: 0.135, coreStereo: 0.92, coreOct: 1, subVol: 0.531,
      o1Vol: 0.292, o1Wave: 2, o1Voices: 8, o1Detune: 0.525, o1Oct: -1, o1Pw: 0.623, faType: 3, faCut: 5190, faReso: 0.575, faDrive: 0.298, faEnv: 0.832,
      feD: 0.02, feS: 0.332, distOn: 1, distType: 0, distAmt: 0.77, l1On: 0, eqOn: 1, eqLow: -3.38, eqHigh: 3.88, choOn: 1, choMix: 0.498,
      master: 0.7, scOn: 1, scSrc: 1, pumpRate: 8, scDepth: 0.5, scLen: 0.35 } },
    { nome: 'EH Dirty Dutch', cat: 'eh', v: { outTrim: -3.971, coreMode: 1, coreVoices: 5, coreDetune: 0.35, coreStereo: 0.8, subVol: 0.35,
      faCut: 700, faReso: 0.3, faEnv: 0.45, feD: 0.22, feS: 0.2, distOn: 1, distAmt: 0.45, distMix: 0.7, scOn: 1, scSrc: 1, scDepth: 0.5, master: 0.6 } },
    { nome: 'EH Reese Sub', cat: 'eh', v: { coreMode: 1, coreVoices: 2, coreDetune: 0.18, coreStereo: 0.25, subVol: 0.8,
      faCut: 900, faReso: 0.15, faEnv: 0.15, feS: 0.6, aeS: 1, aeR: 0.15, glide: 0.06, l2Wave: 1, l2Rate: 0.3, l2Dest: 9, l2Amt: 0.15, master: 0.687 } },
    { nome: 'EH Wobble 1/8', cat: 'eh', v: { outTrim: -3.093, coreMode: 4, coreShape: 0.35, coreVoices: 3, coreDetune: 0.15, subVol: 0.5,
      faCut: 220, faReso: 0.5, faEnv: 0.1, feS: 0.5, l1Sync: 4, l1Dest: 1, l1Amt: 0.5, distOn: 1, distAmt: 0.25, master: 0.5 } },
    { nome: 'PSY Rolling Bass', cat: 'psy', v: { outTrim: 7.94, faCut: 240, faReso: 0.2, faEnv: 0.45, faKey: 0.4, feD: 0.11,
      aeD: 0.16, aeS: 0, aeR: 0.04, velSens: 0.3, glide: 0, eqOn: 1, eqLow: 2, master: 1 } },
    { nome: 'PSY Acid Squelch', cat: 'psy', v: { outTrim: -5.63, faCut: 280, faReso: 0.82, faEnv: 0.6, feD: 0.22, feS: 0.05,
      glide: 0.06, distOn: 1, distAmt: 0.4, distMix: 0.8, dlyOn: 1, dlyL: 7, dlyR: 7, dlyFb: 0.45, dlyMix: 0.2, master: 0.55 } },
    { nome: 'PSY Nota Unica Full-On', cat: 'psy', v: { outTrim: -4.382, coreMode: 0, coreStereo: 0, coreVol: 0.8, subVol: 0.2,
      faType: 2, faCut: 520, faReso: 0.12, faDrive: 0.3, faEnv: 0.12, faKey: 0.4, feD: 0.09,
      aeA: 0.001, aeD: 0.2, aeS: 1, aeR: 0.02, velSens: 0.2, glide: 0, distOn: 1, distType: 0, distAmt: 0.35, distMix: 0.6, clnMono: 150,
      scOn: 1, scSrc: 1, pumpRate: 8, scDepth: 0.9, scLen: 0.4, master: 0.7 } },
    { nome: 'PSY KBBB 145 Seco', cat: 'psy', v: { outTrim: 5.15, coreMode: 0, coreStereo: 0, coreVol: 0.8,
      faType: 2, faCut: 230, faReso: 0.14, faEnv: 0.42, faKey: 0.4, feD: 0.045,
      aeA: 0.0005, aeD: 0.14, aeS: 0, aeR: 0.02, velSens: 0.25, legato: 0, glide: 0, distOn: 1, distType: 0, distAmt: 0.2, distMix: 0.4, clnMono: 150, master: 1 } },
    { nome: 'DP Dark Prog Constante', cat: 'psy', v: { outTrim: -0.855, coreMode: 5, coreShape: 0.4, coreStereo: 0, coreVol: 0.8, subVol: 0.25,
      faType: 2, faCut: 240, faReso: 0.15, faDrive: 0.7, faEnv: 0, faKey: 0.3,
      aeA: 0.002, aeD: 0.2, aeS: 1, aeR: 0.04, velSens: 0.2, glide: 0, l2Wave: 0, l2Sync: 1, l2Dest: 1, l2Amt: 0.08,
      distOn: 1, distType: 0, distAmt: 0.3, distMix: 0.6, eqOn: 1, eqHigh: -8, clnMono: 150,
      scOn: 1, scSrc: 1, pumpRate: 8, scDepth: 0.95, scLen: 0.45, master: 0.7 } }
  ];
  // mesmas regras do buildFactoryList: presets de baixo sem coreOn ligam o núcleo e calam o Osc 1; LFO com destino liga sozinho
  function montarPreset(src) {
    const v = Object.assign({}, DEF);
    if (!('coreOn' in src.v)) { v.coreOn = 1; if (!('o1Vol' in src.v)) v.o1Vol = 0; }
    Object.assign(v, src.v);
    if (src.v.l1Dest > 0.5) v.l1On = 1;
    if (src.v.l2Dest > 0.5) v.l2On = 1;
    return v;
  }
  const PRESETS = PRESETS_SRC.map(p => ({ nome: p.nome, valores: montarPreset(p) }));

  // ---------- tabelas de onda (FFT de um ciclo -> PeriodicWave com limite de banda) ----------
  const TAB_N = 4096, TAB_H = 400;
  const cacheCoef = new Map();
  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = -TAU / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let k = 0; k < len / 2; k++) {
          const a = i + k, b = a + len / 2;
          const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
          const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
        }
      }
    }
  }
  function coeficientes(chave, fn) {
    let c = cacheCoef.get(chave);
    if (c) return c;
    const re = new Float64Array(TAB_N), im = new Float64Array(TAB_N);
    for (let i = 0; i < TAB_N; i++) re[i] = fn(i / TAB_N);
    fft(re, im);
    const a = new Float32Array(TAB_H + 1), b = new Float32Array(TAB_H + 1);
    for (let k = 1; k <= TAB_H; k++) { a[k] = 2 * re[k] / TAB_N; b[k] = -2 * im[k] / TAB_N; }
    c = { a, b };
    cacheCoef.set(chave, c);
    return c;
  }
  // gira a onda para começar na fase f (0..1): x(p + f)
  function girar(c, f) {
    const real = new Float32Array(TAB_H + 1), imag = new Float32Array(TAB_H + 1);
    for (let k = 1; k <= TAB_H; k++) {
      const th = TAU * k * f, co = Math.cos(th), si = Math.sin(th);
      real[k] = c.a[k] * co + c.b[k] * si;
      imag[k] = c.b[k] * co - c.a[k] * si;
    }
    return { real, imag };
  }
  const serra = p => 2 * p - 1;
  function formaBasica(w, pw) {
    switch (w) {
      case 0: return p => Math.sin(TAU * p);
      case 1: return p => 1 - 4 * Math.abs(p - 0.5);
      case 3: return p => (p < pw ? 1 : -1);
      case 4: return p => (p < 0.5 ? Math.sin(TAU * p) : 0) * 2 - 0.6366;
      default: return serra;
    }
  }
  // Núcleo SawBass: 0 clássica, 1 supersaw, 2 sync, 3 dobrada, 4 dupla, 5 motosserra
  function formaNucleo(modo, sh) {
    switch (modo) {
      case 2: { const r = 1 + 7 * clamp(sh, 0, 1); return p => serra(frac(p * r)); }
      case 3: return p => Math.sin(serra(p) * (1 + sh * 5) * Math.PI * 0.5);
      case 4: return p => 0.5 * (serra(p) + serra(frac(p + sh * 0.5))) * (1 + sh * 0.6);
      case 5: { const a = 0.355 + 0.645 * sh; return p => (serra(p) + a * (p < 0.5 ? -1 : 1)) / (1 + 0.5 * a); }
      default: return serra;
    }
  }
  function formaLfo(w) {
    switch (w) {
      case 1: return p => 1 - 4 * Math.abs(p - 0.5);
      case 2: return p => 2 * p - 1;
      case 3: return p => 1 - 2 * p;
      case 4: return p => (p < 0.5 ? 1 : -1);
      default: return p => Math.sin(TAU * p);
    }
  }
  function formaThump(w) {
    switch (w) {
      case 1: return p => 1 - 4 * Math.abs(p - 0.5);
      case 2: return p => Math.tanh(3 * Math.sin(TAU * p)) * 0.92;
      case 3: return p => (Math.sin(TAU * p) + 0.5 * Math.sin(2 * TAU * p) + 0.25 * Math.sin(3 * TAU * p)) * 0.6;
      default: return p => Math.sin(TAU * p);
    }
  }
  // sorteio sem memória: o mesmo passo dá sempre o mesmo valor (0..1)
  function hash01(a, b, c) {
    let h = Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b | 0) + 0x7F4A7C15, 0x85EBCA77) ^ Math.imul(c | 0, 0xC2B2AE3D);
    h ^= h >>> 16; h = Math.imul(h, 0x85EBCA6B); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  // curvas de saturação (entrada dividida por R para caber no -1..1 do WaveShaper)
  const R_SHAPER = 4, N_CURVA = 8192;
  const cacheCurva = new Map();
  function curva(chave, f) {
    let c = cacheCurva.get(chave);
    if (c) return c;
    c = new Float32Array(N_CURVA);
    for (let i = 0; i < N_CURVA; i++) c[i] = f((i / (N_CURVA - 1) * 2 - 1) * R_SHAPER);
    if (cacheCurva.size > 200) cacheCurva.clear();
    cacheCurva.set(chave, c);
    return c;
  }
  function curvaDist(tipo, amt) {
    const d = 1 + amt * 30, n = 1 / Math.tanh(d), fk = (1 + amt * 8) * Math.PI * 0.5;
    const g = 6.9, gn = 1 / Math.tanh(g);
    const f = [
      x => Math.tanh(x * d) * n * 0.8,
      x => clamp(x * d, -1, 1) * 0.8,
      x => Math.sin(x * fk) * 0.8,
      x => { const s = Math.pow(2, 12 - amt * 9); return Math.round(x * s) / s; },
      x => Math.tanh(g * Math.sin(x * 4 * fk) * 0.8 * 1.25) * gn * 0.8
    ][tipo] || (x => x);
    return curva('d' + tipo + ':' + amt.toFixed(3), f);
  }

  window.PLUGINS = window.PLUGINS || [];
  window.PLUGINS.push({
    id: 'sawbass',
    nome: 'SawBass',
    tipo: 'instrumento',
    versao: '0.13-web',
    descricao: 'Sintetizador de baixo com a serra do SawBass: motosserra, supersaw, filtro, distorção e pump no tempo.',
    criar(ctx, saida, api) {
      const sr = ctx.sampleRate;
      let P = Object.assign({}, DEF);
      let t0 = null, origemFrase = 0;
      let vozes = [], ultima = null;
      let bpmAtual = 0;
      const ondas = new Map();
      const bpm = () => { const b = api && api.bpm ? +api.bpm() : 120; return b > 20 ? b : 120; };

      function onda(chave, fn, fase) {
        const k = chave + '@' + (fase || 0).toFixed(4);
        let w = ondas.get(k);
        if (!w) {
          const g = girar(coeficientes(chave, fn), fase || 0);
          w = ctx.createPeriodicWave(g.real, g.imag, { disableNormalization: true });
          if (ondas.size > 400) ondas.clear();
          ondas.set(k, w);
        }
        return w;
      }
      let bufRuido = null;
      function ruido() {   // ruído sempre igual (semente fixa)
        if (bufRuido) return bufRuido;
        bufRuido = ctx.createBuffer(1, Math.round(sr * 2), sr);
        const d = bufRuido.getChannelData(0);
        let s = 0x12345678;
        for (let i = 0; i < d.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; d[i] = ((s >>> 0) / 4294967296) * 2 - 1; }
        return bufRuido;
      }
      function shaper(c, entradaGanho) {
        const g = ctx.createGain(); g.gain.value = (entradaGanho || 1) / R_SHAPER;
        const ws = ctx.createWaveShaper(); ws.curve = c; ws.oversample = '2x';
        g.connect(ws);
        return { ent: g, sai: ws };
      }
      function ganho(v) { const g = ctx.createGain(); g.gain.value = v; return g; }

      // ================= cadeia de efeitos (compartilhada) =================
      const C = {};
      C.mix = ganho(P.master);
      for (const n of [C.mix]) { n.channelCount = 2; n.channelCountMode = 'explicit'; n.channelInterpretation = 'speakers'; }
      // distorção
      C.distSeco = ganho(0); C.distMolhado = ganho(1); C.distSoma = ganho(1);
      C.distWs = ctx.createWaveShaper(); C.distWs.oversample = '4x'; C.distPre = ganho(1 / R_SHAPER);
      C.distPre.connect(C.distWs); C.distWs.connect(C.distMolhado);
      C.distSeco.connect(C.distSoma); C.distMolhado.connect(C.distSoma);
      C.csEq = [[1000, -12, 0.7], [4000, 7.8, 0.9], [3000, 7.8, 4], [5000, 7.8, 4], [2400, -4, 6], [4300, -4, 6], [7500, 7, 0.7]].map(([f, db, q]) => {
        const b = ctx.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = f; b.gain.value = db; b.Q.value = q; return b;
      });
      for (let i = 0; i < 6; i++) C.csEq[i].connect(C.csEq[i + 1]);
      C.csSeco = ganho(0); C.csMolhado = ganho(1); C.csSoma = ganho(1);
      C.csEq[6].connect(C.csMolhado); C.csSeco.connect(C.csSoma); C.csMolhado.connect(C.csSoma);
      // chorus
      C.choEnt = ganho(1); C.choSeco = ganho(1); C.choSoma = ganho(1); C.choMolhado = ganho(0.35);
      C.choSplit = ctx.createChannelSplitter(2); C.choMerge = ctx.createChannelMerger(2);
      C.choDl = [ctx.createDelay(0.05), ctx.createDelay(0.05)];
      C.choEnt.connect(C.choSeco); C.choSeco.connect(C.choSoma);
      C.choEnt.connect(C.choSplit);
      C.choSplit.connect(C.choDl[0], 0); C.choSplit.connect(C.choDl[1], 1);
      C.choDl[0].connect(C.choMerge, 0, 0); C.choDl[1].connect(C.choMerge, 0, 1);
      C.choMerge.connect(C.choMolhado); C.choMolhado.connect(C.choSoma);
      C.choLfo = []; C.choProf = [ganho(0), ganho(0)];
      C.choProf[0].connect(C.choDl[0].delayTime); C.choProf[1].connect(C.choDl[1].delayTime);
      // EQ
      C.eqLow = ctx.createBiquadFilter(); C.eqLow.type = 'lowshelf'; C.eqLow.frequency.value = 120;
      C.eqHigh = ctx.createBiquadFilter(); C.eqHigh.type = 'highshelf'; C.eqHigh.frequency.value = 6000;
      C.eqLow.connect(C.eqHigh);
      // delay
      C.dlyEnt = ganho(1); C.dlySoma = ganho(1); C.dlyMolhado = ganho(0.2);
      C.dlyEnt.connect(C.dlySoma);
      C.dlySplit = ctx.createChannelSplitter(2); C.dlyMerge = ctx.createChannelMerger(2);
      C.dlyMono = ganho(0.5);
      C.dly = [0, 1].map(() => {
        const d = ctx.createDelay(4.5), lp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter(), fb = ganho(0.3);
        lp.type = 'lowpass'; lp.Q.value = -3.01; hp.type = 'highpass'; hp.Q.value = -3.01;
        d.connect(lp); lp.connect(hp); hp.connect(fb);
        return { d, lp, hp, fb };
      });
      C.dly[0].hp.connect(C.dlyMerge, 0, 0); C.dly[1].hp.connect(C.dlyMerge, 0, 1);
      C.dlyMerge.connect(C.dlyMolhado); C.dlyMolhado.connect(C.dlySoma);
      C.dlyEnt.connect(C.dlySplit);
      // reverb (o próprio Freeverb do SawBass calculado como resposta ao impulso)
      C.revEnt = ganho(1); C.revSeco = ganho(1); C.revSoma = ganho(1); C.revMolhado = ganho(0);
      C.revMonoIn = ctx.createGain(); C.revMonoIn.channelCount = 1; C.revMonoIn.channelCountMode = 'explicit';
      C.revPre = ctx.createDelay(0.25); C.conv = ctx.createConvolver(); C.conv.normalize = false;
      C.revEnt.connect(C.revSeco); C.revSeco.connect(C.revSoma);
      C.revEnt.connect(C.revMonoIn); C.revMonoIn.connect(C.revPre); C.revPre.connect(C.conv); C.conv.connect(C.revMolhado); C.revMolhado.connect(C.revSoma);
      C.revChave = '';
      // compressor
      C.cmp = ctx.createDynamicsCompressor(); C.cmpMakeup = ganho(1); C.cmp.connect(C.cmpMakeup);
      // nível do preset e Clean
      C.trimPos = ganho(1); C.trimNeg = ganho(1);
      C.clnEnt = ganho(1); C.clnSplit = ctx.createChannelSplitter(2); C.clnMerge = ctx.createChannelMerger(2);
      C.clnM = ganho(1); C.clnS = ganho(1); C.clnHp = ctx.createBiquadFilter(); C.clnHp.type = 'highpass'; C.clnHp.Q.value = -3.01;
      C.clnLM = ganho(0.5); C.clnRM = ganho(0.5); C.clnLS = ganho(0.5); C.clnRS = ganho(-0.5); C.clnSneg = ganho(-1);
      C.clnEnt.connect(C.clnSplit);
      C.clnSplit.connect(C.clnLM, 0); C.clnSplit.connect(C.clnRM, 1); C.clnSplit.connect(C.clnLS, 0); C.clnSplit.connect(C.clnRS, 1);
      C.clnLM.connect(C.clnM); C.clnRM.connect(C.clnM); C.clnLS.connect(C.clnS); C.clnRS.connect(C.clnS);
      C.clnS.connect(C.clnHp); C.clnHp.connect(C.clnSneg);
      C.clnM.connect(C.clnMerge, 0, 0); C.clnM.connect(C.clnMerge, 0, 1);
      C.clnHp.connect(C.clnMerge, 0, 0); C.clnSneg.connect(C.clnMerge, 0, 1);
      C.clnTeto = shaper(curva('teto0', x => x));
      // pump
      C.pump = ganho(1);
      C.pump.connect(saida);
      const pumpEstado = { chave: '', ate: 0 };

      function irFreeverb(size, damp, width) {
        const len = Math.round(sr * Math.min(6, 1.2 + size * 4.5));
        const buf = ctx.createBuffer(2, len, sr);
        const s = sr / 44100, combT = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617], apT = [556, 441, 341, 225];
        const fb = 0.7 + 0.28 * size, d = damp * 0.4, out = [new Float32Array(len), new Float32Array(len)];
        for (let c = 0; c < 2; c++) {
          const combs = combT.map(t => ({ b: new Float32Array(Math.max(1, Math.round((t + c * 23) * s))), i: 0, st: 0 }));
          const aps = apT.map(t => ({ b: new Float32Array(Math.max(1, Math.round((t + c * 23) * s))), i: 0 }));
          for (let n = 0; n < len; n++) {
            const x = n === 0 ? 0.03 : 0;   // (l+r)*0.015 com a entrada já somada em mono (metade)
            let acc = 0;
            for (const cb of combs) {
              const y = cb.b[cb.i]; cb.st = y * (1 - d) + cb.st * d; cb.b[cb.i] = x + cb.st * fb;
              if (++cb.i >= cb.b.length) cb.i = 0; acc += y;
            }
            for (const a of aps) { const bo = a.b[a.i]; a.b[a.i] = acc + bo * 0.5; if (++a.i >= a.b.length) a.i = 0; acc = bo - acc; }
            out[c][n] = acc;
          }
        }
        const w1 = 0.5 * (1 + width), w2 = 0.5 * (1 - width);
        const L = buf.getChannelData(0), Rr = buf.getChannelData(1);
        for (let n = 0; n < len; n++) { L[n] = out[0][n] * w1 + out[1][n] * w2; Rr[n] = out[1][n] * w1 + out[0][n] * w2; }
        return buf;
      }

      function reiniciarChorus(quando) {
        for (const o of C.choLfo) { try { o.stop(quando); } catch (e) { /* já parado */ } }
        C.choLfo = [0, 0.25].map((f, i) => {
          const o = ctx.createOscillator();
          o.setPeriodicWave(onda('lfo0', formaLfo(0), f));
          o.frequency.value = P.choRate;
          o.connect(C.choProf[i]);
          o.start(quando);
          return o;
        });
      }
      reiniciarChorus(ctx.currentTime);

      function tempoDelay(b) {
        let tL, tR;
        if (P.dlySync > 0.5) { const spb = 60 / Math.max(b, 20); tL = spb * DLY_DIV[P.dlyL | 0]; tR = spb * DLY_DIV[P.dlyR | 0]; }
        else { tL = P.dlyMs / 1000; tR = tL * (1 + P.dlyOffs * 0.01); }
        C.dly[0].d.delayTime.value = clamp(tL, 0.003, 4.4);
        C.dly[1].d.delayTime.value = clamp(tR, 0.003, 4.4);
      }

      const nosCadeia = () => [C.mix, C.distSoma, C.csSoma, C.choSoma, C.eqHigh, C.dlySoma, C.revSoma, C.cmpMakeup, C.trimPos, C.clnMerge, C.clnTeto.sai, C.trimNeg];
      function aplicarCadeia() {
        const p = P;
        for (const n of nosCadeia()) n.disconnect();
        C.clnMerge.disconnect();
        let x = C.mix;
        C.mix.gain.value = p.master;
        if (p.distOn > 0.5) {
          const mix = clamp(p.distMix, 0, 1), tipo = p.distType | 0;
          C.distWs.curve = curvaDist(tipo, p.distAmt);
          C.distSeco.gain.value = 1 - mix; C.distMolhado.gain.value = mix;
          x.connect(C.distSeco); x.connect(C.distPre); x = C.distSoma;
          if (tipo === 4) {
            C.csSeco.gain.value = 1 - mix; C.csMolhado.gain.value = mix;
            x.connect(C.csSeco); x.connect(C.csEq[0]); x = C.csSoma;
          }
        }
        if (p.choOn > 0.5) {
          const base = 0.010, prof = p.choDepth * 0.006;
          C.choDl[0].delayTime.value = C.choDl[1].delayTime.value = base + prof * 0.5;
          C.choProf[0].gain.value = C.choProf[1].gain.value = prof * 0.5;
          for (const o of C.choLfo) o.frequency.value = p.choRate;
          C.choSeco.gain.value = 1 - 0.5 * p.choMix; C.choMolhado.gain.value = p.choMix;
          x.connect(C.choEnt); x = C.choSoma;
        }
        if (p.eqOn > 0.5) {
          C.eqLow.gain.value = p.eqLow; C.eqHigh.gain.value = p.eqHigh;
          x.connect(C.eqLow); x = C.eqHigh;
        }
        // delay: refaz a ligação L/R (normal ou pingue-pongue)
        C.dlySplit.disconnect(); C.dlyMono.disconnect();
        for (const k of C.dly) k.fb.disconnect();
        if (p.dlyOn > 0.5) {
          tempoDelay(bpmAtual || bpm());
          for (const k of C.dly) {
            k.lp.frequency.value = Math.min(p.dlyLp, sr * 0.45); k.hp.frequency.value = Math.max(p.dlyHp, 10); k.fb.gain.value = p.dlyFb;
          }
          if (p.dlyPing > 0.5) {
            C.dlySplit.connect(C.dlyMono, 0); C.dlySplit.connect(C.dlyMono, 1);
            C.dlyMono.connect(C.dly[0].d);
            C.dly[1].fb.connect(C.dly[0].d); C.dly[0].fb.connect(C.dly[1].d);
          } else {
            C.dlySplit.connect(C.dly[0].d, 0); C.dlySplit.connect(C.dly[1].d, 1);
            C.dly[0].fb.connect(C.dly[0].d); C.dly[1].fb.connect(C.dly[1].d);
          }
          C.dlyMolhado.gain.value = p.dlyMix;
          x.connect(C.dlyEnt); x = C.dlySoma;
        }
        if (p.revOn > 0.5) {
          const chave = [p.revSize, p.revDamp, p.revWidth].map(v => (+v).toFixed(3)).join('|');
          if (chave !== C.revChave) { C.revChave = chave; C.conv.buffer = irFreeverb(p.revSize, p.revDamp, p.revWidth); }
          C.revPre.delayTime.value = clamp(p.revPre / 1000, 0, 0.2);
          C.revSeco.gain.value = 1 - p.revMix * 0.5; C.revMolhado.gain.value = p.revMix * 3;
          x.connect(C.revEnt); x = C.revSoma;
        }
        if (p.cmpOn > 0.5) {
          C.cmp.threshold.value = p.cmpThresh; C.cmp.ratio.value = clamp(p.cmpRatio, 1, 20); C.cmp.knee.value = 0;
          C.cmp.attack.value = p.cmpAtt / 1000; C.cmp.release.value = p.cmpRel / 1000; C.cmpMakeup.gain.value = dbGanho(p.cmpMakeup);
          x.connect(C.cmp); x = C.cmpMakeup;
        }
        const limpo = p.clnOn > 0.5;
        C.trimPos.gain.value = (p.outTrim > 0 && limpo) ? dbGanho(p.outTrim) : 1;
        x.connect(C.trimPos); x = C.trimPos;
        if (limpo) {
          let y = x;
          if (p.clnMono >= 20) { C.clnHp.frequency.value = p.clnMono; x.connect(C.clnEnt); y = C.clnMerge; }
          const teto = dbGanho(p.clnCeil), joelho = teto * Math.min(1 - 0.4 * p.clnGlue, 0.9), faixa = teto - joelho;
          C.clnTeto.sai.curve = curva('teto' + teto.toFixed(4) + ':' + joelho.toFixed(4), v => {
            const a = Math.abs(v); return a <= joelho ? v : Math.sign(v) * (joelho + faixa * Math.tanh((a - joelho) / faixa));
          });
          y.connect(C.clnTeto.ent); x = C.clnTeto.sai;
        }
        C.trimNeg.gain.value = p.outTrim < 0 ? dbGanho(p.outTrim) : 1;
        x.connect(C.trimNeg); C.trimNeg.connect(C.pump);
        pumpEstado.chave = '';
      }
      aplicarCadeia();

      // ---------- Pump (Beat Pump do SawBass): ducking no tempo, preso à posição da música ----------
      function agendarPump(tIni, tFim, b, origem) {
        const g = C.pump.gain;
        if (!(P.scOn > 0.5) || P.scDepth <= 0) {
          if (pumpEstado.chave !== 'off') { g.cancelScheduledValues(tIni); g.setValueAtTime(1, tIni); pumpEstado.chave = 'off'; }
          return;
        }
        const beats = DLY_DIV[P.pumpRate | 0] || 1, passo = beats * 60 / b;
        const prof = clamp(P.scDepth, 0, 1), rec = 0.08 + 0.87 * P.scLen;
        const desloc = -P.scTime * Math.min(0.0625, beats * 0.25) * 60 / b;
        const gp = ph => ph < 0.006 ? 1 - prof * ph / 0.006 : 1 - prof * Math.pow(1 - Math.min((ph - 0.006) / rec, 1), 2);
        const chave = [origem, b, beats, prof, rec, desloc].join('|');
        const base = origem + desloc;   // início do passo 0
        let s, parcial = false;
        if (chave === pumpEstado.chave && pumpEstado.ate >= tIni - 1e-6) {
          s = pumpEstado.ate;
        } else {
          g.cancelScheduledValues(tIni);
          s = base + Math.floor((tIni - base) / passo) * passo;
          parcial = true;
        }
        let n = 0;
        try {
          while (s < tFim && n++ < 4000) {
            const dIni = s + 0.006 * passo, recFim = s + (0.006 + rec) * passo;
            if (parcial && s < tIni) {
              const ph = (tIni - s) / passo;
              if (tIni < dIni) { g.setValueAtTime(gp(ph), tIni); g.linearRampToValueAtTime(1 - prof, dIni); }
              else if (tIni >= recFim) g.setValueAtTime(1, tIni);
            } else {
              g.setValueAtTime(1, s); g.linearRampToValueAtTime(1 - prof, dIni);
            }
            const c0 = Math.max(dIni, parcial ? tIni : dIni);
            if (recFim > c0 + 1e-4) {
              const N = 24, cv = new Float32Array(N);
              for (let i = 0; i < N; i++) cv[i] = gp((c0 + (recFim - c0) * i / (N - 1) - s) / passo);
              g.setValueCurveAtTime(cv, c0, (recFim - c0) * 0.999);
            }
            parcial = false;
            s += passo;
          }
        } catch (e) { /* agenda sobreposta: segue sem pump nesse trecho */ }
        pumpEstado.chave = chave; pumpEstado.ate = s;
      }

      // ---------- envelope ADSR exponencial (mesmas curvas do Adsr do C++) ----------
      function adsr(param, t, tOff, a, d, s, r, legato, escala, base) {
        escala = escala === undefined ? 1 : escala; base = base || 0;
        a = Math.max(a, 0.0005); d = Math.max(d, 0.0005); r = Math.max(r, 0.0005);
        param.setValueAtTime(base, t);
        if (legato) param.linearRampToValueAtTime(base + s * escala, t + 0.003);
        else {
          param.setTargetAtTime(base + 1.3 * escala, t, a / 4.6);
          const tA = t + 0.3187 * a;
          if (tA < tOff) { param.setValueAtTime(base + escala, tA); param.setTargetAtTime(base + s * escala, tA, d / 4.6); }
        }
        param.setTargetAtTime(base, Math.max(tOff, t + 0.0031), r / 4.6);
      }

      function cortar(v, t) {   // mono: a nota anterior sai em 3 ms quando a nova entra
        if (!v || v.cortada) return;
        v.cortada = true;
        v.corte.gain.setValueAtTime(1, t);
        v.corte.gain.linearRampToValueAtTime(0, t + 0.003);
        v.fimSom = Math.min(v.fimSom, t + 0.003);
      }

      // ================= uma nota =================
      function tocar(nota, t, dur, vel) {
        const p = P;
        t = Math.max(+t || 0, ctx.currentTime);
        dur = Math.max(+dur || 0, 0.005);
        vel = clamp(vel === undefined ? 1 : +vel, 0, 1);
        const b = bpm();
        if (b !== bpmAtual) { bpmAtual = b; if (p.dlyOn > 0.5) tempoDelay(b); }
        vozes = vozes.filter(v => v.fimSom > ctx.currentTime);
        const poly = p.voiceMode > 0.5;
        const tOff = t + dur;
        const soando = vozes.some(v => v.fimSom > t);
        if (t0 === null && !soando) { origemFrase = t; if (p.choOn > 0.5) reiniciarChorus(t); }
        const origem = t0 !== null ? t0 : origemFrase;

        let legato = false, glideDe = null;
        if (!poly && ultima && t < ultima.fimSom) {
          const sobrepoe = t < ultima.tOff - 1e-4;
          if ((p.glideMode > 0.5 || sobrepoe) && p.glide > 0.0005) glideDe = ultima.nota;
          legato = p.legato > 0.5 && sobrepoe;
          cortar(ultima, t);
        }

        const relMax = Math.max(p.aeR, p.mixB > 0 ? p.abR : 0, p.thOn > 0.5 ? p.thR + p.thD : 0);
        const fimSom = tOff + 2.5 * relMax + 0.02;
        const tStop = fimSom + 0.05;
        const fontes = [];
        const iniciar = (o) => { o.start(t); o.stop(tStop); fontes.push(o); return o; };

        // saída da voz: vel -> punch -> volume (mod) -> pan (mod) -> corte -> mix
        const velG = (1 - p.velSens + p.velSens * vel) * (poly ? 0.6 : 1);
        const vozSai = ganho(velG), punch = ganho(1), vozVol = ganho(1), corte = ganho(1);
        vozSai.connect(punch); punch.connect(vozVol);
        let panner = null;
        const usaPan = [p.l1On > 0.5 && p.l1Dest === 8, p.l2On > 0.5 && p.l2Dest === 8, p.meDest === 8].some(Boolean);
        if (usaPan) { panner = ctx.createStereoPanner(); vozVol.connect(panner); panner.connect(corte); } else vozVol.connect(corte);
        corte.connect(C.mix);

        // barramentos de altura (cents): geral, por oscilador e do núcleo
        const busAltura = ganho(1);
        const busOsc = [ganho(1), ganho(1), ganho(1), ganho(1)], busNucleo = ganho(1);
        if (glideDe !== null && glideDe !== nota) {
          const delta = Math.abs(nota - glideDe);
          let tt = p.portType > 0.5 ? p.glide * delta / 12 : p.glide;
          tt = Math.max(tt, 0.0005);
          const cs = iniciar(ctx.createConstantSource());
          cs.offset.setValueAtTime((glideDe - nota) * 100, t);
          if (p.portCurve > 0.5) cs.offset.linearRampToValueAtTime(0, t + tt); else cs.offset.setTargetAtTime(0, t, tt);
          cs.connect(busAltura.gain);
        }
        function osc(w, hz, cents, grupo) {
          const o = ctx.createOscillator();
          o.setPeriodicWave(w); o.frequency.value = hz; o.detune.value = cents;
          busAltura.connect(o.detune); if (grupo) grupo.connect(o.detune);
          return iniciar(o);
        }
        // unison com desafinação e abertura estéreo (igual ao Unison do C++)
        function unisono(n, det, est, maxC, vol, criaFonte, destino) {
          n = clamp(Math.round(n), 1, 8);
          const norm = 1 / Math.sqrt(n);
          if (n === 1) { const g = ganho(norm * vol); criaFonte(0, 0, 0).connect(g); g.connect(destino); return; }
          const g = ganho(norm * vol * Math.SQRT2); g.connect(destino);
          for (let v = 0; v < n; v++) {
            const pos = 2 * v / (n - 1) - 1;
            const pn = ctx.createStereoPanner(); pn.pan.value = clamp(pos * est, -1, 1);
            criaFonte(v, pos, pos * det * maxC).connect(pn); pn.connect(g);
          }
        }

        const ent1 = ganho(1), ent2 = ganho(1), pos1 = ganho(1), pos2 = ganho(1);
        // ===== Part 1 e Part 2: osciladores 1-4 =====
        for (let o = 0; o < 4; o++) {
          const k = 'o' + (o + 1), vol = p[k + 'Vol'];
          const parte = o < 2 ? p.mixA : p.mixB;
          if (!(vol > 0) || !(parte > 0)) continue;
          const wv = p[k + 'Wave'] | 0, off = p[k + 'Oct'] * 12 + p[k + 'Note'] + p[k + 'Fine'] / 100;
          const hz = notaHz(nota + off), dest = o < 2 ? ent1 : ent2;
          if (wv === 5) {
            const s = ctx.createBufferSource(); s.buffer = ruido(); s.loop = true;
            iniciar(s);
            const g = ganho(vol); s.connect(g); g.connect(dest);
            continue;
          }
          const pw = clamp(p[k + 'Pw'], 0.05, 0.95);
          const chave = 'b' + wv + (wv === 3 ? ':' + pw.toFixed(3) : '');
          const w = onda(chave, formaBasica(wv, pw), 0);   // Retrig: toda nota nasce na fase 0
          unisono(p[k + 'Voices'], p[k + 'Detune'], p[k + 'Stereo'], 60, vol, (v, pos, cents) => osc(w, hz, cents, busOsc[o]), dest);
        }

        // ===== Part 3: núcleo SawBass + sub =====
        const fontesMod = [];
        if (p.l1On > 0.5 && p.l1Dest > 0 && p.l1Amt !== 0) fontesMod.push({ q: 'l1', dest: p.l1Dest | 0, amt: p.l1Amt });
        if (p.l2On > 0.5 && p.l2Dest > 0 && p.l2Amt !== 0) fontesMod.push({ q: 'l2', dest: p.l2Dest | 0, amt: p.l2Amt });
        if (p.meDest > 0 && p.meAmt !== 0) fontesMod.push({ q: 'me', dest: p.meDest | 0, amt: p.meAmt });
        const modForma = fontesMod.find(m => m.dest === 5);
        const coreOscs = [];
        let ampDir = null;
        const coreSaiDireto = () => { if (!ampDir) { ampDir = ganho(0); ampDir.connect(vozSai); } return ampDir; };
        let coreSai = null, ganhosForma = null;
        if (p.coreOn > 0.5) {
          const nucleo = ganho(1);
          const hzC = notaHz(nota + p.coreOct * 12);
          if (p.coreVol > 0) {
            const modo = p.coreMode | 0;
            const fazerNucleo = (forma, destino) => {
              const sh = Math.round(clamp(forma, 0, 1) * 100) / 100;
              const chave = 'c' + (modo === 1 ? 0 : modo) + ':' + (modo === 0 || modo === 1 ? 0 : sh);
              const fn = formaNucleo(modo, sh);
              unisono(p.coreVoices, p.coreDetune, p.coreStereo, 50, p.coreVol, (v, pos, cents) => {
                // fases espalhadas e fixas (0,618 x voz): o ataque é idêntico em toda nota
                const o = osc(onda(chave, fn, frac(0.618034 * v)), hzC, cents, busNucleo);
                coreOscs.push({ o, pos });
                return o;
              }, destino);
            };
            if (modForma) {
              const a = Math.abs(modForma.amt), bip = modForma.q !== 'me';
              const lo = bip ? p.coreShape - a : p.coreShape, hi = bip ? p.coreShape + a : p.coreShape + modForma.amt;
              const gLo = ganho(0), gHi = ganho(0);
              gLo.connect(nucleo); gHi.connect(nucleo);
              fazerNucleo(bip && modForma.amt < 0 ? hi : lo, gLo);
              fazerNucleo(bip && modForma.amt < 0 ? lo : hi, gHi);
              ganhosForma = { gLo, gHi, bip };
            } else fazerNucleo(p.coreShape, nucleo);
          }
          coreSai = nucleo;
          // BITE: o filtro fecha até ~2x a fundamental em 40 ms, segura até 120 ms e reabre até 160 ms
          if (p.coreBite > 0 && p.coreVol > 0) {
            const bq = ctx.createBiquadFilter(); bq.type = 'lowpass'; bq.Q.value = -6.02;
            const aberto = Math.min(20000, sr * 0.45), fechado = Math.max(hzC * 2, 40);
            bq.frequency.value = aberto;
            const D = -p.coreBite * 1200 * Math.log2(aberto / fechado);
            const N = 16, sobe = new Float32Array(N), desce = new Float32Array(N);
            for (let i = 0; i < N; i++) { const c = i / (N - 1), sm = c * c * (3 - 2 * c); sobe[i] = D * sm; desce[i] = D * (1 - sm); }
            bq.detune.setValueAtTime(0, t);
            bq.detune.setValueCurveAtTime(sobe, t, 0.04);
            bq.detune.setValueAtTime(D, t + 0.12);
            bq.detune.setValueCurveAtTime(desce, t + 0.12, 0.04);
            nucleo.connect(bq); coreSai = bq;
          }
          if (p.subVol > 0) {
            const hzS = notaHz(nota) / (p.subOct > 0.5 ? 4 : 2);
            const ws = p.subWave < 0.5 ? onda('b0', formaBasica(0), 0) : onda('b3:0.500', formaBasica(3, 0.5), 0);
            const so = osc(ws, hzS, 0, null);
            const g = ganho(p.subVol); so.connect(g);
            const destSub = p.subPost > 0.5
              ? (p.p3Route === 0 ? pos1 : p.p3Route === 1 ? pos2 : null)
              : null;
            if (p.subPost > 0.5 && destSub) g.connect(destSub);
            else if (p.subPost > 0.5) g.connect(coreSaiDireto());
            else { const s2 = ganho(1); coreSai.connect(s2); g.connect(s2); coreSai = s2; }
          }
          if (p.p3Route === 0) coreSai.connect(ent1);
          else if (p.p3Route === 1) coreSai.connect(ent2);
          else coreSai.connect(coreSaiDireto());
        }
        // ===== Filtros: A na Part 1, B na Part 2 =====
        const TIPOS = [null, 'lowpass', 'lowpass', 'bandpass', 'bandpass', 'highpass', 'highpass', 'notch'];
        function filtro(ent, sai, tipo, corteHz, reso, drive, key) {
          tipo |= 0;
          if (!tipo) { ent.connect(sai); return []; }
          reso = clamp(reso, 0, 1);
          const dg = 1 + drive * 7;
          let x = ent;
          if (tipo === 2) {   // ladder: tanh na entrada, compensação de graves com ressonância
            const g1 = (1 + reso * 1.2), nrm = Math.max(1, dg * 0.7);
            const sh = shaper(curva('lad' + (dg * g1).toFixed(3) + ':' + nrm.toFixed(3), v => Math.tanh(v * dg * g1) / nrm));
            x.connect(sh.ent); x = sh.sai;
          } else if (drive > 0) {
            const sh = shaper(curva('svf' + dg.toFixed(3), v => Math.tanh(v * dg) / Math.sqrt(dg) * 1.4));
            x.connect(sh.ent); x = sh.sai;
          }
          const fc = clamp(corteHz * Math.pow(2, key * (nota - 60) / 12), 20, sr * 0.45);
          const ks = (tipo === 2 || tipo === 4 || tipo === 6) ? [2 - 0.6 * reso, 2 - 1.96 * reso] : [2 - 1.96 * reso];
          const biqs = ks.map(k => {
            const bq = ctx.createBiquadFilter(); bq.type = TIPOS[tipo]; bq.frequency.value = fc;
            bq.Q.value = (bq.type === 'lowpass' || bq.type === 'highpass') ? 20 * Math.log10(1 / k) : 1 / k;
            x.connect(bq); x = bq; return bq;
          });
          x.connect(sai);
          return biqs;
        }
        const biqA = filtro(ent1, pos1, p.faType, p.faCut, p.faReso, p.faDrive, p.faKey);
        const biqB = filtro(ent2, pos2, p.fbType, p.fbCut, p.fbReso, p.fbDrive, p.fbKey);

        // ===== envelopes =====
        const ampA = ganho(0), ampB = ganho(0);
        adsr(ampA.gain, t, tOff, p.aeA, p.aeD, p.aeS, p.aeR, legato);
        pos1.connect(ampA); const mA = ganho(p.mixA); ampA.connect(mA); mA.connect(vozSai);
        if (p.mixB > 0) {
          adsr(ampB.gain, t, tOff, p.abA, p.abD, p.abS, p.abR, legato);
          pos2.connect(ampB); const mB = ganho(p.mixB); ampB.connect(mB); mB.connect(vozSai);
        }
        if (ampDir) adsr(ampDir.gain, t, tOff, p.aeA, p.aeD, p.aeS, p.aeR, legato);
        const ligar = (fonte, escala, params) => {
          if (!params.length || !escala) return;
          const g = ganho(escala); fonte.connect(g); for (const pr of params) g.connect(pr);
        };
        if ((p.faEnv !== 0 && biqA.length) || (p.fbEnv !== 0 && biqB.length)) {
          const fe = iniciar(ctx.createConstantSource()); fe.offset.value = 0;
          adsr(fe.offset, t, tOff, p.feA, p.feD, p.feS, p.feR, legato);
          ligar(fe, p.faEnv * 9600, biqA.map(q => q.detune));
          ligar(fe, p.fbEnv * 9600, biqB.map(q => q.detune));
        }

        // ===== moduladores: LFO 1, LFO 2 e envelope de modulação =====
        function criarLfo(n) {
          const w = p[n + 'Wave'] | 0, sync = p[n + 'Sync'] | 0, retrig = p[n + 'Retrig'] > 0.5;
          const hz = sync <= 0 ? p[n + 'Rate'] : (b / 60) / LFO_DIV[sync];
          const fase0 = p[n + 'Phase'] / 360;
          if (w === 5) {   // S&H: valor sorteado por passo, igual em todo play
            const cs = iniciar(ctx.createConstantSource());
            const per = 1 / hz;
            let k = retrig ? 0 : Math.floor((t - origem) * hz);
            let tk = retrig ? t : origem + k * per;
            cs.offset.setValueAtTime(hash01(k, n === 'l1' ? 1 : 2, retrig ? 7 : 0) * 2 - 1, t);
            for (let i = 0; i < 2000; i++) {
              tk += per; k++;
              if (tk >= tStop) break;
              cs.offset.setValueAtTime(hash01(k, n === 'l1' ? 1 : 2, retrig ? 7 : 0) * 2 - 1, tk);
            }
            return cs;
          }
          const f = frac(fase0 + (retrig ? 0 : (t - origem) * hz));
          const o = ctx.createOscillator();
          o.setPeriodicWave(onda('lfo' + w, formaLfo(w), f)); o.frequency.value = hz;
          return iniciar(o);
        }
        let menv = null;
        for (const m of fontesMod) {
          let src;
          if (m.q === 'me') {
            if (!menv) { menv = iniciar(ctx.createConstantSource()); menv.offset.value = 0; adsr(menv.offset, t, tOff, p.meA, p.meD, p.meS, p.meR, legato); }
            src = menv;
          } else src = criarLfo(m.q);
          const a = m.amt;
          switch (m.dest) {
            case 1: ligar(src, a * 7200, biqA.map(q => q.detune)); break;
            case 2: ligar(src, a * 7200, biqB.map(q => q.detune)); break;
            case 3: ligar(src, a * 7200, biqA.concat(biqB).map(q => q.detune)); break;
            case 4: ligar(src, a * 2400, [busAltura.gain]); break;
            case 5:
              if (m === modForma && ganhosForma) {
                const { gLo, gHi, bip } = ganhosForma;
                if (bip) { gLo.gain.value = 0.5; gHi.gain.value = 0.5; ligar(src, -0.5, [gLo.gain]); ligar(src, 0.5, [gHi.gain]); }
                else { gLo.gain.value = 1; gHi.gain.value = 0; ligar(src, -1, [gLo.gain]); ligar(src, 1, [gHi.gain]); }
              }
              break;
            case 7: ligar(src, a, [vozVol.gain]); break;
            case 8: if (panner) ligar(src, a, [panner.pan]); break;
            case 9: for (const c of coreOscs) ligar(src, a * c.pos * 50, [c.o.detune]); break;
            case 10: ligar(src, a * 2400, [busOsc[1].gain]); break;
            case 11: ligar(src, a * 2400, [busNucleo.gain]); break;
            default: break;   // 6 (ressonância) não tem equivalente leve no Web Audio
          }
        }
        // altura: os barramentos levam um sinal de cents até o detune dos osciladores.
        // As modulações entram no "gain" de um ConstantSource de 1 (cents = valor da modulação).
        for (const bus of [busAltura, busNucleo].concat(busOsc)) {
          const um = iniciar(ctx.createConstantSource()); um.offset.value = 1;
          bus.gain.value = 0; um.connect(bus);
        }

        // ===== THUMP: seno com queda de pitch + click =====
        if (p.thOn > 0.5 && p.thMix > 0) {
          const tune = p.thTune | 0;
          const baseHz = tune === 2 ? p.thFreq : notaHz(nota - (tune === 1 ? 12 : 0));
          const corpo = ctx.createOscillator();
          corpo.setPeriodicWave(onda('th' + (p.thWave | 0), formaThump(p.thWave | 0), 0));
          corpo.frequency.value = baseHz;
          corpo.detune.setValueAtTime(p.thPitch * 100, t);
          corpo.detune.setTargetAtTime(p.thEnd * 100, t, p.thSweep * (1 + 2 * p.thCurve));
          iniciar(corpo);
          const envT = ganho(0);
          adsr(envT.gain, t, tOff, p.thA, p.thD, p.thS, p.thR, false);
          corpo.connect(envT);
          const soma = ganho(1); envT.connect(soma);
          if (p.thClick > 0) {
            const tipo = p.thClkType | 0;
            let cl;
            if (tipo === 1 || tipo === 2) {
              cl = ctx.createOscillator(); cl.setPeriodicWave(onda('b0', formaBasica(0), 0));
              if (tipo === 1) cl.frequency.value = 3200;
              else { cl.frequency.setValueAtTime(9000, t); cl.frequency.setTargetAtTime(200, t, 0.003); }
            } else { cl = ctx.createBufferSource(); cl.buffer = ruido(); }
            iniciar(cl);
            const tc = [0.003, 0.0015, 0.006, 0.006][tipo];
            const eC = ganho(0); eC.gain.setValueAtTime(1, t); eC.gain.setTargetAtTime(0, t, tipo === 3 ? 0.024 : tc);
            const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(p.thClkTone, sr * 0.45); lp.Q.value = -3.01;
            const gC = ganho(p.thClick * (tipo === 3 ? 1.6 : 1));
            cl.connect(eC); eC.connect(lp); lp.connect(gC); gC.connect(soma);
          }
          const dg = 1 + p.thDrive * 6, dn = 1 / Math.tanh(dg), dt = p.thDrvType | 0;
          const sh = shaper(curva('thd' + dt + ':' + dg.toFixed(3), [v => Math.tanh(v * dg) * dn, v => clamp(v * dg, -1, 1) * 0.9, v => Math.sin(v * dg * Math.PI * 0.5)][dt] || (v => v)));
          soma.connect(sh.ent);
          const gT = ganho(p.thMix * (1 - p.velSens + p.velSens * vel));
          sh.sai.connect(gT);
          gT.connect(p.thRoute > 0.5 ? ent1 : corte);
          if (p.thPunch > 0) { punch.gain.setValueAtTime(1 + 2 * p.thPunch, t); punch.gain.setTargetAtTime(1, t, p.thSweep); }
        }

        const voz = { nota, tOff, fimSom, corte, fontes, cortada: false };
        vozes.push(voz);
        ultima = voz;
        agendarPump(t, fimSom + (p.dlyOn > 0.5 || p.revOn > 0.5 ? 3 : 0), b, origem);
      }

      // ================= interface =================
      const ONDAS = ['Seno', 'Triângulo', 'Serra', 'Pulso', 'Meio seno', 'Ruído'];
      const SYNC = ['Livre', '1/1', '1/2', '1/4', '1/8', '1/16', '1/32', '1/4T', '1/8T', '1/16T', '1/4D', '1/8D', '1/16D'];
      const DDIV = ['1/32', '1/16T', '1/16', '1/8T', '1/16D', '1/8', '1/4T', '1/8D', '1/4', '1/4D', '1/2', '1/1'];
      const DEST = ['Nenhum', 'Corte A', 'Corte B', 'Corte A+B', 'Altura', 'Forma do núcleo', 'Ressonância', 'Volume', 'Pan', 'Desafinação do núcleo', 'Altura do osc 2', 'Altura do núcleo'];
      const FILT = ['Desligado', 'Passa-baixa 12', 'Passa-baixa 24', 'Passa-banda 12', 'Passa-banda 24', 'Passa-alta 12', 'Passa-alta 24', 'Rejeita-faixa'];
      const LIGA = ['Desligado', 'Ligado'];
      const tempo = (id, r) => ({ id, r, min: 0.0005, max: 3, log: true });
      const SECOES = [
        ['Núcleo SawBass', [{ id: 'coreOn', r: 'Núcleo', op: LIGA }, { id: 'coreMode', r: 'Modo', op: ['Serra clássica', 'Supersaw', 'Serra sync', 'Serra dobrada', 'Serra dupla', 'Motosserra'] },
          { id: 'coreVoices', r: 'Vozes', min: 1, max: 7, passo: 1 }, { id: 'coreDetune', r: 'Desafinação', min: 0, max: 1 }, { id: 'coreShape', r: 'Forma', min: 0, max: 1 },
          { id: 'coreBite', r: 'Mordida', min: 0, max: 1 }, { id: 'coreOct', r: 'Oitava', min: -3, max: 3, passo: 1 }, { id: 'coreStereo', r: 'Abertura', min: 0, max: 1 },
          { id: 'coreVol', r: 'Volume', min: 0, max: 1 }, { id: 'subVol', r: 'Sub', min: 0, max: 1 }, { id: 'subOct', r: 'Oitava do sub', op: ['-1', '-2'] }]],
        ['Oscilador 1', [{ id: 'o1Wave', r: 'Onda', op: ONDAS }, { id: 'o1Vol', r: 'Volume', min: 0, max: 1 }, { id: 'o1Oct', r: 'Oitava', min: -3, max: 3, passo: 1 },
          { id: 'o1Voices', r: 'Vozes', min: 1, max: 8, passo: 1 }, { id: 'o1Detune', r: 'Desafinação', min: 0, max: 1 }, { id: 'o1Pw', r: 'Largura do pulso', min: 0.05, max: 0.95 }]],
        ['Oscilador 2', [{ id: 'o2Wave', r: 'Onda', op: ONDAS }, { id: 'o2Vol', r: 'Volume', min: 0, max: 1 }, { id: 'o2Oct', r: 'Oitava', min: -3, max: 3, passo: 1 },
          { id: 'o2Fine', r: 'Ajuste fino', min: -100, max: 100, passo: 1 }]],
        ['Filtro', [{ id: 'faType', r: 'Tipo', op: FILT }, { id: 'faCut', r: 'Corte (Hz)', min: 20, max: 18000, log: true }, { id: 'faReso', r: 'Ressonância', min: 0, max: 1 },
          { id: 'faDrive', r: 'Saturação', min: 0, max: 1 }, { id: 'faEnv', r: 'Envelope', min: -1, max: 1 }, { id: 'faKey', r: 'Segue a nota', min: 0, max: 1 }]],
        ['Envelope do filtro', [tempo('feA', 'Ataque'), tempo('feD', 'Queda'), { id: 'feS', r: 'Sustentação', min: 0, max: 1 }, tempo('feR', 'Soltura')]],
        ['Envelope do volume', [tempo('aeA', 'Ataque'), tempo('aeD', 'Queda'), { id: 'aeS', r: 'Sustentação', min: 0, max: 1 }, tempo('aeR', 'Soltura'),
          { id: 'velSens', r: 'Força da tecla', min: 0, max: 1 }]],
        ['LFO 1', [{ id: 'l1On', r: 'LFO', op: LIGA }, { id: 'l1Wave', r: 'Onda', op: ['Seno', 'Triângulo', 'Rampa sobe', 'Rampa desce', 'Quadrada', 'Aleatório'] },
          { id: 'l1Sync', r: 'No tempo', op: SYNC }, { id: 'l1Rate', r: 'Velocidade (Hz)', min: 0.05, max: 30, log: true }, { id: 'l1Dest', r: 'Destino', op: DEST },
          { id: 'l1Amt', r: 'Quantidade', min: -1, max: 1 }]],
        ['Tocar', [{ id: 'voiceMode', r: 'Vozes', op: ['Mono', 'Poli'] }, { id: 'glide', r: 'Deslize (s)', min: 0, max: 0.5 }, { id: 'glideMode', r: 'Deslizar', op: ['Só ligado', 'Sempre'] },
          { id: 'legato', r: 'Ligado sem reatacar', op: LIGA }, { id: 'master', r: 'Volume geral', min: 0, max: 1 }]],
        ['Distorção', [{ id: 'distOn', r: 'Distorção', op: LIGA }, { id: 'distType', r: 'Tipo', op: ['Suave', 'Dura', 'Dobra', 'Esmaga bits', 'Motosserra'] },
          { id: 'distAmt', r: 'Quantidade', min: 0, max: 1 }, { id: 'distMix', r: 'Mistura', min: 0, max: 1 }]],
        ['Efeitos', [{ id: 'choOn', r: 'Chorus', op: LIGA }, { id: 'choMix', r: 'Mistura do chorus', min: 0, max: 1 },
          { id: 'eqOn', r: 'Equalizador', op: LIGA }, { id: 'eqLow', r: 'Graves (dB)', min: -12, max: 12 }, { id: 'eqHigh', r: 'Agudos (dB)', min: -12, max: 12 },
          { id: 'dlyOn', r: 'Eco', op: LIGA }, { id: 'dlyFb', r: 'Repetições', min: 0, max: 0.95 }, { id: 'dlyMix', r: 'Mistura do eco', min: 0, max: 1 },
          { id: 'revOn', r: 'Reverb', op: LIGA }, { id: 'revSize', r: 'Tamanho da sala', min: 0, max: 1 }, { id: 'revMix', r: 'Mistura do reverb', min: 0, max: 1 }]],
        ['Pump no tempo', [{ id: 'scOn', r: 'Pump', op: LIGA }, { id: 'pumpRate', r: 'A cada', op: DDIV }, { id: 'scDepth', r: 'Quanto abaixa', min: 0, max: 1 },
          { id: 'scLen', r: 'Tempo de volta', min: 0, max: 1 }]],
        ['Limpeza', [{ id: 'clnOn', r: 'Clean', op: LIGA }, { id: 'clnMono', r: 'Grave mono até (Hz)', min: 0, max: 300 }, { id: 'clnCeil', r: 'Teto (dB)', min: -12, max: 0 }]]
      ];
      const CADEIA = /^(master|dist|cho|eq|dly|rev|cmp|cln|outTrim)/;
      let elPainel = null, presetAtual = -1;

      function fmt(v) { const a = Math.abs(v); return a >= 100 ? Math.round(v) + '' : a >= 10 ? v.toFixed(1) : v.toFixed(2); }
      function painel(el) {
        elPainel = el;
        const css = `<style>
.sawbass-raiz{font:12px system-ui,sans-serif;color:#e8e8f0;height:100%;display:flex;flex-direction:column;gap:6px;box-sizing:border-box}
.sawbass-topo{display:flex;gap:6px;align-items:center}
.sawbass-topo b{color:#ff8a3d;font-size:14px;margin-right:4px}
.sawbass-topo select{flex:1}
.sawbass-raiz select,.sawbass-raiz button{background:#2a2d40;color:#e8e8f0;border:1px solid #444a66;border-radius:4px;padding:2px 4px;font:inherit}
.sawbass-raiz button{cursor:pointer;padding:3px 10px}
.sawbass-corpo{flex:1;overflow-y:auto;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding-right:4px}
.sawbass-sec{background:#23263a;border:1px solid #33374f;border-radius:6px;padding:5px 6px}
.sawbass-sec h4{margin:0 0 4px;font-size:11px;color:#ffb37a;font-weight:600}
.sawbass-ctl{display:grid;grid-template-columns:1fr auto;align-items:center;gap:0 4px;margin-bottom:3px}
.sawbass-ctl label{font-size:10.5px;color:#b9bdd6}
.sawbass-ctl span{font-size:10px;color:#8f94b3;text-align:right}
.sawbass-ctl input[type=range]{grid-column:1/3;width:100%;margin:0;accent-color:#ff8a3d;height:14px}
.sawbass-ctl select{grid-column:1/3;width:100%}
</style>`;
        let h = css + '<div class="sawbass-raiz"><div class="sawbass-topo"><b>SawBass</b><select data-sb="preset"><option value="-1">Som de fábrica...</option>';
        PRESETS.forEach((pr, i) => { h += `<option value="${i}"${i === presetAtual ? ' selected' : ''}>${pr.nome}</option>`; });
        h += '</select><button data-sb="testar">Testar nota</button></div><div class="sawbass-corpo">';
        for (const [titulo, ctls] of SECOES) {
          h += `<div class="sawbass-sec"><h4>${titulo}</h4>`;
          for (const c of ctls) {
            const v = P[c.id];
            if (c.op) {
              h += `<div class="sawbass-ctl"><label>${c.r}</label><span></span><select data-id="${c.id}">` +
                c.op.map((o, i) => `<option value="${i}"${(v | 0) === i ? ' selected' : ''}>${o}</option>`).join('') + '</select></div>';
            } else {
              const pos = c.log ? Math.log(v / c.min) / Math.log(c.max / c.min) : (v - c.min) / (c.max - c.min);
              h += `<div class="sawbass-ctl"><label>${c.r}</label><span>${fmt(v)}</span><input type="range" min="0" max="1000" value="${Math.round(clamp(pos, 0, 1) * 1000)}" data-id="${c.id}"></div>`;
            }
          }
          h += '</div>';
        }
        el.innerHTML = h + '</div></div>';
        const todos = {};
        SECOES.forEach(s => s[1].forEach(c => { todos[c.id] = c; }));
        el.querySelectorAll('[data-id]').forEach(inp => {
          const c = todos[inp.dataset.id];
          const ev = c.op ? 'change' : 'input';
          inp.addEventListener(ev, () => {
            let v;
            if (c.op) v = +inp.value;
            else {
              const u = inp.value / 1000;
              v = c.log ? c.min * Math.pow(c.max / c.min, u) : c.min + u * (c.max - c.min);
              if (c.passo) v = Math.round(v / c.passo) * c.passo;
              inp.previousElementSibling.textContent = fmt(v);
            }
            P[c.id] = v;
            if (CADEIA.test(c.id)) aplicarCadeia();
          });
        });
        el.querySelector('[data-sb="preset"]').addEventListener('change', e => { const i = +e.target.value; if (i >= 0) usarPreset(i); });
        el.querySelector('[data-sb="testar"]').addEventListener('click', () => {
          if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
          const t = ctx.currentTime + 0.05, sp = 60 / bpm() / 2;
          [36, 36, 48, 36].forEach((n, i) => tocar(n, t + i * sp, sp * 0.9, 0.9));
        });
      }

      function usarPreset(i) {
        const pr = PRESETS[i];
        if (!pr) return;
        presetAtual = i;
        P = Object.assign({}, DEF, pr.valores);
        aplicarCadeia();
        if (elPainel && elPainel.isConnected) painel(elPainel);
      }

      return {
        presets: PRESETS,
        usarPreset,
        tocar,
        painel,
        inicio(tIni) { t0 = +tIni; pumpEstado.chave = ''; if (P.choOn > 0.5) reiniciarChorus(t0); },
        estado() { return Object.assign({ _preset: presetAtual }, P); },
        carregar(obj) {
          if (!obj || typeof obj !== 'object') return;
          presetAtual = typeof obj._preset === 'number' ? obj._preset : -1;
          P = Object.assign({}, DEF);
          for (const k in DEF) if (typeof obj[k] === 'number' && isFinite(obj[k])) P[k] = obj[k];
          aplicarCadeia();
          if (elPainel && elPainel.isConnected) painel(elPainel);
        },
        destruir() {
          for (const v of vozes) for (const f of v.fontes) { try { f.stop(); } catch (e) { /* já parou */ } }
          vozes = [];
          for (const o of C.choLfo) { try { o.stop(); } catch (e) { /* já parou */ } }
          for (const k in C) { const n = C[k]; if (n && n.disconnect) { try { n.disconnect(); } catch (e) { /* ok */ } } }
          if (elPainel) elPainel.innerHTML = '';
        }
      };
    }
  });
})();
