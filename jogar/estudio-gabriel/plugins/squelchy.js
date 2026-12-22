/* Squelchy Feels (VST3 JUCE/C++, C:\Projetos\Ableton\SquelchyFeels, versão de 19/12) portado para Web Audio.
   Veio: osciladores serra/pulso + FM + sub + ruído, vogais, filtro ressonante 12/24 dB com envelope "snap", LFO/S&H preso ao compasso,
   drive, grit, largura, zap delay ping-pong, OTT simplificado e os 12 presets de fábrica.
   Ficou de fora: oversampling 2x e o SVF não linear (aqui é BiquadFilter com saturação antes), a compressão para cima do OTT
   e o gerador/mutação de sons. Fase constante: LFO, S&H e ruído dependem só da posição na música (inicio + bpm) e da semente. */
(function () {
  'use strict';

  // ------------------------------------------------------------------ parâmetros (tabela do Params.h)
  const RATES = ['1/1', '1/2', '1/2T', '1/4.', '1/4', '1/4T', '1/8.', '1/8', '1/8T', '1/16', '1/16T', '1/32'];
  const LFO_BEATS = [4, 2, 4 / 3, 1.5, 1, 2 / 3, 0.75, 0.5, 1 / 3, 0.25, 1 / 6, 0.125];

  // [id, nome, seção, min, max, padrão, centro (skew), tipo, opções, unidade]
  const DEFS = [
    ['squelch', 'SQUELCH', 'Macro', 0, 1, 0.5, 0, 'real', null, '%'],

    ['wave', 'Serra > quadrada', 'Oscilador', 0, 1, 0, 0, 'real', null, '%'],
    ['pw', 'Largura do pulso', 'Oscilador', 0.05, 0.95, 0.5, 0, 'real', null, '%'],
    ['sub', 'Sub', 'Oscilador', 0, 1, 0.35, 0, 'real', null, '%'],
    ['fm', 'FM', 'Oscilador', 0, 1, 0, 0, 'real', null, '%'],
    ['fmRatio', 'Razão do FM', 'Oscilador', 0.5, 8, 1, 2, 'real', null, 'x'],
    ['spread', 'Abertura', 'Oscilador', 0, 40, 8, 0, 'real', null, 'ct'],
    ['noise', 'Ruído', 'Oscilador', 0, 1, 0, 0, 'real', null, '%'],

    ['pitchEnvAmt', 'Envelope de altura', 'Altura', -48, 48, 0, 0, 'real', null, 'st'],
    ['pitchEnvDecay', 'Queda da altura', 'Altura', 2, 1000, 40, 80, 'real', null, 'ms'],
    ['glide', 'Glide', 'Altura', 0, 1000, 60, 120, 'real', null, 'ms'],
    ['mode', 'Modo', 'Altura', 0, 2, 2, 0, 'choice', ['Poli', 'Mono', 'Legato'], ''],

    ['filterType', 'Tipo', 'Filtro', 0, 3, 1, 0, 'choice', ['Passa-baixa 12', 'Passa-baixa 24', 'Passa-banda 12', 'Passa-banda 24'], ''],
    ['cutoff', 'Corte', 'Filtro', 20, 18000, 160, 500, 'real', null, 'Hz'],
    ['reso', 'Ressonância', 'Filtro', 0, 1, 0.78, 0, 'real', null, '%'],
    ['drive', 'Drive', 'Filtro', 0, 1, 0.3, 0, 'real', null, '%'],
    ['keyTrack', 'Segue a nota', 'Filtro', 0, 1, 0.5, 0, 'real', null, '%'],
    ['envAmt', 'Envelope > corte', 'Filtro', -72, 72, 48, 0, 'real', null, 'st'],
    ['velToEnv', 'Força > envelope', 'Filtro', 0, 1, 0.4, 0, 'real', null, '%'],

    ['fA', 'Ataque', 'Envelope do filtro', 0, 2000, 1, 60, 'real', null, 'ms'],
    ['fD', 'Decaimento', 'Envelope do filtro', 5, 3000, 180, 250, 'real', null, 'ms'],
    ['fS', 'Sustentação', 'Envelope do filtro', 0, 1, 0, 0, 'real', null, '%'],
    ['fR', 'Soltura', 'Envelope do filtro', 5, 3000, 120, 250, 'real', null, 'ms'],
    ['legatoRetrig', 'Reabre a cada nota', 'Envelope do filtro', 0, 1, 1, 0, 'toggle', null, ''],
    ['snap', 'Estalo', 'Envelope do filtro', 0, 1, 0.6, 0, 'real', null, '%'],

    ['lfoRate', 'Velocidade', 'LFO', 0, 11, 7, 0, 'choice', RATES, ''],
    ['lfoShape', 'Forma', 'LFO', 0, 5, 0, 0, 'choice', ['Seno', 'Triângulo', 'Rampa desce', 'Rampa sobe', 'Quadrada', 'Aleatório (S&H)'], ''],
    ['lfoAmt', 'LFO > corte', 'LFO', 0, 60, 0, 0, 'real', null, 'st'],
    ['lfoToPitch', 'LFO > altura', 'LFO', 0, 24, 0, 0, 'real', null, 'st'],
    ['lfoRetrig', 'Reinicia na nota', 'LFO', 0, 1, 1, 0, 'toggle', null, ''],
    ['lfoToVowel', 'LFO > vogal', 'LFO', -1, 1, 0, 0, 'real', null, '%'],
    ['seed', 'Semente', 'LFO', 1, 999, 1, 0, 'real', null, '#'],

    ['vowelMix', 'Mistura da vogal', 'Vogal', 0, 1, 0, 0, 'real', null, '%'],
    ['vowelPos', 'A-E-I-O-U', 'Vogal', 0, 1, 0, 0, 'real', null, '%'],
    ['envToVowel', 'Envelope > vogal', 'Vogal', -1, 1, 0, 0, 'real', null, '%'],

    ['aA', 'Ataque', 'Volume', 0, 2000, 1, 60, 'real', null, 'ms'],
    ['aD', 'Decaimento', 'Volume', 5, 3000, 300, 250, 'real', null, 'ms'],
    ['aS', 'Sustentação', 'Volume', 0, 1, 1, 0, 'real', null, '%'],
    ['aR', 'Soltura', 'Volume', 5, 3000, 80, 250, 'real', null, 'ms'],

    ['grit', 'Sujeira', 'Efeitos', 0, 1, 0.2, 0, 'real', null, '%'],
    ['squash', 'OTT', 'Efeitos', 0, 1, 0.3, 0, 'real', null, '%'],
    ['width', 'Largura', 'Efeitos', 0, 1, 0.5, 0, 'real', null, '%'],
    ['outDb', 'Saída', 'Efeitos', -24, 6, 0, 0, 'real', null, 'dB'],

    ['zapMix', 'Mistura', 'Zap delay', 0, 1, 0, 0, 'real', null, '%'],
    ['zapFrom', 'De', 'Zap delay', 1, 250, 85, 40, 'real', null, 'ms'],
    ['zapTo', 'Para', 'Zap delay', 1, 250, 11, 40, 'real', null, 'ms'],
    ['zapTime', 'Varredura', 'Zap delay', 10, 4000, 400, 400, 'real', null, 'ms'],
    ['zapFb', 'Retorno', 'Zap delay', 0, 0.95, 0.6, 0, 'real', null, '%']
  ];

  function padrao() { const p = {}; for (const d of DEFS) p[d[0]] = d[5]; return p; }
  function com(m) { return Object.assign(padrao(), m); }

  // ------------------------------------------------------------------ presets de fábrica (Presets.h)
  const PRESETS = [
    { nome: 'Grouch aleatório (vídeo)', valores: com({ wave: 0, sub: 0, spread: 6, mode: 1, glide: 8, filterType: 3, cutoff: 700, reso: 0.62, drive: 0.4, keyTrack: 0, envAmt: 6, fA: 1, fD: 120, fS: 0, legatoRetrig: 0, snap: 0.5, lfoRate: 9, lfoShape: 5, lfoAmt: 36, lfoToPitch: 12, lfoRetrig: 0, aA: 2, aS: 1, aR: 60, grit: 0.2, squash: 0.8, width: 0.6 }) },
    { nome: 'Zap pingue-pongue 85-11', valores: com({ wave: 0, sub: 0, fm: 0.3, fmRatio: 2, mode: 0, glide: 0, pitchEnvAmt: 12, pitchEnvDecay: 30, filterType: 2, cutoff: 1200, reso: 0.6, envAmt: 24, fD: 80, snap: 0.8, aA: 0.5, aD: 70, aS: 0, aR: 30, zapMix: 0.85, zapFrom: 85, zapTo: 11, zapTime: 450, zapFb: 0.8, grit: 0.15, squash: 0.6, width: 0.9 }) },
    { nome: 'Borracha Grouch', valores: com({ wave: 0.15, sub: 0.4, spread: 7, glide: 70, mode: 2, filterType: 1, cutoff: 130, reso: 0.86, drive: 0.35, keyTrack: 0.6, envAmt: 48, fA: 12, fD: 380, fS: 0.08, fR: 150, snap: 0.55, grit: 0.25, squash: 0.45 }) },
    { nome: 'Gota líquida', valores: com({ wave: 0, sub: 0.3, mode: 2, glide: 45, filterType: 0, cutoff: 90, reso: 0.93, drive: 0.2, envAmt: 54, fA: 4, fD: 240, fS: 0, snap: 0.7, aD: 260, aS: 0.4, grit: 0.1, squash: 0.35 }) },
    { nome: 'Squelch falante', valores: com({ wave: 0.3, sub: 0.35, mode: 2, glide: 80, filterType: 1, cutoff: 170, reso: 0.8, envAmt: 40, fA: 20, fD: 420, snap: 0.5, vowelMix: 0.7, vowelPos: 1, envToVowel: -0.9, grit: 0.3, squash: 0.5 }) },
    { nome: 'Wobble grosso', valores: com({ wave: 0.5, sub: 0.5, mode: 1, glide: 30, filterType: 1, cutoff: 180, reso: 0.7, envAmt: 18, fD: 300, fS: 0.3, lfoRate: 7, lfoShape: 0, lfoAmt: 36, lfoRetrig: 1, grit: 0.4, squash: 0.55 }) },
    { nome: 'Zap laser', valores: com({ wave: 0, sub: 0, fm: 0.45, fmRatio: 2, mode: 0, glide: 0, pitchEnvAmt: 40, pitchEnvDecay: 55, filterType: 2, cutoff: 900, reso: 0.75, envAmt: 30, fD: 90, snap: 0.8, aD: 160, aS: 0, aR: 60, grit: 0.2, squash: 0.3 }) },
    { nome: 'Ácido mastigado', valores: com({ wave: 1, pw: 0.5, sub: 0.2, mode: 2, glide: 60, filterType: 1, cutoff: 150, reso: 0.94, drive: 0.6, envAmt: 42, fD: 320, snap: 0.5, grit: 0.55, squash: 0.4 }) },
    { nome: 'Bolha sub', valores: com({ wave: 0, sub: 0.8, mode: 2, glide: 90, filterType: 0, cutoff: 80, reso: 0.88, envAmt: 36, fA: 6, fD: 300, snap: 0.6, grit: 0.05, squash: 0.3, width: 0.2 }) },
    { nome: 'Elástico FM', valores: com({ wave: 0.2, sub: 0.35, fm: 0.35, fmRatio: 1.5, mode: 2, glide: 70, filterType: 1, cutoff: 150, reso: 0.82, envAmt: 44, fA: 8, fD: 360, snap: 0.55, grit: 0.35, squash: 0.5 }) },
    { nome: 'Squelch em tercina', valores: com({ wave: 0.25, sub: 0.4, mode: 2, glide: 50, filterType: 1, cutoff: 140, reso: 0.84, envAmt: 30, fA: 6, fD: 300, snap: 0.5, lfoRate: 10, lfoShape: 2, lfoAmt: 20, lfoRetrig: 1, grit: 0.3, squash: 0.45 }) },
    { nome: 'Transição subindo', valores: com({ wave: 0.4, sub: 0.2, spread: 20, mode: 1, glide: 0, filterType: 3, cutoff: 120, reso: 0.8, envAmt: 60, fA: 1800, fD: 400, fS: 1, snap: 0.3, lfoRate: 9, lfoAmt: 6, aA: 200, aR: 400, grit: 0.3, squash: 0.4, width: 0.8 }) }
  ];

  // ------------------------------------------------------------------ ajudas de DSP
  const R = 1000;                 // resolução das curvas de automação (pontos por segundo)
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const mtof = n => 440 * Math.pow(2, (n - 69) / 12);

  // Sorteio sem memória: mesmo (semente, posição, canal) = mesmo valor de -1 a 1. Nada de Math.random.
  function fmix(h) {
    h ^= h >>> 16; h = Math.imul(h, 0x85EBCA6B);
    h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35);
    h ^= h >>> 16; return h >>> 0;
  }
  function hashBi(seed, pos, ch) {
    const lo = ((pos % 4294967296) + 4294967296) % 4294967296;
    const hi = Math.floor(pos / 4294967296);
    let h = fmix((seed | 0) + 0x9E3779B9);
    h = fmix(h ^ (lo >>> 0));
    h = fmix(h ^ Math.imul(hi | 0, 0x27D4EB2F));
    h = fmix(h ^ Math.imul((ch | 0) + 1, 0x165667B1));
    return (h & 0xFFFFFF) / 8388608 - 1;
  }

  // Envelope igual ao do motor original (curva exponencial com "snap"), avançado a R passos por segundo.
  function Env() { this.st = 0; this.v = 0; this.from = 0; this.t = 0; }   // 0 parado, 1 ataque, 2 queda, 3 sustenta, 4 solta
  Env.prototype.copia = function () { const e = new Env(); e.st = this.st; e.v = this.v; e.from = this.from; e.t = this.t; return e; };
  Env.prototype.dispara = function () { this.st = 1; this.from = this.v; this.t = 0; };
  Env.prototype.solta = function () { if (this.st) { this.st = 4; this.from = this.v; this.t = 0; } };
  function curva(x, k) { const e = Math.exp(-k); return (Math.exp(-k * x) - e) / (1 - e); }
  Env.prototype.prox = function (a, d, s, r, k) {
    switch (this.st) {
      case 0: this.v = 0; break;
      case 1: { const n = Math.max(1, a * 0.001 * R); this.t += 1 / n; this.v = this.from + (1 - this.from) * Math.min(this.t, 1);
        if (this.t >= 1) { this.st = 2; this.t = 0; this.v = 1; } break; }
      case 2: { const n = Math.max(1, d * 0.001 * R); this.t += 1 / n; this.v = s + (1 - s) * curva(Math.min(this.t, 1), k);
        if (this.t >= 1) { this.st = 3; this.v = s; } break; }
      case 3: this.v = s; break;
      case 4: { const n = Math.max(1, r * 0.001 * R); this.t += 1 / n; this.v = this.from * curva(Math.min(this.t, 1), k);
        if (this.t >= 1) { this.st = 0; this.v = 0; } break; }
    }
    return this.v;
  };

  const VOGAIS = [[730, 1090, 2440], [530, 1840, 2480], [270, 2290, 3010], [570, 840, 2410], [300, 870, 2240]];
  function vogal(pos, j) {
    pos = clamp(pos, 0, 1) * 4;
    const i = Math.min(3, Math.floor(pos)), fr = pos - i;
    const a = VOGAIS[i][j], b = VOGAIS[i + 1][j];
    return a * Math.pow(b / a, fr);
  }

  function curvaShaper(fn) {
    const n = 2048, c = new Float32Array(n);
    for (let i = 0; i < n; i++) c[i] = fn((i / (n - 1)) * 2 - 1);
    return c;
  }

  // valores derivados do macro SQUELCH (prepareBlock do original)
  function derivados(P) {
    const m = clamp(P.squelch, 0, 1), bip = (m - 0.5) * 2;
    const resoEff = clamp(P.reso + bip * (bip > 0 ? (0.97 - P.reso) : P.reso) * 0.6, 0, 0.985);
    const sgn = P.envAmt >= 0 ? 1 : -1;
    return {
      kSnap: 0.5 + P.snap * 7,
      resoEff,
      envEff: P.envAmt + sgn * bip * 18,
      driveGain: 1 + clamp(P.drive + bip * 0.25, 0, 1) * 7,
      lfoBeats: LFO_BEATS[clamp(Math.round(P.lfoRate), 0, 11)],
      seed: Math.round(P.seed) | 0,
      shape: Math.round(P.lfoShape),
      tipo: Math.round(P.filterType),
      tau: P.glide <= 0.5 ? 0 : P.glide * 0.001 * 0.35
    };
  }

  // ------------------------------------------------------------------ plugin
  (window.PLUGINS = window.PLUGINS || []).push({
    id: 'squelchy',
    nome: 'Squelchy Feels',
    tipo: 'instrumento',
    versao: '0.4-web',
    descricao: 'Sintetizador de squelch e zap: filtro que estala, vogais, LFO aleatório preso ao compasso e delay que varre.',
    criar(ctx, saida, api) {
      let P = padrao();
      let presetAtual = 0;
      let t0 = 0, bpm = (api && api.bpm && api.bpm()) || 120;
      const vozes = [];
      let ultima = null;          // última voz tocada (para mono, legato e glide)
      const nyq = ctx.sampleRate * 0.45;

      // ---------- cadeia de saída: barramento > largura > zap > OTT > ganho > limitador suave
      const bus = ctx.createGain();
      const split = ctx.createChannelSplitter(2), merge = ctx.createChannelMerger(2);
      const wLL = ctx.createGain(), wLR = ctx.createGain(), wRL = ctx.createGain(), wRR = ctx.createGain();
      bus.connect(split);
      split.connect(wLL, 0); split.connect(wRL, 0); split.connect(wLR, 1); split.connect(wRR, 1);
      wLL.connect(merge, 0, 0); wLR.connect(merge, 0, 0); wRL.connect(merge, 0, 1); wRR.connect(merge, 0, 1);
      const posLarg = ctx.createGain(); merge.connect(posLarg);

      // zap delay pingue-pongue: entrada mono vai para a esquerda, cada repetição troca de lado
      const zapIn = ctx.createGain(); zapIn.channelCount = 1; zapIn.channelCountMode = 'explicit'; zapIn.gain.value = 1;
      const dL = ctx.createDelay(0.3), dR = ctx.createDelay(0.3);
      // o WaveShaper só enxerga [-1,1]: entra x/4 e a curva tanh(4u) devolve tanh(x)
      const tanh = curvaShaper(x => Math.tanh(x * 4));
      const satL = ctx.createWaveShaper(), satR = ctx.createWaveShaper();
      satL.curve = tanh; satR.curve = tanh;
      const preSatL = ctx.createGain(), preSatR = ctx.createGain(); preSatL.gain.value = 0.25; preSatR.gain.value = 0.25;
      const fbL = ctx.createGain(), fbR = ctx.createGain();
      const zapWetL = ctx.createGain(), zapWetR = ctx.createGain(), zapMerge = ctx.createChannelMerger(2);
      posLarg.connect(zapIn);
      zapIn.connect(preSatL); fbR.connect(preSatL); preSatL.connect(satL); satL.connect(dL);
      dL.connect(fbL); fbL.connect(preSatR); preSatR.connect(satR); satR.connect(dR); dR.connect(fbR);
      dL.connect(zapWetL); dR.connect(zapWetR);
      zapWetL.connect(zapMerge, 0, 0); zapWetR.connect(zapMerge, 0, 1);
      const posZap = ctx.createGain();
      posLarg.connect(posZap); zapMerge.connect(posZap);

      // OTT simplificado: 3 bandas (120 Hz e 2,5 kHz) comprimidas em paralelo com o som seco
      const ottSeco = ctx.createGain(), ottMolhado = ctx.createGain(), posOtt = ctx.createGain();
      posZap.connect(ottSeco); ottSeco.connect(posOtt);
      function bq(tipo, f, q) { const b = ctx.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; return b; }
      function comp() { const c = ctx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 6; c.knee.value = 6; c.attack.value = 0.003; c.release.value = 0.12; return c; }
      const bw = -3.01;  // Butterworth (Q em dB nos filtros passa-baixa/alta)
      const lo1 = bq('lowpass', 120, bw), lo2 = bq('lowpass', 120, bw);
      const mi1 = bq('highpass', 120, bw), mi2 = bq('highpass', 120, bw), mi3 = bq('lowpass', 2500, bw), mi4 = bq('lowpass', 2500, bw);
      const hi1 = bq('highpass', 2500, bw), hi2 = bq('highpass', 2500, bw);
      const cLo = comp(), cMi = comp(), cHi = comp();
      posZap.connect(lo1); lo1.connect(lo2); lo2.connect(cLo); cLo.connect(ottMolhado);
      posZap.connect(mi1); mi1.connect(mi2); mi2.connect(mi3); mi3.connect(mi4); mi4.connect(cMi); cMi.connect(ottMolhado);
      posZap.connect(hi1); hi1.connect(hi2); hi2.connect(cHi); cHi.connect(ottMolhado);
      ottMolhado.connect(posOtt);

      const ganhoSaida = ctx.createGain();
      const lim = ctx.createWaveShaper(); lim.curve = tanh; lim.oversample = '2x';
      posOtt.connect(ganhoSaida); ganhoSaida.connect(lim); lim.connect(saida);
      const todosGlobais = [bus, split, merge, wLL, wLR, wRL, wRR, posLarg, zapIn, dL, dR, satL, satR, preSatL, preSatR, fbL, fbR,
        zapWetL, zapWetR, zapMerge, posZap, ottSeco, ottMolhado, posOtt, lo1, lo2, mi1, mi2, mi3, mi4, hi1, hi2, cLo, cMi, cHi, ganhoSaida, lim];

      function suave(param, v) { param.setTargetAtTime(v, ctx.currentTime, 0.01); }
      function atualizaGlobais(imediato) {
        const w2 = P.width * 2, a = 0.5 * (1 + w2), b = 0.5 * (1 - w2);
        const set = imediato ? (pr, v) => { pr.value = v; } : suave;
        set(wLL.gain, a); set(wRR.gain, a); set(wLR.gain, b); set(wRL.gain, b);
        set(fbL.gain, P.zapFb); set(fbR.gain, P.zapFb);
        set(zapWetL.gain, P.zapMix * 1.2); set(zapWetR.gain, P.zapMix * 1.2);
        set(ottSeco.gain, 1 - P.squash); set(ottMolhado.gain, P.squash * 2);
        // limitador: entra 0,25 e sai tanh; ganho de saída já inclui o 0,25
        set(ganhoSaida.gain, Math.pow(10, P.outDb / 20) * 0.25);
      }
      atualizaGlobais(true);
      const zapIni = clamp(P.zapFrom, 3, 290) / 1000;
      dL.delayTime.value = zapIni; dR.delayTime.value = zapIni;

      // ---------- formas de onda (serra que vira pulso) e ruído com semente
      const ondas = new Map();
      function onda() {
        const w = Math.round(P.wave * 100) / 100, pw = Math.round(P.pw * 100) / 100, chave = w + ':' + pw;
        if (ondas.has(chave)) return ondas.get(chave);
        const N = 160, re = new Float32Array(N), im = new Float32Array(N);
        for (let n = 1; n < N; n++) {
          const bn = -2 / (n * Math.PI), fi = 2 * Math.PI * n * pw;
          im[n] = bn * (1 - w * Math.cos(fi));   // serra - (1-w) + pulso (serra menos serra deslocada) * w
          re[n] = -w * bn * Math.sin(fi);
        }
        const o = ctx.createPeriodicWave(re, im, { disableNormalization: false });
        ondas.set(chave, o);
        return o;
      }
      let ruido = null, ruidoSemente = -1;
      function bufferRuido(seed) {
        if (ruido && ruidoSemente === seed) return ruido;
        const n = Math.floor(ctx.sampleRate * 2);
        ruido = ctx.createBuffer(1, n, ctx.sampleRate);
        const d = ruido.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = hashBi(seed, i, 16);
        ruidoSemente = seed;
        return ruido;
      }
      const curvasDrive = new Map();
      function curvaDrive(g) {
        const k = Math.round(g * 20) / 20;
        if (!curvasDrive.has(k)) curvasDrive.set(k, curvaShaper(x => Math.tanh(x * 4 * k * 0.5) * 1.6 / 4));
        return curvasDrive.get(k);
      }
      let curvaGrit = null, gritDe = -1;
      function curvaDoGrit() {
        if (curvaGrit && gritDe === P.grit) return curvaGrit;
        const d = 1 + P.grit * 6, cmp = 1 / Math.sqrt(d), fold = Math.max(0, (P.grit - 0.6) / 0.4) * 0.5;
        curvaGrit = curvaShaper(u => { const s = u * 4, t = Math.tanh(s * d) * cmp * 1.3, f = Math.sin(s * d * 1.2) * cmp * 1.3; return (t + (f - t) * fold) / 4; });
        gritDe = P.grit;
        return curvaGrit;
      }

      // ---------- LFO preso à música
      const ppq = t => (t - t0) * bpm / 60;
      function lfoEm(t, lfo, D) {
        let cyc, chave;
        if (lfo.travado) { cyc = ppq(t) / D.lfoBeats; chave = 0; }
        else { cyc = (t - lfo.t) * bpm / 60 / D.lfoBeats; chave = lfo.chave; }
        const inteiro = Math.floor(cyc + 1e-7), ph = Math.max(0, cyc - inteiro);
        const at = chave * 1000003 + inteiro;
        let y;
        switch (D.shape) {
          case 0: y = Math.sin(2 * Math.PI * ph); break;
          case 1: y = ph < 0.5 ? 4 * ph - 1 : 3 - 4 * ph; break;
          case 2: y = 1 - 2 * ph; break;
          case 3: y = 2 * ph - 1; break;
          case 4: y = ph < 0.5 ? 1 : -1; break;
          default: y = hashBi(D.seed, at, 1);
        }
        const yp = D.shape === 5 ? hashBi(D.seed, at, 2) : y;   // altura com sorteio próprio, como no original
        return [y, yp];
      }

      // estado de uma voz num instante (para legato/mono continuarem de onde ela estava)
      function alturaEm(v, t) {
        const dt = Math.max(0, t - v.t);
        return v.tau > 0 ? v.nota + (v.p0 - v.nota) * Math.exp(-dt / v.tau) : v.nota;
      }
      function envEm(ini, a, d, s, r, k, gateTicks, ticks) {
        const e = ini.copia();
        for (let i = 0; i < ticks; i++) { if (i === gateTicks) e.solta(); e.prox(a, d, s, r, k); }
        return e;
      }

      function escurece(v, t) {   // corta uma voz em 4 ms, sem estalo
        if (v.cortada) return;
        v.cortada = true;
        const tc = Math.max(t, ctx.currentTime);
        try {
          v.choke.gain.setValueAtTime(1, tc);
          v.choke.gain.linearRampToValueAtTime(0, tc + 0.004);
          for (const f of v.fontes) f.stop(tc + 0.01);
        } catch (e) { /* já parou */ }
      }
      function limpa(v) {
        const i = vozes.indexOf(v); if (i >= 0) vozes.splice(i, 1);
        for (const n of v.nos) { try { n.disconnect(); } catch (e) { /* ok */ } }
      }

      function aplicaCurva(param, arr, t) {
        if (arr.length >= 2) param.setValueCurveAtTime(arr, t, (arr.length - 1) / R);
        else param.setValueAtTime(arr[0] || 0, t);
      }

      // ---------- toca uma nota
      function tocar(nota, t, dur, vel) {
        if (!(dur > 0)) dur = 0.1;
        vel = clamp(vel == null ? 1 : vel, 0, 1);
        t = Math.max(t, ctx.currentTime);
        const D = derivados(P);
        const mode = Math.round(P.mode);
        const ativa = ultima && !ultima.cortada && t < ultima.fim;
        const segurando = ultima && !ultima.cortada && t < ultima.fimGate - 0.0005;
        let legato = false, glide = false, p0 = nota;
        if (mode === 0) {
          const algumaAtiva = vozes.some(v => !v.cortada && t < v.fim);
          if (P.glide > 0 && ultima && algumaAtiva) { glide = true; p0 = ultima.nota; }
        } else {
          legato = mode === 2 && segurando;
          glide = P.glide > 0 && ativa && (mode === 1 || segurando);
          if (glide) p0 = alturaEm(ultima, t);
        }

        // envelopes e LFO de partida
        let amp0, fil0, penv0 = 1, lfo, velN = vel;
        if (ativa && mode !== 0) {
          const ticks = Math.round((t - ultima.t) * R), gt = Math.round((ultima.fimGate - ultima.t) * R);
          amp0 = envEm(ultima.amp0, P.aA, P.aD, P.aS, P.aR, 4, gt, ticks);
          fil0 = envEm(ultima.fil0, P.fA, P.fD, P.fS, P.fR, D.kSnap, gt, ticks);
        } else { amp0 = new Env(); fil0 = new Env(); }
        if (legato) {
          penv0 = ultima.penv0 * Math.exp(-(t - ultima.t) / (Math.max(1, P.pitchEnvDecay) * 0.001));
          lfo = ultima.lfo;
          if (P.legatoRetrig > 0.5) fil0.dispara(); else velN = ultima.vel;
        } else {
          amp0.dispara(); fil0.dispara();
          if (P.lfoRetrig > 0.5) lfo = { travado: false, chave: Math.round(ppq(t) * 96) + 1, t };
          else lfo = { travado: true };
        }
        if (P.lfoRetrig < 0.5) lfo = { travado: true };

        // corta a voz anterior (mono/legato) ou a mais velha (poli com mais de 8)
        if (mode !== 0) { for (const v of vozes) if (!v.cortada && v.fim > t) escurece(v, t); }
        else {
          const vivas = vozes.filter(v => !v.cortada && v.fim > t);
          if (vivas.length >= 8) escurece(vivas[0], t);
        }

        // ---------- curvas (1 ponto por ms)
        const gateTicks = Math.max(1, Math.round(dur * R));
        const maxTicks = gateTicks + Math.ceil(Math.max(P.aR, 5)) + 4;
        const amp = new Float32Array(maxTicks), pc = new Float32Array(maxTicks), fc = new Float32Array(maxTicks);
        const usaFm = P.fm > 0, usaVogal = P.vowelMix > 0;
        const fmI = usaFm ? new Float32Array(maxTicks) : null;
        const vg = usaVogal ? [new Float32Array(maxTicks), new Float32Array(maxTicks), new Float32Array(maxTicks)] : null;
        const ae = amp0.copia(), fe = fil0.copia();
        const pdec = Math.max(1, P.pitchEnvDecay) * 0.001;
        const velScale = 1 - P.velToEnv * (1 - velN);
        const ampVel = (0.7 + 0.3 * velN) * 0.5;
        const cutMin = 1200 * Math.log2(20 / P.cutoff), cutMax = 1200 * Math.log2(Math.min(20000, nyq) / P.cutoff);
        const f0 = mtof(nota);
        let n = 0;
        for (let i = 0; i < maxTicks; i++) {
          if (i === gateTicks) { ae.solta(); fe.solta(); }
          const ti = t + i / R;
          const fev = fe.prox(P.fA, P.fD, P.fS, P.fR, D.kSnap);
          const aev = ae.prox(P.aA, P.aD, P.aS, P.aR, 4);
          const dt = i / R;
          const alt = D.tau > 0 && glide ? nota + (p0 - nota) * Math.exp(-dt / D.tau) : nota;
          const pe = penv0 * Math.exp(-dt / pdec);
          const [y, yp] = lfoEm(ti, lfo, D);
          pc[i] = (alt - nota + P.pitchEnvAmt * pe + yp * P.lfoToPitch) * 100;
          const cutSt = D.envEff * fev * velScale + y * P.lfoAmt + P.keyTrack * (alt - 60);
          fc[i] = clamp(cutSt * 100, cutMin, cutMax);
          amp[i] = aev * ampVel;
          if (usaFm) fmI[i] = P.fm * (1 + 5 * fev) * f0 * P.fmRatio;
          if (usaVogal) {
            const pos = P.vowelPos + P.envToVowel * fev + P.lfoToVowel * y * 0.5;
            vg[0][i] = vogal(pos, 0); vg[1][i] = vogal(pos, 1); vg[2][i] = vogal(pos, 2);
          }
          n = i + 1;
          if (i > gateTicks && ae.st === 0) break;
        }
        const corta = a => a.subarray(0, n).slice();
        const fim = t + n / R;

        // ---------- nós da voz
        const nos = [], fontes = [];
        const nv = (no) => { nos.push(no); return no; };
        const det = nv(ctx.createConstantSource()); det.offset.value = 0; fontes.push(det);
        const merger = nv(ctx.createChannelMerger(2));
        const ow = onda();
        const oscL = nv(ctx.createOscillator()), oscR = nv(ctx.createOscillator());
        oscL.setPeriodicWave(ow); oscR.setPeriodicWave(ow);
        oscL.frequency.value = f0; oscR.frequency.value = f0;
        oscL.detune.value = -P.spread / 2; oscR.detune.value = P.spread / 2;
        det.connect(oscL.detune); det.connect(oscR.detune);
        const gL = nv(ctx.createGain()), gR = nv(ctx.createGain());
        gL.gain.value = 1 - P.fm; gR.gain.value = 1 - P.fm;
        oscL.connect(gL); oscR.connect(gR); gL.connect(merger, 0, 0); gR.connect(merger, 0, 1);
        fontes.push(oscL, oscR);
        if (usaFm) {
          const car = nv(ctx.createOscillator()), mod = nv(ctx.createOscillator()), modG = nv(ctx.createGain()), gF = nv(ctx.createGain());
          car.frequency.value = f0; mod.frequency.value = f0 * P.fmRatio;
          det.connect(car.detune); det.connect(mod.detune);
          modG.gain.value = 0; aplicaCurva(modG.gain, corta(fmI), t);
          mod.connect(modG); modG.connect(car.frequency);
          gF.gain.value = P.fm; car.connect(gF); gF.connect(merger, 0, 0); gF.connect(merger, 0, 1);
          fontes.push(car, mod);
        }
        if (P.noise > 0) {
          const src = nv(ctx.createBufferSource()), gN = nv(ctx.createGain());
          src.buffer = bufferRuido(D.seed); src.loop = true;
          gN.gain.value = P.noise * 0.6;
          src.connect(gN); gN.connect(merger, 0, 0); gN.connect(merger, 0, 1);
          src._ofs = (((t - t0) % 2) + 2) % 2;    // o ruído depende só da posição na música
          fontes.push(src);
        }
        const preDrive = nv(ctx.createGain()); preDrive.gain.value = 0.25;
        if (usaVogal) {
          const seco = nv(ctx.createGain()); seco.gain.value = 1 - P.vowelMix;
          merger.connect(seco); seco.connect(preDrive);
          const gn = [1, 0.6, 0.35];
          for (let j = 0; j < 3; j++) {
            const b = nv(ctx.createBiquadFilter()); b.type = 'bandpass'; b.Q.value = 1 / 0.12;
            b.frequency.value = vg[j][0]; aplicaCurva(b.frequency, corta(vg[j]), t);
            const g = nv(ctx.createGain()); g.gain.value = gn[j] * 3.5 * P.vowelMix;
            merger.connect(b); b.connect(g); g.connect(preDrive);
          }
        } else merger.connect(preDrive);
        const drv = nv(ctx.createWaveShaper()); drv.curve = curvaDrive(D.driveGain); drv.oversample = '2x';
        preDrive.connect(drv);
        const posDrive = nv(ctx.createGain()); posDrive.gain.value = 4; drv.connect(posDrive);

        // filtro principal (frequência base = corte, o movimento entra pelo detune em cents)
        const k = 2 * (1 - D.resoEff);
        const qLin = Math.min(30, 1 / Math.max(k, 0.0333));
        const bp = D.tipo >= 2;
        const f1 = nv(ctx.createBiquadFilter());
        f1.type = bp ? 'bandpass' : 'lowpass';
        f1.frequency.value = P.cutoff;
        f1.Q.value = bp ? qLin : 20 * Math.log10(qLin);
        const detF = nv(ctx.createConstantSource()); detF.offset.value = 0; fontes.push(detF);
        detF.connect(f1.detune);
        posDrive.connect(f1);
        let fimFiltro = f1;
        if (D.tipo === 1 || D.tipo === 3) {
          const f2 = nv(ctx.createBiquadFilter());
          f2.type = bp ? 'bandpass' : 'lowpass';
          f2.frequency.value = P.cutoff;
          f2.Q.value = bp ? 1 : 20 * Math.log10(1 / 1.3);
          detF.connect(f2.detune);
          f1.connect(f2); fimFiltro = f2;
        }
        const posF = nv(ctx.createGain());
        posF.gain.value = (1 / (1 + D.resoEff)) * (bp ? Math.min(6, 2.2 * (k + 0.15) / Math.max(k, 0.03)) : 1);
        fimFiltro.connect(posF);
        // o sub não passa pelo filtro (fundo sempre firme)
        if (P.sub > 0) {
          const sub = nv(ctx.createOscillator()), gS = nv(ctx.createGain());
          sub.type = 'sine'; sub.frequency.value = f0 / 2; det.connect(sub.detune);
          gS.gain.value = P.sub; sub.connect(gS); gS.connect(posF);
          fontes.push(sub);
        }
        let antesAmp = posF;
        if (P.grit > 0) {
          const pre = nv(ctx.createGain()), sh = nv(ctx.createWaveShaper()), pos = nv(ctx.createGain());
          pre.gain.value = 0.25; sh.curve = curvaDoGrit(); sh.oversample = '2x'; pos.gain.value = 4;
          posF.connect(pre); pre.connect(sh); sh.connect(pos); antesAmp = pos;
        }
        const ampG = nv(ctx.createGain()); ampG.gain.value = 0;
        const choke = nv(ctx.createGain()); choke.gain.value = 1;
        antesAmp.connect(ampG); ampG.connect(choke); choke.connect(bus);

        aplicaCurva(ampG.gain, corta(amp), t);
        aplicaCurva(det.offset, corta(pc), t);
        aplicaCurva(detF.offset, corta(fc), t);

        for (const f of fontes) {
          if (f._ofs != null) f.start(t, f._ofs); else f.start(t);
          f.stop(fim + 0.01);
        }
        const voz = { nota, vel: velN, t, fimGate: t + dur, fim, tau: glide ? D.tau : 0, p0, amp0, fil0, penv0, lfo, nos, fontes, choke, cortada: false };
        oscL.onended = () => limpa(voz);
        vozes.push(voz);
        ultima = voz;

        // zap delay: o tempo varre de "De" a "Para" depois de cada nota nova
        if (!legato && P.zapMix > 0) {
          const de = clamp(P.zapFrom, 3, 290) / 1000, para = clamp(P.zapTo, 3, 290) / 1000;
          for (const d of [dL, dR]) {
            d.delayTime.cancelScheduledValues(t);
            d.delayTime.setValueAtTime(de, t);
            d.delayTime.exponentialRampToValueAtTime(para, t + Math.max(0.01, P.zapTime / 1000));
          }
        }
      }

      // ---------- interface
      const css = `
.squelchy-raiz{font:12px system-ui,sans-serif;color:#e6e8f2;display:flex;flex-direction:column;height:100%;gap:6px}
.squelchy-topo{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.squelchy-topo select{background:#272a3c;color:#e6e8f2;border:1px solid #3a3e58;border-radius:4px;padding:3px}
.squelchy-titulo{font-weight:700;color:#ffb347;letter-spacing:.5px}
.squelchy-macro{display:flex;align-items:center;gap:6px;flex:1;min-width:180px}
.squelchy-macro input{flex:1;accent-color:#ff7a3c}
.squelchy-corpo{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px;padding-right:4px}
.squelchy-sec{background:#22253a;border:1px solid #31354f;border-radius:6px;padding:5px 7px}
.squelchy-sec h4{margin:0 0 4px;font-size:11px;color:#8fd3ff;text-transform:uppercase;letter-spacing:.6px}
.squelchy-p{display:grid;grid-template-columns:1fr auto;align-items:center;font-size:11px;margin:2px 0}
.squelchy-p input[type=range]{grid-column:1/3;width:100%;accent-color:#8fd3ff;height:12px;margin:0}
.squelchy-p select{grid-column:1/3;background:#272a3c;color:#e6e8f2;border:1px solid #3a3e58;border-radius:3px;font-size:11px}
.squelchy-v{color:#aab;font-variant-numeric:tabular-nums}
.squelchy-btn{background:#2f3350;color:#e6e8f2;border:1px solid #45496a;border-radius:4px;padding:3px 8px;cursor:pointer}`;
      let elPainel = null;
      const controles = {};
      function formata(d, v) {
        const u = d[9];
        if (d[7] === 'choice') return '';
        if (d[7] === 'toggle') return v > 0.5 ? 'sim' : 'não';
        if (u === 'Hz') return v >= 1000 ? (v / 1000).toFixed(2) + ' kHz' : Math.round(v) + ' Hz';
        if (u === 'ms') return v >= 1000 ? (v / 1000).toFixed(2) + ' s' : v.toFixed(v < 10 ? 1 : 0) + ' ms';
        if (u === 'st') return v.toFixed(1) + ' st';
        if (u === 'ct') return v.toFixed(1) + ' ct';
        if (u === 'dB') return v.toFixed(1) + ' dB';
        if (u === '#') return String(Math.round(v));
        if (u === 'x') return v.toFixed(2) + 'x';
        return Math.round(v * 100) + '%';
      }
      // posição do controle (0..1000) <-> valor, com o mesmo "centro" do original
      function deSlider(d, x) {
        const [, , , lo, hi, , c] = d; let u = x / 1000;
        if (c > 0) { const sk = Math.log(0.5) / Math.log((c - lo) / (hi - lo)); u = Math.exp(Math.log(Math.max(u, 1e-9)) / sk); }
        return lo + (hi - lo) * u;
      }
      function paraSlider(d, v) {
        const [, , , lo, hi, , c] = d; let u = (v - lo) / (hi - lo);
        if (c > 0) { const sk = Math.log(0.5) / Math.log((c - lo) / (hi - lo)); u = Math.pow(Math.max(u, 0), sk); }
        return Math.round(clamp(u, 0, 1) * 1000);
      }
      function mudou(id, v) { P[id] = v; atualizaGlobais(false); }
      function sincronizaPainel() {
        if (!elPainel) return;
        for (const d of DEFS) {
          const c = controles[d[0]]; if (!c) continue;
          if (d[7] === 'choice') c.input.value = String(Math.round(P[d[0]]));
          else if (d[7] === 'toggle') c.input.checked = P[d[0]] > 0.5;
          else c.input.value = String(paraSlider(d, P[d[0]]));
          if (c.val) c.val.textContent = formata(d, P[d[0]]);
        }
        const sel = elPainel.querySelector('.squelchy-preset'); if (sel) sel.value = String(presetAtual);
      }
      function controle(d) {
        const box = document.createElement('label'); box.className = 'squelchy-p';
        const nome = document.createElement('span'); nome.textContent = d[1];
        const val = document.createElement('span'); val.className = 'squelchy-v';
        box.append(nome, val);
        let input;
        if (d[7] === 'choice') {
          input = document.createElement('select');
          d[8].forEach((o, i) => { const op = document.createElement('option'); op.value = String(i); op.textContent = o; input.appendChild(op); });
          input.onchange = () => mudou(d[0], +input.value);
        } else if (d[7] === 'toggle') {
          input = document.createElement('input'); input.type = 'checkbox';
          input.onchange = () => { mudou(d[0], input.checked ? 1 : 0); val.textContent = formata(d, P[d[0]]); };
          box.style.gridTemplateColumns = 'auto auto 1fr';
        } else {
          input = document.createElement('input'); input.type = 'range'; input.min = '0'; input.max = '1000'; input.step = '1';
          input.oninput = () => {
            let v = deSlider(d, +input.value);
            if (d[9] === '#') v = Math.round(v);
            mudou(d[0], v); val.textContent = formata(d, v);
          };
        }
        box.appendChild(input);
        controles[d[0]] = { input, val };
        return box;
      }

      const inst = {
        presets: PRESETS.map(p => ({ nome: p.nome, valores: Object.assign({}, p.valores) })),
        usarPreset(i) {
          i = clamp(i | 0, 0, PRESETS.length - 1);
          presetAtual = i;
          const out = P.outDb;
          P = Object.assign(padrao(), PRESETS[i].valores);
          P.outDb = out;           // não mexe no volume de saída
          atualizaGlobais(false);
          sincronizaPainel();
        },
        tocar(nota, t, dur, vel) { tocar(nota, t, dur, vel); },
        inicio(tInicio) {
          t0 = tInicio || 0;
          bpm = (api && api.bpm && api.bpm()) || bpm || 120;
          ultima = null;
        },
        painel(el) {
          elPainel = el;
          el.innerHTML = '';
          const st = document.createElement('style'); st.textContent = css;
          const raiz = document.createElement('div'); raiz.className = 'squelchy-raiz';
          const topo = document.createElement('div'); topo.className = 'squelchy-topo';
          const tit = document.createElement('span'); tit.className = 'squelchy-titulo'; tit.textContent = 'SQUELCHY FEELS';
          const sel = document.createElement('select'); sel.className = 'squelchy-preset'; sel.title = 'Sons de fábrica';
          PRESETS.forEach((p, i) => { const o = document.createElement('option'); o.value = String(i); o.textContent = p.nome; sel.appendChild(o); });
          sel.onchange = () => inst.usarPreset(+sel.value);
          const semente = document.createElement('button'); semente.className = 'squelchy-btn'; semente.textContent = 'Outra semente';
          semente.title = 'Troca a semente do aleatório (mesma semente = mesmo som em todo play)';
          semente.onclick = () => { P.seed = (Math.round(P.seed) % 999) + 1; sincronizaPainel(); };
          const macro = document.createElement('div'); macro.className = 'squelchy-macro';
          topo.append(tit, sel, semente);
          const corpo = document.createElement('div'); corpo.className = 'squelchy-corpo';
          let secAtual = null, secEl = null;
          for (const d of DEFS) {
            if (d[0] === 'squelch') {
              const c = controle(d); c.style.flex = '1'; macro.appendChild(c); continue;
            }
            if (d[2] !== secAtual) {
              secAtual = d[2]; secEl = document.createElement('div'); secEl.className = 'squelchy-sec';
              const h = document.createElement('h4'); h.textContent = secAtual; secEl.appendChild(h); corpo.appendChild(secEl);
            }
            secEl.appendChild(controle(d));
          }
          topo.appendChild(macro);
          raiz.append(topo, corpo);
          el.append(st, raiz);
          sincronizaPainel();
        },
        estado() { return { preset: presetAtual, valores: Object.assign({}, P) }; },
        carregar(obj) {
          if (!obj) return;
          if (typeof obj.preset === 'number') presetAtual = obj.preset;
          P = Object.assign(padrao(), obj.valores || {});
          for (const d of DEFS) P[d[0]] = clamp(+P[d[0]] || 0, d[3], d[4]);
          atualizaGlobais(false);
          sincronizaPainel();
        },
        destruir() {
          for (const v of vozes.slice()) { for (const f of v.fontes) { try { f.stop(); } catch (e) { /* ok */ } } limpa(v); }
          for (const n of todosGlobais) { try { n.disconnect(); } catch (e) { /* ok */ } }
          elPainel = null;
        }
      };
      inst.usarPreset(0);
      return inst;
    }
  });
})();
