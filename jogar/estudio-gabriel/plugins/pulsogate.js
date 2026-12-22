/* Pulso Gate (VST3 JUCE/C++, C:\Projetos\Ableton\PulsoGate, motor de 20/12) portado para Web Audio.
   Veio: gate por passos (desligado / nota / emendado, volume por passo), velocidade, ataque, decay, sustain, release, swing, mix,
   duração da nota, curva, filtro que anda preso ao compasso (com os filtros prontos) e todos os ritmos de FactoryRhythms.h.
   Ficou de fora: glitch por passo (stutter, crusher, reverse: precisam de AudioWorklet), saída MIDI/OSC e os 8 bancos de padrão.
   O ganho é simulado a 2 kHz e agendado à frente em curvas de 0,1 s, presas ao compasso 1 (inicio) e ao BPM: funciona offline. */
(function () {
  'use strict';

  // ------------------------------------------------------------------ ritmos de fábrica (0 desligado, 1 nota, 2 emendado)
  const RITMOS = [
    ['Do vídeo', 'Vídeo 1', '1010122010101220'],
    ['Do vídeo', 'Vídeo 2', '1010101010101220'],
    ['Do vídeo', 'Vídeo 3 (32 passos)', '12001012001012001012001012001200'],
    ['Do vídeo', 'Vídeo 4 (64 passos)', '0001210101200100010100101010122000000111010120010001000010001200'],
    ['Do vídeo', 'Vídeo 5', '1010101012001200'],
    ['Do vídeo', 'Vídeo 6', '1200120012220010'],
    ['Do vídeo', 'Vídeo 3 editado (32 passos)', '12001012001012001010101012001200'],

    ['Trance clássico', 'Semicolcheias', '1111111111111111'],
    ['Trance clássico', 'Colcheias', '1010101010101010'],
    ['Trance clássico', 'Contratempo', '0010001000100010'],
    ['Trance clássico', 'Galope', '1011101110111011'],
    ['Trance clássico', 'Galope invertido', '1101110111011101'],
    ['Trance clássico', 'Bombeando (fura o 1)', '0111011101110111'],
    ['Trance clássico', 'Longo e curto', '1220122012201220'],
    ['Trance clássico', 'Curto e longo', '1012101210121012'],
    ['Trance clássico', 'Notas longas', '1222122212221222'],
    ['Trance clássico', 'Trance 138', '1011010110110101'],
    ['Trance clássico', 'Arpejo picado', '1101101101101101'],

    ['3-3-2 e pontuadas', '3-3-2', '1001001010010010'],
    ['3-3-2 e pontuadas', '3-3-2 emendado', '1221221212212212'],
    ['3-3-2 e pontuadas', 'Pontuada', '1001001001001001'],
    ['3-3-2 e pontuadas', 'Pontuada longa', '1221221221221221'],
    ['3-3-2 e pontuadas', '3-3-2 + semicolcheias', '1001001011111111'],

    ['Quebrados', 'Pergunta e resposta', '1010101000101011'],
    ['Quebrados', 'Gaguejo no fim', '1010101010101111'],
    ['Quebrados', 'Corte no meio', '1111111100000000'],
    ['Quebrados', 'Síncope', '1001010010100101'],
    ['Quebrados', 'Fantasma', '1000100110001001'],
    ['Quebrados', 'Electro picado', '1011001011010010'],
    ['Quebrados', 'Escada', '1000100010101111'],

    ['Build-up (64 passos)', 'Acelerando', '1000100010001000' + '1010101010101010' + '1111111111111111' + '1111111111111111'],
    ['Build-up (64 passos)', 'Acelerando com respiro', '0010001000100010' + '1010101010101010' + '1111111111111111' + '1111111100000000'],
    ['Build-up (64 passos)', 'Abre no fim', '1000000010000000' + '1000100010001000' + '1010101010101010' + '1111111111111111'],
    ['Build-up (64 passos)', 'Longas viram curtas', '1222222212222222' + '1222122212221222' + '1220122012201220' + '1010101011111111']
  ];
  // euclidianos: k notas espalhadas o mais igual possível em n passos
  for (const [k, n] of [[3, 8], [5, 8], [5, 16], [7, 16], [9, 16], [11, 16], [13, 32]]) {
    let s = '';
    for (let i = 0; i < n; i++) s += (i * k) % n < k ? '1' : '0';
    RITMOS.push(['Euclidianos', k + ' em ' + n, s]);
  }

  // filtros prontos: [nome, tipo, movimento, curva, compassos, De, Até, ressonância %, envelope %]
  const FILTROS = [
    ['HP sobe 8 compassos (build-up)', 4, 1, 1, 8, 30, 2000, 25, 0],
    ['HP sobe 16 compassos (build longo)', 4, 1, 1, 16, 20, 4000, 30, 0],
    ['HP sobe 4 compassos (antes do drop)', 3, 1, 1, 4, 100, 1500, 35, 0],
    ['HP desce 4 compassos (depois do drop)', 3, 1, 2, 4, 1000, 20, 15, 0],
    ['HP sobe e desce 2 compassos', 3, 2, 3, 2, 40, 600, 20, 0],
    ['LP sobe 8 compassos (intro abrindo)', 2, 1, 1, 8, 400, 18000, 30, 25],
    ['LP sobe 16 compassos (intro longa)', 2, 1, 3, 16, 250, 16000, 25, 25],
    ['LP desce 8 compassos (break fechando)', 2, 1, 2, 8, 18000, 600, 30, 25],
    ['LP desce 1 compasso', 2, 1, 2, 1, 6000, 400, 45, 25],
    ['LP sobe e desce 4 compassos (respiro)', 2, 2, 3, 4, 800, 8000, 40, 25],
    ['Passa-banda vai e volta 2 compassos (wah)', 5, 2, 3, 2, 300, 3000, 50, 0],
    ['LP estalado a cada passo (pluck)', 2, 0, 0, 4, 1200, 1200, 45, 75],
    ['HP estalado a cada passo', 3, 0, 0, 4, 300, 300, 30, -50],
    ['Acid gate (1 compasso)', 2, 1, 1, 1, 500, 5000, 70, 62]
  ];

  const VELOC = ['1/8', '1/8 tercina', '1/16', '1/16 tercina', '1/32'];
  const VELOC_Q = [0.5, 1 / 3, 0.25, 1 / 6, 0.125];
  const TIPOS_F = ['Desligado', 'Passa-baixa 12 dB', 'Passa-baixa 24 dB', 'Passa-alta 12 dB', 'Passa-alta 24 dB', 'Passa-banda'];
  const MOV_F = ['Fixo no De', 'De → Até', 'De → Até → De'];
  const CURVA_F = ['Reta', 'Acelera no fim', 'Rápida no começo', 'Suave (S)'];
  const COMP_F = [1, 2, 4, 8, 16];

  const R = 2000;              // pontos por segundo da simulação do gate
  const M = 200;               // pontos por curva agendada (0,1 s)
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  function padrao() {
    return {
      ritmo: 0, passos: RITMOS[0][2], niveis: null,
      rate: 2, attack: 4, decay: 90, sustain: 60, release: 25, swing: 0, mix: 100, notelen: 80, curve: 0,
      ftype: 0, fmotion: 1, fcurve: 1, fbars: 3, ffrom: 30, fto: 2000, fres: 25, fenv: 0
    };
  }
  function normaliza(S) {
    let s = String(S.passos || '').replace(/[^012]/g, '');
    if (![8, 16, 32, 64].includes(s.length)) s = (s + '0'.repeat(64)).slice(0, s.length <= 8 ? 8 : s.length <= 16 ? 16 : s.length <= 32 ? 32 : 64);
    const a = s.split('').map(Number);
    for (let i = 0; i < a.length; i++) if (a[i] === 2 && (i === 0 || a[i - 1] === 0)) a[i] = 1;   // emenda sem nota antes vira nota
    S.passos = a.join('');
    const n = [];
    for (let i = 0; i < a.length; i++) {
      const v = S.niveis && S.niveis[i];
      n.push(v ? clamp(Math.round(v / 25) * 25, 25, 100) : 100);
    }
    S.niveis = n;
    return S;
  }

  // posição do filtro (0 = De, 1 = Até) na posição ppq da música
  function varre(ppq, S) {
    if (S.fmotion === 0) return 0;
    const len = COMP_F[clamp(S.fbars | 0, 0, 4)] * 4;
    let ph = (ppq % len) / len; if (ph < 0) ph += 1;
    let x = S.fmotion === 2 ? (ph < 0.5 ? ph * 2 : 2 - ph * 2) : ph;
    x = clamp(x, 0, 1);
    switch (S.fcurve) {
      case 1: return x * x;
      case 2: return 1 - (1 - x) * (1 - x);
      case 3: return x * x * (3 - 2 * x);
      default: return x;
    }
  }

  (window.PLUGINS = window.PLUGINS || []).push({
    id: 'pulsogate',
    nome: 'Pulso Gate',
    tipo: 'efeito',
    versao: '0.3-web',
    descricao: 'Corta o som em passos no tempo da música, com ritmos de trance prontos e um filtro que abre sozinho.',
    criar(ctx, saida, api) {
      let S = normaliza(padrao());
      let t0 = null, bpm = 120, tocando = false;
      const offline = typeof OfflineAudioContext !== 'undefined' && ctx instanceof OfflineAudioContext;

      // entrada → (seco | filtro 12 | filtro 24) → gate → saída
      const entrada = ctx.createGain();
      const seco = ctx.createGain(); seco.gain.value = 1;
      const bq1 = ctx.createBiquadFilter(), bq2 = ctx.createBiquadFilter();
      const w12 = ctx.createGain(), w24 = ctx.createGain(); w12.gain.value = 0; w24.gain.value = 0;
      const soma = ctx.createGain();
      const gate = ctx.createGain(); gate.gain.value = 1;
      entrada.connect(seco); seco.connect(soma);
      entrada.connect(bq1); bq1.connect(w12); w12.connect(soma);
      bq1.connect(bq2); bq2.connect(w24); w24.connect(soma);
      soma.connect(gate); gate.connect(saida);
      const nos = [entrada, seco, bq1, bq2, w12, w24, soma, gate];

      // trechos já agendados por parâmetro: [início, fim] em segundos do ctx
      const agenda = new Map();
      function trechos(param) { if (!agenda.has(param)) agenda.set(param, []); return agenda.get(param); }

      // Para de agendar a partir de "t": devolve o primeiro instante livre (fim do trecho que está tocando).
      function liberaDesde(param, t) {
        if (param.cancelAndHoldAtTime) {
          param.cancelAndHoldAtTime(t);
          agenda.set(param, []);
          return t;
        }
        const lst = trechos(param);
        let livre = t;
        for (const [a, b] of lst) if (a < t && b >= t) livre = Math.max(livre, b + 0.5 / R);
        param.cancelScheduledValues(livre);
        agenda.set(param, lst.filter(([a]) => a < livre));
        if (livre === t) param.setValueAtTime(param.value, t);   // âncora para a rampa seguinte
        return livre;
      }

      // agenda valores arr[i] no ponto k0+i (tempo t0 + k/R), em curvas que nunca se sobrepõem
      function emite(param, k0, arr) {
        if (!arr.length) return;
        const lst = trechos(param);
        param.linearRampToValueAtTime(arr[0], t0 + k0 / R);
        let i = 1;
        while (i < arr.length) {
          const k = k0 + i;
          const fim = Math.min(arr.length, i + (M - (k % M)));
          const seg = arr.slice(i, fim), ts = t0 + k / R;
          if (seg.length >= 2) { param.setValueCurveAtTime(seg, ts, (seg.length - 1) / R); lst.push([ts, ts + (seg.length - 1) / R]); }
          else param.setValueAtTime(seg[0], ts);
          i = fim;
        }
      }

      function configuraFiltro() {
        const t = S.ftype | 0, r = clamp(S.fres / 100, 0, 1);
        const k = 2 - 1.9 * r, q = 1 / k;
        if (t === 0) return;
        bq1.type = t === 1 || t === 2 ? 'lowpass' : t === 5 ? 'bandpass' : 'highpass';
        bq1.Q.value = t === 5 ? q : 20 * Math.log10(q);
        bq2.type = t === 2 ? 'lowpass' : 'highpass';
        bq2.Q.value = -3.01;   // Butterworth
      }

      // Simula o motor original de "deTick" até "ateTick" (pontos a R/s desde o compasso 1).
      // Começa uns segundos antes para o envelope já estar no lugar: o mesmo ponto da música dá sempre o mesmo valor.
      function simula(deTick, ateTick) {
        const passos = S.passos.split('').map(Number), niveis = S.niveis, L = passos.length;
        const stepQ = VELOC_Q[clamp(S.rate | 0, 0, 4)];
        const porTick = bpm / (60 * R);
        const attackInc = 1000 / (Math.max(2, S.attack) * R);
        const decayMul = Math.exp(-3000 / (Math.max(3, S.decay) * R));
        const relMul = Math.exp(-3000 / (Math.max(3, S.release) * R));
        const sus = clamp(S.sustain / 100, 0, 1), mix = clamp(S.mix / 100, 0, 1);
        const sw = clamp(S.swing / 100, 0, 1) * 0.5;
        const noteLen = clamp(S.notelen / 100, 0.05, 1);
        const curveExp = Math.pow(2, clamp(S.curve / 100, -1, 1) * 2);
        const suave = 1 - Math.exp(-1 / (0.001 * R));
        const filtro = (S.ftype | 0) !== 0;
        const logDe = Math.log2(clamp(S.ffrom, 20, 20000)), logAte = Math.log2(clamp(S.fto, 20, 20000));
        const envOct = clamp(S.fenv / 100, -1, 1) * 4;
        const corteSuave = 1 - Math.exp(-1 / (0.005 * R));
        const fMax = Math.min(20000, ctx.sampleRate * 0.45);

        const ini = Math.max(0, deTick - 4 * R);
        const n = Math.max(0, ateTick - deTick);
        const ganho = new Float32Array(n), corte = filtro ? new Float32Array(n) : null;
        let env = 0, estagio = 2, aberto = false, nota = null, g = 1 - mix, logCorte = null;   // estagio: 0 ataque, 1 decay, 2 release
        let tem = false, ligado = false, nivel = 1, emenda = false, inicioNota = 0, sIni = 0, sFim = 0;
        for (let k = ini; k < ateTick; k++) {
          const ppq = k * porTick;
          const pos = ppq / stepQ + 1e-7;
          if (!tem || pos < sIni || pos >= sFim) {
            let p = Math.floor(pos);
            if ((p & 1) !== 0 && pos < p + sw) --p;
            const impar = (p & 1) !== 0;
            sIni = p + (impar ? sw : 0);
            sFim = p + 1 + (impar ? 0 : sw);
            const idx = ((p % L) + L) % L;
            ligado = passos[idx] !== 0;
            nivel = ligado ? niveis[idx] * 0.01 : 1;
            emenda = idx + 1 < L && passos[idx + 1] === 2;
            inicioNota = p;
            for (let j = idx; j > 0 && passos[j] === 2; --j) --inicioNota;
            tem = true;
          }
          const abre = ligado && (emenda || pos < sIni + noteLen * (sFim - sIni));
          if (!abre) estagio = 2;
          else if (!aberto || nota !== inicioNota) { estagio = 0; nota = inicioNota; }
          aberto = abre;
          if (estagio === 0) { env += attackInc; if (env >= 1) { env = 1; estagio = 1; } }
          else if (estagio === 1) env = sus + (env - sus) * decayMul;
          else env = env < 1e-6 ? 0 : env * relMul;
          const forma = curveExp === 1 ? env : Math.pow(env, curveExp);
          const alvo = 1 - mix + mix * forma * nivel;
          g += (alvo - g) * suave;
          if (filtro) {
            const quer = logDe + (logAte - logDe) * varre(ppq, S) + envOct * env;
            logCorte = logCorte == null ? quer : logCorte + (quer - logCorte) * corteSuave;
          }
          if (k >= deTick) {
            ganho[k - deTick] = g;
            if (filtro) corte[k - deTick] = clamp(Math.pow(2, logCorte), 20, fMax);
          }
        }
        return { ganho, corte };
      }

      function horizonte() {
        let d = 600;
        if (offline) {
          const du = api && typeof api.duracao === 'function' ? api.duracao() : null;
          if (du > 0) d = du + 2;
        }
        return d;
      }

      // agenda a partir do instante "desde" (segundos do ctx) até o fim do horizonte
      function programa(desde) {
        if (t0 == null) return;
        const tGate = liberaDesde(gate.gain, desde);
        let tF = tGate;
        if ((S.ftype | 0) !== 0) tF = Math.max(liberaDesde(bq1.frequency, desde), liberaDesde(bq2.frequency, desde));
        const tIni = Math.max(tGate, tF);
        const deTick = Math.max(0, Math.ceil((tIni - t0) * R + 1));
        const ateTick = Math.ceil((Math.max(t0, desde) + horizonte() - t0) * R);
        if (ateTick <= deTick) return;
        const { ganho, corte } = simula(deTick, ateTick);
        emite(gate.gain, deTick, ganho);
        if (corte) { emite(bq1.frequency, deTick, corte); emite(bq2.frequency, deTick, corte); }
      }

      function rotaFiltro(t) {
        const tipo = S.ftype | 0, liga = tocando && tipo !== 0;
        const set = (p, v) => { p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(v, t + 0.008); };
        set(seco.gain, liga ? 0 : 1);
        set(w12.gain, liga && (tipo === 1 || tipo === 3 || tipo === 5) ? 1 : 0);
        set(w24.gain, liga && (tipo === 2 || tipo === 4) ? 1 : 0);
      }

      let espera = null;
      function reprograma() {
        configuraFiltro();
        if (!tocando || offline) return;
        // agrupa mudanças seguidas (arrastar um controle) numa só reprogramação
        if (espera) clearTimeout(espera);
        espera = setTimeout(() => {
          espera = null;
          const t = ctx.currentTime + 0.05;
          programa(t);
          rotaFiltro(t);
        }, 60);
      }

      // ---------- interface
      const css = `
.pulsogate-raiz{font:12px system-ui,sans-serif;color:#e6e8f2;display:flex;flex-direction:column;gap:6px;height:100%;overflow:auto}
.pulsogate-linha{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.pulsogate-raiz select{background:#272a3c;color:#e6e8f2;border:1px solid #3a3e58;border-radius:4px;padding:2px;font-size:11px}
.pulsogate-titulo{font-weight:700;color:#7dffb3;letter-spacing:.5px}
.pulsogate-grade{display:grid;grid-template-columns:repeat(16,1fr);gap:2px}
.pulsogate-passo{height:22px;background:#262a40;border-radius:3px;position:relative;cursor:pointer;overflow:hidden;border:1px solid #30344d}
.pulsogate-passo i{position:absolute;left:0;right:0;bottom:0;background:#4fd18b}
.pulsogate-passo.emenda i{background:#2f9e67}
.pulsogate-passo.emenda{border-left-color:#2f9e67}
.pulsogate-passo.agora{outline:2px solid #ffd166}
.pulsogate-passo:nth-child(4n+1){border-left:2px solid #4a4f72}
.pulsogate-ctl{display:grid;grid-template-columns:repeat(4,1fr);gap:4px 10px}
.pulsogate-p{display:grid;grid-template-columns:1fr auto;font-size:11px}
.pulsogate-p input{grid-column:1/3;width:100%;accent-color:#7dffb3;height:12px;margin:0}
.pulsogate-v{color:#aab;font-variant-numeric:tabular-nums}
.pulsogate-sec{font-size:11px;color:#8fd3ff;text-transform:uppercase;letter-spacing:.6px;margin-top:2px}
.pulsogate-dica{font-size:10px;color:#8a8fa8}`;
      let elPainel = null, rafId = 0, celulas = [];
      const sliders = {};

      function desenhaGrade() {
        if (!elPainel) return;
        const g = elPainel.querySelector('.pulsogate-grade'); if (!g) return;
        g.innerHTML = ''; celulas = [];
        const a = S.passos.split('').map(Number);
        a.forEach((v, i) => {
          const c = document.createElement('div'); c.className = 'pulsogate-passo' + (v === 2 ? ' emenda' : '');
          const b = document.createElement('i'); b.style.height = v ? S.niveis[i] + '%' : '0';
          c.appendChild(b);
          c.title = 'Passo ' + (i + 1) + (v ? ' — volume ' + S.niveis[i] + '%' : '');
          c.onmousedown = e => {
            e.preventDefault();
            const arr = S.passos.split('').map(Number);
            if (e.button === 2 || e.altKey) { if (arr[i]) S.niveis[i] = S.niveis[i] >= 100 ? 25 : S.niveis[i] + 25; }
            else if (e.shiftKey) arr[i] = arr[i] === 2 ? 0 : 2;
            else arr[i] = arr[i] ? 0 : 1;
            S.passos = arr.join(''); normaliza(S);
            desenhaGrade(); reprograma();
          };
          c.oncontextmenu = e => e.preventDefault();
          g.appendChild(c); celulas.push(c);
        });
      }
      function sincroniza() {
        if (!elPainel) return;
        for (const id in sliders) {
          const s = sliders[id];
          if (s.sel) s.sel.value = String(S[id]);
          else { s.input.value = String(s.para(S[id])); s.val.textContent = s.fmt(S[id]); }
        }
        const r = elPainel.querySelector('.pulsogate-ritmo'); if (r) r.value = String(S.ritmo);
        desenhaGrade();
      }
      function escolha(id, nome, ops, onde) {
        const box = document.createElement('label'); box.className = 'pulsogate-p';
        const t = document.createElement('span'); t.textContent = nome;
        const sel = document.createElement('select'); sel.style.gridColumn = '1/3';
        ops.forEach((o, i) => { const op = document.createElement('option'); op.value = String(i); op.textContent = o; sel.appendChild(op); });
        sel.onchange = () => { S[id] = +sel.value; reprograma(); };
        box.append(t, sel); onde.appendChild(box); sliders[id] = { sel };
      }
      function slider(id, nome, lo, hi, unid, onde, log) {
        const box = document.createElement('label'); box.className = 'pulsogate-p';
        const t = document.createElement('span'); t.textContent = nome;
        const val = document.createElement('span'); val.className = 'pulsogate-v';
        const input = document.createElement('input'); input.type = 'range'; input.min = '0'; input.max = '1000';
        const de = x => log ? lo * Math.pow(hi / lo, x / 1000) : lo + (hi - lo) * x / 1000;
        const para = v => Math.round(clamp(log ? Math.log(v / lo) / Math.log(hi / lo) : (v - lo) / (hi - lo), 0, 1) * 1000);
        const fmt = v => unid === 'Hz' ? (v >= 1000 ? (v / 1000).toFixed(1) + 'k' : Math.round(v)) + ' Hz' : Math.round(v) + ' ' + unid;
        input.oninput = () => { S[id] = Math.round(de(+input.value) * 10) / 10; val.textContent = fmt(S[id]); reprograma(); };
        box.append(t, val, input); onde.appendChild(box);
        sliders[id] = { input, val, para, fmt };
      }
      function cabecaDeLeitura() {
        if (!elPainel || !document.contains(elPainel)) { rafId = 0; return; }
        let atual = -1;
        if (tocando && t0 != null && !offline) {
          const ppq = (ctx.currentTime - t0) * bpm / 60;
          if (ppq >= 0) {
            const L = S.passos.length, q = VELOC_Q[clamp(S.rate | 0, 0, 4)];
            atual = Math.floor(ppq / q) % L;
          }
        }
        celulas.forEach((c, i) => c.classList.toggle('agora', i === atual));
        rafId = requestAnimationFrame(cabecaDeLeitura);
      }

      const inst = {
        entrada,
        inicio(tInicio) {
          t0 = tInicio || 0;
          bpm = (api && api.bpm && api.bpm()) || 120;
          tocando = true;
          configuraFiltro();
          const desde = Math.max(ctx.currentTime, Math.min(t0, ctx.currentTime + 0.5));
          programa(desde);
          rotaFiltro(desde);
        },
        // a DAW pode chamar ao parar: volta a deixar o som passar inteiro
        parar() {
          tocando = false;
          const t = ctx.currentTime;
          const livre = liberaDesde(gate.gain, t);
          gate.gain.setValueAtTime(gate.gain.value, livre);
          gate.gain.linearRampToValueAtTime(1, livre + 0.005);
          rotaFiltro(livre);
        },
        painel(el) {
          elPainel = el; el.innerHTML = '';
          const st = document.createElement('style'); st.textContent = css;
          const raiz = document.createElement('div'); raiz.className = 'pulsogate-raiz';
          const topo = document.createElement('div'); topo.className = 'pulsogate-linha';
          const tit = document.createElement('span'); tit.className = 'pulsogate-titulo'; tit.textContent = 'PULSO GATE';
          const rsel = document.createElement('select'); rsel.className = 'pulsogate-ritmo'; rsel.title = 'Ritmos de fábrica';
          let grupo = null, og = null;
          RITMOS.forEach((r, i) => {
            if (r[0] !== grupo) { grupo = r[0]; og = document.createElement('optgroup'); og.label = grupo; rsel.appendChild(og); }
            const o = document.createElement('option'); o.value = String(i); o.textContent = r[1]; og.appendChild(o);
          });
          rsel.onchange = () => inst.usarRitmo(+rsel.value);
          const tam = document.createElement('select'); tam.className = 'pulsogate-tam'; tam.title = 'Quantidade de passos';
          [8, 16, 32, 64].forEach(n => { const o = document.createElement('option'); o.value = String(n); o.textContent = n + ' passos'; tam.appendChild(o); });
          tam.value = String(S.passos.length);
          tam.onchange = () => {
            const n = +tam.value, s = S.passos;
            S.passos = s.length >= n ? s.slice(0, n) : (s.repeat(Math.ceil(n / s.length))).slice(0, n);
            S.niveis = S.niveis.concat(S.niveis, S.niveis, S.niveis).slice(0, n);
            normaliza(S); desenhaGrade(); reprograma();
          };
          topo.append(tit, rsel, tam);
          const grade = document.createElement('div'); grade.className = 'pulsogate-grade';
          const dica = document.createElement('div'); dica.className = 'pulsogate-dica';
          dica.textContent = 'Clique liga/desliga · Shift+clique emenda no passo anterior · botão direito muda o volume do passo';
          const ctl = document.createElement('div'); ctl.className = 'pulsogate-ctl';
          escolha('rate', 'Velocidade', VELOC, ctl);
          slider('attack', 'Ataque', 0, 200, 'ms', ctl);
          slider('decay', 'Decay', 5, 500, 'ms', ctl);
          slider('sustain', 'Sustain', 0, 100, '%', ctl);
          slider('release', 'Release', 1, 500, 'ms', ctl);
          slider('notelen', 'Duração da nota', 10, 100, '%', ctl);
          slider('curve', 'Curva', -100, 100, '%', ctl);
          slider('swing', 'Swing', 0, 100, '%', ctl);
          slider('mix', 'Mistura', 0, 100, '%', ctl);
          const fsec = document.createElement('div'); fsec.className = 'pulsogate-linha';
          const ft = document.createElement('span'); ft.className = 'pulsogate-sec'; ft.textContent = 'Filtro que anda';
          const fp = document.createElement('select'); fp.title = 'Filtros prontos';
          const o0 = document.createElement('option'); o0.value = '-1'; o0.textContent = 'Filtros prontos…'; fp.appendChild(o0);
          FILTROS.forEach((f, i) => { const o = document.createElement('option'); o.value = String(i); o.textContent = f[0]; fp.appendChild(o); });
          fp.onchange = () => { const i = +fp.value; if (i >= 0) inst.usarFiltro(i); fp.value = '-1'; };
          fsec.append(ft, fp);
          const fctl = document.createElement('div'); fctl.className = 'pulsogate-ctl';
          escolha('ftype', 'Tipo', TIPOS_F, fctl);
          escolha('fmotion', 'Movimento', MOV_F, fctl);
          escolha('fcurve', 'Curva', CURVA_F, fctl);
          escolha('fbars', 'Compassos', COMP_F.map(n => n + (n === 1 ? ' compasso' : ' compassos')), fctl);
          slider('ffrom', 'De', 20, 20000, 'Hz', fctl, true);
          slider('fto', 'Até', 20, 20000, 'Hz', fctl, true);
          slider('fres', 'Ressonância', 0, 100, '%', fctl);
          slider('fenv', 'Envelope', -100, 100, '%', fctl);
          raiz.append(topo, grade, dica, ctl, fsec, fctl);
          el.append(st, raiz);
          sincroniza();
          if (!rafId) rafId = requestAnimationFrame(cabecaDeLeitura);
        },
        usarRitmo(i) {
          i = clamp(i | 0, 0, RITMOS.length - 1);
          S.ritmo = i; S.passos = RITMOS[i][2]; S.niveis = null; normaliza(S);
          if (elPainel) { const t = elPainel.querySelector('.pulsogate-tam'); if (t) t.value = String(S.passos.length); }
          sincroniza(); reprograma();
        },
        usarFiltro(i) {
          const f = FILTROS[clamp(i | 0, 0, FILTROS.length - 1)];
          S.ftype = f[1]; S.fmotion = f[2]; S.fcurve = f[3]; S.fbars = COMP_F.indexOf(f[4]); S.ffrom = f[5]; S.fto = f[6]; S.fres = f[7]; S.fenv = f[8];
          sincroniza(); reprograma();
        },
        ritmos: RITMOS.map(r => ({ grupo: r[0], nome: r[1], passos: r[2] })),
        estado() { return JSON.parse(JSON.stringify(S)); },
        carregar(obj) {
          if (!obj) return;
          S = normaliza(Object.assign(padrao(), obj));
          configuraFiltro();
          sincroniza(); reprograma();
        },
        destruir() {
          if (espera) clearTimeout(espera);
          if (rafId) cancelAnimationFrame(rafId);
          rafId = 0; elPainel = null;
          for (const n of nos) { try { n.disconnect(); } catch (e) { /* ok */ } }
        }
      };
      configuraFiltro();
      return inst;
    }
  });
})();
