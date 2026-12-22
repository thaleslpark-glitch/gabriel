/* Key BPM Meter (JUCE/C++, C:\Projetos\Ableton\KeyBpmMeter) portado para o Estúdio do Gabriel.
   Entrou: BeatTracker (ataques em 3 bandas, autocorrelação por FFT, preferência 100-150 BPM) e KeyAnalyzer
   (cromagrama por picos + nota do baixo + perfis de Krumhansl), rodando sobre o clipe de áudio inteiro.
   Ficou de fora: medição ao vivo e o atraso de cada instrumento contra o grid do Ableton (precisa do Live). */
(function () {
  'use strict';

  const NOMES_PC = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const PERFIL_MAIOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  const PERFIL_MENOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

  function nomeTom(k) { return k < 0 ? '--' : NOMES_PC[k % 12] + (k < 12 ? ' maior' : ' menor'); }
  function camelot(k) {
    if (k < 0) return '';
    const maiorPc = k < 12 ? k : (k % 12 + 3) % 12;
    return (((maiorPc * 7) % 12 + 7) % 12 + 1) + (k < 12 ? 'B' : 'A');
  }

  function pearson(a, b) {
    let ma = 0, mb = 0;
    for (let i = 0; i < 12; i++) { ma += a[i]; mb += b[i]; }
    ma /= 12; mb /= 12;
    let num = 0, da = 0, db = 0;
    for (let i = 0; i < 12; i++) { const x = a[i] - ma, y = b[i] - mb; num += x * y; da += x * x; db += y * y; }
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

  // ------------------------------------------------------------------ FFT radix 2 (escrita à mão)
  const tabelas = {};
  function tabelaFFT(n) {
    if (tabelas[n]) return tabelas[n];
    const bits = Math.round(Math.log2(n)), rev = new Uint32Array(n);
    for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; }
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
          const c = t.cos[j * passo], s = t.sin[j * passo], a = i + j, b = a + meio;
          const tr = re[b] * c + im[b] * s, ti = im[b] * c - re[b] * s;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        }
      }
    }
  }

  // biquads no formato do juce::IIRCoefficients
  function biquad(tipo, sr, f, q) {
    q = q || Math.SQRT1_2;
    f = Math.min(f, sr * 0.45);
    if (tipo === 'pb') {
      const n = 1 / Math.tan(Math.PI * f / sr), n2 = n * n, c1 = 1 / (1 + n / q + n2);
      return { b0: c1, b1: 2 * c1, b2: c1, a1: c1 * 2 * (1 - n2), a2: c1 * (1 - n / q + n2), x1: 0, x2: 0, y1: 0, y2: 0 };
    }
    const n = Math.tan(Math.PI * f / sr), n2 = n * n, c1 = 1 / (1 + n / q + n2);
    return { b0: c1, b1: -2 * c1, b2: c1, a1: c1 * 2 * (n2 - 1), a2: c1 * (1 - n / q + n2), x1: 0, x2: 0, y1: 0, y2: 0 };
  }
  function filtrar(f, x) {
    const y = f.b0 * x + f.b1 * f.x1 + f.b2 * f.x2 - f.a1 * f.y1 - f.a2 * f.y2;
    f.x2 = f.x1; f.x1 = x; f.y2 = f.y1; f.y1 = y;
    return y;
  }
  function percentil(v, p) {
    if (!v.length) return 0;
    const s = Float64Array.from(v).sort();
    return s[Math.max(0, Math.min(s.length - 1, Math.floor(p * (s.length - 1))))];
  }
  function mono(canais, n) {
    const m = new Float32Array(n), k = canais.length;
    for (let c = 0; c < k; c++) { const x = canais[c]; for (let i = 0; i < n; i++) m[i] += x[i] / k; }
    return m;
  }
  const pausa = () => new Promise((ok) => setTimeout(ok, 0));

  // ------------------------------------------------------------------ KeyAnalyzer (clipe inteiro)
  async function analisarTom(canais, sr, progresso) {
    const total = Math.min(canais[0].length, Math.floor(sr * 300));   // até 5 minutos
    const x = mono(canais, total);
    const dec = Math.max(1, Math.round(sr / 12000)), rate = sr / dec;
    const corte = Math.min(5000, rate * 0.42);
    const lp1 = biquad('pb', sr, corte, 0.54), lp2 = biquad('pb', sr, corte, 1.31);
    const d = new Float64Array(Math.floor((total - 1) / dec) + 1);
    let n = 0;
    for (let i = 0; i < total; i++) { const y = filtrar(lp2, filtrar(lp1, x[i])); if (i % dec === 0) d[n++] = y; }

    const N = 8192, hop = 1024, half = N / 2, binHz = rate / N;
    const win = new Float64Array(N);
    for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
    const re = new Float64Array(N), im = new Float64Array(N), mag = new Float64Array(half);
    const longo = new Float64Array(12), raiz = new Float64Array(12);
    const kMin = Math.max(2, Math.floor(40 / binHz)), kMax = Math.min(half - 2, Math.floor(4500 / binHz));
    const fMin = Math.max(2, Math.floor(30 / binHz)), fMax = Math.min(half - 2, Math.floor(1200 / binHz));
    let segundos = 0, quadros = 0;
    const ultimo = Math.max(0, n - N);

    for (let st = 0; st <= ultimo; st += hop) {
      if (++quadros % 200 === 0) { if (progresso) progresso(st / Math.max(1, ultimo)); await pausa(); }
      let soma = 0;
      re.fill(0); im.fill(0);
      for (let i = 0; i < N && st + i < n; i++) { const v = d[st + i]; soma += v * v; re[i] = v * win[i]; }
      const rms = Math.sqrt(soma / N);
      if (20 * Math.log10(rms + 1e-12) < -60) continue;   // silêncio
      fft(re, im);
      let maxMag = 0;
      for (let k = 0; k < half; k++) { mag[k] = Math.sqrt(re[k] * re[k] + im[k] * im[k]); if (mag[k] > maxMag) maxMag = mag[k]; }

      // cromagrama por picos espectrais (40 Hz .. 4,5 kHz)
      const quadro = new Float64Array(12), lim = maxMag * 0.01;
      for (let k = kMin; k <= kMax; k++) {
        const a = mag[k - 1], b = mag[k], c = mag[k + 1];
        if (b <= lim || b <= a || b < c) continue;
        const la = Math.log(a + 1e-12), lb = Math.log(b + 1e-12), lc = Math.log(c + 1e-12), den = la - 2 * lb + lc;
        const p = den !== 0 ? 0.5 * (la - lc) / den : 0;
        const f = (k + Math.max(-0.5, Math.min(0.5, p))) * binHz;
        const midi = 69 + 12 * Math.log2(f / 440), perto = Math.round(midi);
        quadro[((perto % 12) + 12) % 12] += Math.sqrt(b) * Math.cos(Math.abs(midi - perto) * Math.PI) * (f > 800 ? 800 / f : 1);
      }
      // nota fundamental: o pico mais grave que seja forte
      let localMax = 0;
      for (let k = fMin; k <= fMax; k++) if (mag[k] > localMax) localMax = mag[k];
      if (localMax > maxMag * 0.05) {
        for (let k = fMin; k <= fMax; k++) {
          const a = mag[k - 1], b = mag[k], c = mag[k + 1];
          if (b < localMax * 0.3 || b <= a || b < c) continue;
          const la = Math.log(a + 1e-12), lb = Math.log(b + 1e-12), lc = Math.log(c + 1e-12), den = la - 2 * lb + lc;
          const p = den !== 0 ? 0.5 * (la - lc) / den : 0;
          const f = (k + Math.max(-0.5, Math.min(0.5, p))) * binHz;
          raiz[((Math.round(69 + 12 * Math.log2(f / 440)) % 12) + 12) % 12] += rms;
          break;
        }
      }
      let fs = 0;
      for (const v of quadro) fs += v;
      if (fs > 0) {
        for (let i = 0; i < 12; i++) longo[i] += quadro[i] / fs * rms;   // trechos mais altos pesam mais
        segundos += hop / rate;
      }
    }
    const norm = (v) => { const m = Math.max(...v); return Array.from(v, (x) => (m > 0 ? x / m : 0)); };
    const croma = norm(longo), raizes = norm(raiz);
    const e = estimarTom(croma.map((c, i) => c + 0.6 * raizes[i]));
    return { tom: e.tom, conf: Math.max(0, e.corr), croma, segundos };
  }

  // ------------------------------------------------------------------ BeatTracker (clipe inteiro)
  // função de ataque por banda, 1 ponto por ms (graves < 150 Hz, médios 600 Hz-4 kHz, agudos > 7 kHz)
  async function funcoesDeAtaque(x, sr) {
    const f = [
      [biquad('pb', sr, 150), biquad('pb', sr, 150), biquad('pb', sr, 150)],
      [biquad('pa', sr, 600), biquad('pa', sr, 600), biquad('pb', sr, 4000)],
      [biquad('pa', sr, 7000), biquad('pa', sr, 7000), biquad('pa', sr, 7000)]
    ];
    const porMs = sr / 1000, totalMs = Math.floor(x.length / porMs);
    const ataque = [0, 1, 2].map(() => new Float32Array(totalMs)), logEnv = [0, 1, 2].map(() => new Float32Array(totalMs).fill(-5));
    const pico = [0, 0, 0], env = [0, 0, 0], coef = Math.exp(-1 / 25);
    let fase = 0, ms = 0;
    for (let i = 0; i < x.length && ms < totalMs; i++) {
      for (let b = 0; b < 3; b++) {
        const y = filtrar(f[b][2], filtrar(f[b][1], filtrar(f[b][0], x[i])));
        const a = Math.abs(y);
        if (a > pico[b]) pico[b] = a;
      }
      fase += 1;
      if (fase < porMs) continue;
      fase -= porMs;
      for (let b = 0; b < 3; b++) {
        env[b] = Math.max(pico[b], env[b] * coef);
        logEnv[b][ms] = Math.log10(env[b] + 1e-5);
        const ant = ms >= 3 ? Math.pow(10, logEnv[b][ms - 3]) - 1e-5 : 0;
        ataque[b][ms] = ms >= 3 ? Math.max(0, env[b] - ant) : 0;
        pico[b] = 0;
      }
      ms++;
      if (ms % 20000 === 0) await pausa();
    }
    return { ataque, logEnv, totalMs };
  }

  // uma janela (até 8 s): devolve { bpm, conf } ou null — igual ao BeatTracker::analyse
  function analisarJanela(F, n0, W) {
    const c = new Float64Array(W), peso = [1, 0.8, 0.5];
    for (let b = 0; b < 3; b++) {
      const ob = F.ataque[b].slice(n0, n0 + W), lv = F.logEnv[b].slice(n0, n0 + W);
      const forte = percentil(lv, 0.98);
      if (forte < -2.5) continue;   // banda em silêncio
      for (let i = 0; i < W; i++) ob[i] *= Math.max(0, Math.min(1, (lv[i] - (forte - 0.6)) / 0.3));
      const pk = percentil(ob, 0.995);
      if (pk > 0) for (let i = 0; i < W; i++) c[i] += ob[i] / pk * peso[b];
    }
    // suaviza (gaussiana). O original usa sigma 4 ms; aqui 16 ms, porque o batimento entre notas de um
    // acorde parado faz o envelope tremer a cada ~20 ms e a autocorrelação virava um pente que puxava o BPM
    // (ex.: 124,5 em vez de 128). Suavizar alarga o pico mas não o desloca.
    const SIG = 16, R = 3 * SIG, ker = [];
    for (let i = -R; i <= R; i++) ker.push(Math.exp(-0.5 * i * i / (SIG * SIG)));
    const sm = new Float64Array(W);
    for (let i = 0; i < W; i++) {
      let acc = 0, ws = 0;
      for (let j = -R; j <= R; j++) if (i + j >= 0 && i + j < W) { acc += c[i + j] * ker[j + R]; ws += ker[j + R]; }
      sm[i] = acc / ws;
    }
    // autocorrelação por FFT
    const N = 16384, re = new Float64Array(N), im = new Float64Array(N);
    let media = 0;
    for (let i = 0; i < W; i++) media += sm[i];
    media /= W;
    for (let i = 0; i < W; i++) re[i] = sm[i] - media;
    fft(re, im);
    for (let k = 0; k < N; k++) { re[k] = re[k] * re[k] + im[k] * im[k]; im[k] = 0; }
    fft(re, im);   // espectro de potência é real e simétrico: a FFT direta dá a autocorrelação (x N)
    const acf0 = re[0];
    if (acf0 <= 0) return null;
    const acf = (lag) => {
      const i = Math.floor(lag);
      if (i < 0 || i + 1 >= W) return 0;
      const t = lag - i;
      return (re[i] * (1 - t) + re[i + 1] * t) / acf0;
    };
    // período: pico da autocorrelação (+ o dobro), com preferência por 100-150 BPM
    let melhorLag = -1, melhor = -1;
    for (let lag = 300; lag <= 1100; lag++) {
      let s = acf(lag);
      if (2 * lag < W - 500) s += 0.5 * acf(2 * lag);
      const oit = Math.log2(60000 / lag / 125);
      s *= Math.exp(-0.5 * (oit / 0.6) * (oit / 0.6));
      if (s > melhor) { melhor = s; melhorLag = lag; }
    }
    if (melhorLag < 0) return null;
    const refinar = (centro, raio) => {
      let bi = Math.round(centro), bv = -1e9;
      for (let i = Math.round(centro) - raio; i <= Math.round(centro) + raio; i++)
        if (i > 0 && i + 1 < W && re[i] > bv) { bv = re[i]; bi = i; }
      const a = re[bi - 1], b = re[bi], d = re[bi + 1], den = a - 2 * b + d;
      return bi + (Math.abs(den) > 1e-12 ? Math.max(-0.5, Math.min(0.5, 0.5 * (a - d) / den)) : 0);
    };
    let periodo = refinar(melhorLag, 2);
    for (let mult = 8; mult >= 2; mult--) {   // precisão: mede no maior múltiplo que cabe na janela
      if (mult * periodo < W - 1000) { periodo = refinar(mult * periodo, mult + 2) / mult; break; }
    }
    return { bpm: 60000 / periodo, conf: Math.max(0, Math.min(1, acf(periodo) / 0.4)) };
  }

  async function analisarBpm(canais, sr, progresso) {
    const total = Math.min(canais[0].length, Math.floor(sr * 300));
    const F = await funcoesDeAtaque(mono(canais, total), sr);
    if (F.totalMs < 3000) return null;   // menos de 3 s: curto demais
    const W = Math.min(8000, F.totalMs), est = [];
    for (let n0 = 0; n0 + W <= F.totalMs; n0 += 1000) {
      const r = analisarJanela(F, n0, W);
      if (r) est.push(r);
      if (est.length % 20 === 0) { if (progresso) progresso(n0 / F.totalMs); await pausa(); }
    }
    if (!est.length) return null;
    // mediana das janelas; confiança = janelas que concordam (4%) x confiança delas
    const med = percentil(est.map((e) => e.bpm), 0.5);
    const juntos = est.filter((e) => Math.abs(e.bpm - med) / med <= 0.04);
    const bpm = percentil(juntos.map((e) => e.bpm), 0.5);
    const conf = percentil(juntos.map((e) => e.conf), 0.5) * juntos.length / est.length;
    return { bpm, conf };
  }

  async function analisarBuffer(ab, progresso) {
    const canais = [];
    for (let c = 0; c < ab.numberOfChannels; c++) canais.push(ab.getChannelData(c));
    const tom = await analisarTom(canais, ab.sampleRate, (p) => progresso && progresso(p * 0.5));
    const batida = await analisarBpm(canais, ab.sampleRate, (p) => progresso && progresso(0.5 + p * 0.5));
    return {
      bpm: batida ? Math.round(batida.bpm * 10) / 10 : 0, confBpm: batida ? batida.conf : 0,
      tom: tom.tom, nomeTom: nomeTom(tom.tom), camelot: camelot(tom.tom), confTom: tom.conf, croma: tom.croma,
      segundos: Math.round(ab.duration * 10) / 10
    };
  }

  // ------------------------------------------------------------------ o plugin
  (window.PLUGINS = window.PLUGINS || []).push({
    id: 'keybpm',
    nome: 'Key BPM Meter',
    tipo: 'ferramenta',
    versao: '1.0-web',
    descricao: 'Ouve o clipe de áudio selecionado e diz o BPM e o tom (com o código Camelot).',
    _analise: { analisarTom, analisarBpm, analisarBuffer, camelot, nomeTom },

    criar(ctx, saida, api) {
      api = api || {};
      let resultado = null, ocupado = false, desenhar = null;

      function painel(el) {
        el.innerHTML = `
<style>
.keybpm-r{font:12px system-ui,sans-serif;color:#e8e8f0;padding:10px;display:flex;flex-direction:column;gap:8px;height:100%;box-sizing:border-box}
.keybpm-r button{background:#34385a;color:#e8e8f0;border:1px solid #4a4f78;border-radius:5px;font-size:12px;padding:5px 10px;cursor:pointer}
.keybpm-r button:disabled{opacity:.45;cursor:default}
.keybpm-cx{display:flex;gap:10px}
.keybpm-c{flex:1;background:#262838;border:1px solid #3a3d55;border-radius:8px;padding:8px;text-align:center}
.keybpm-c .v{font-size:34px;font-weight:700;line-height:1.1}
.keybpm-c .cam{color:#ffb347}
.keybpm-c .s{color:#8a90a8;font-size:11px}
.keybpm-barra{height:6px;background:#1b1d2a;border-radius:3px;margin-top:4px;overflow:hidden}
.keybpm-barra i{display:block;height:100%;background:#7fd1ff}
.keybpm-croma{display:flex;gap:3px;align-items:flex-end;height:60px}
.keybpm-croma div{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%;font-size:10px;color:#8a90a8}
.keybpm-croma div i{display:block;width:100%;background:#5a6bb0;border-radius:2px 2px 0 0}
.keybpm-st{color:#8a90a8;font-size:11px;min-height:14px}
</style>
<div class="keybpm-r">
  <div style="display:flex;gap:8px;align-items:center">
    <button data-a="analisar">Analisar clipe selecionado</button>
    <button data-a="usar">Usar este tom no projeto</button>
  </div>
  <div class="keybpm-st"></div>
  <div class="keybpm-cx">
    <div class="keybpm-c"><div class="s">BPM</div><div class="v" data-v="bpm">--</div><div class="s" data-v="cb"></div><div class="keybpm-barra"><i data-b="bpm"></i></div></div>
    <div class="keybpm-c"><div class="s">Tom</div><div class="v"><span data-v="tom">--</span> <span class="cam" data-v="cam"></span></div><div class="s" data-v="ct"></div><div class="keybpm-barra"><i data-b="tom"></i></div></div>
  </div>
  <div class="s" style="color:#8a90a8;font-size:11px">Notas que mais aparecem</div>
  <div class="keybpm-croma"></div>
</div>`;
        const st = el.querySelector('.keybpm-st'), croma = el.querySelector('.keybpm-croma');
        const bA = el.querySelector('[data-a="analisar"]'), bU = el.querySelector('[data-a="usar"]');
        const $ = (k) => el.querySelector(`[data-v="${k}"]`);

        bA.onclick = () => {
          if (ocupado) return;
          const ab = api.audioDoClipe ? api.audioDoClipe() : null;
          if (!ab) { st.textContent = 'Selecione um clipe de áudio primeiro.'; if (api.avisar) api.avisar('Selecione um clipe de áudio primeiro.'); return; }
          ocupado = true; resultado = null;
          mostrar('Analisando... 0%');
          analisarBuffer(ab, (p) => { if (st.isConnected) st.textContent = 'Analisando... ' + Math.round(p * 100) + '%'; })
            .then((r) => { resultado = r; ocupado = false; mostrar(); })
            .catch(() => { ocupado = false; mostrar('Não consegui analisar este clipe.'); });
        };
        bU.onclick = () => {
          if (!resultado || !resultado.camelot) return;
          if (api.definirTom) api.definirTom(resultado.camelot);
          mostrar();
        };

        function mostrar(msg) {
          const r = resultado;
          bA.disabled = ocupado;
          bU.disabled = !r || !r.camelot || ocupado;
          const tomAtual = api.tom ? api.tom() : null;
          st.textContent = msg || (r ? `Clipe de ${r.segundos} s analisado.` + (tomAtual ? ` Tom do projeto agora: ${tomAtual}.` : '')
            : 'Selecione um clipe de áudio e clique em Analisar.');
          $('bpm').textContent = r && r.bpm ? String(Math.round(r.bpm)) : '--';
          $('cb').textContent = r ? (r.bpm ? `medido ${r.bpm.toFixed(1).replace('.', ',')} · confiança ${Math.round(r.confBpm * 100)}%` : 'curto demais para o BPM (mín. 3 s)') : '';
          $('tom').textContent = r && r.tom >= 0 ? r.nomeTom : '--';
          $('cam').textContent = r && r.camelot ? r.camelot : '';
          $('ct').textContent = r && r.tom >= 0 ? `confiança ${Math.round(r.confTom * 100)}%` : '';
          el.querySelector('[data-b="bpm"]').style.width = (r ? Math.round(r.confBpm * 100) : 0) + '%';
          el.querySelector('[data-b="tom"]').style.width = (r ? Math.round(r.confTom * 100) : 0) + '%';
          croma.innerHTML = NOMES_PC.map((n, i) => `<div><i style="height:${r ? Math.round(r.croma[i] * 44) : 0}px"></i>${n}</div>`).join('');
        }
        desenhar = mostrar;
        mostrar();
      }

      return {
        painel,
        estado() { return { resultado }; },
        carregar(obj) { resultado = obj && obj.resultado ? obj.resultado : null; if (desenhar) desenhar(); },
        destruir() { desenhar = null; }
      };
    }
  });
})();
