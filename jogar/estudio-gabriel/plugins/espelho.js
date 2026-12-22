// Espelho de Referência (web) — porta do VST3 EspelhoReferencia (JUCE, dez/2026): as medidas do Analysis.cpp
// (LUFS integrado e curto do BS.1770-4 com filtro K, largura estéreo, correlação, espectro em 60 faixas de 1/6 de
// oitava e equilíbrio por oitava) e a comparação em frases simples. Ficou de fora: o A/B tocando a referência no
// mesmo ponto da música, o ajuste de volume (trim/match) e a média "últimos 3 segundos" (aqui mede o arquivo inteiro).
(function () {
  'use strict';

  const PI = Math.PI;

  // ------------------------------------------------------------ filtro K (BS.1770, mesmas constantes do libebur128)
  function biquad() { return { b0: 1, b1: 0, b2: 0, a1: 0, a2: 0, z1: 0, z2: 0 }; }
  function kWeighting(sr) {
    const shelf = biquad(), hp = biquad();
    let f0 = 1681.974450955533, G = 3.999843853973347, Q = 0.7071752369554196;
    let K = Math.tan(PI * f0 / sr);
    const Vh = Math.pow(10, G / 20), Vb = Math.pow(Vh, 0.4996667741545416);
    let a0 = 1 + K / Q + K * K;
    shelf.b0 = (Vh + Vb * K / Q + K * K) / a0; shelf.b1 = 2 * (K * K - Vh) / a0; shelf.b2 = (Vh - Vb * K / Q + K * K) / a0;
    shelf.a1 = 2 * (K * K - 1) / a0; shelf.a2 = (1 - K / Q + K * K) / a0;
    f0 = 38.13547087602444; Q = 0.5003270373238773;
    K = Math.tan(PI * f0 / sr); a0 = 1 + K / Q + K * K;
    hp.b0 = 1; hp.b1 = -2; hp.b2 = 1; hp.a1 = 2 * (K * K - 1) / a0; hp.a2 = (1 - K / Q + K * K) / a0;
    return { shelf, hp };
  }
  function runBq(f, x) { const y = f.b0 * x + f.z1; f.z1 = f.b1 * x - f.a1 * y + f.z2; f.z2 = f.b2 * x - f.a2 * y; return y; }
  const runK = (k, x) => runBq(k.hp, runBq(k.shelf, x));

  const toLufs = ms => ms > 0 ? -0.691 + 10 * Math.log10(ms) : -Infinity;
  function meanK(b, from, to) { let s = 0; for (let i = from; i < to; i++) s += b[i].k; return to > from ? s / (to - from) : 0; }
  function integratedLufs(b) {
    if (b.length < 4) return -Infinity;
    const z = []; for (let i = 4; i <= b.length; i++) z.push(meanK(b, i - 4, i));
    const absGate = Math.pow(10, (-70 + 0.691) / 10);
    let s = 0, n = 0; for (const v of z) if (v > absGate) { s += v; n++; }
    if (!n) return -Infinity;
    const relGate = (s / n) * Math.pow(10, -1);
    let s2 = 0, n2 = 0; for (const v of z) if (v > absGate && v > relGate) { s2 += v; n2++; }
    return n2 ? toLufs(s2 / n2) : -Infinity;
  }
  function widthPercent(b) {
    let m = 0, s = 0; for (const x of b) { m += x.mid; s += x.side; }
    if (m + s <= 1e-12) return 0; if (m <= 1e-12) return 200;
    return Math.min(200, Math.max(0, 100 * s / m));
  }
  function correlation(b) {
    let lr = 0, ll = 0, rr = 0; for (const x of b) { lr += x.lr; ll += x.ll; rr += x.rr; }
    return ll > 1e-12 && rr > 1e-12 ? Math.min(1, Math.max(-1, lr / Math.sqrt(ll * rr))) : 1;
  }

  // ------------------------------------------------------------ espectro (60 faixas de 1/6 de oitava, 10 oitavas)
  const NUM_BANDS = 60, NUM_OCT = 10, FFT_N = 8192, HOP = FFT_N / 2;
  const bandHz = b => 20 * Math.pow(2, b / 6);
  const OCT_HZ = [31.5, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
  // nome de cada oitava, como o original, com artigo e gênero para a frase
  const OCT_NOME = [['sub-grave', 'o'], ['grave', 'o'], ['grave alto', 'o'], ['médio-grave', 'o'], ['médio', 'o'],
    ['médio', 'o'], ['médio-agudo', 'o'], ['presença', 'a'], ['brilho', 'o'], ['ar', 'o']];

  const fftCache = {};
  function fftPrep(n) {
    if (fftCache[n]) return fftCache[n];
    const rev = new Uint32Array(n), bits = Math.log2(n) | 0;
    for (let i = 0; i < n; i++) { let r = 0, x = i; for (let b = 0; b < bits; b++) { r = (r << 1) | (x & 1); x >>= 1; } rev[i] = r; }
    const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2);
    for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * PI * i / n); sin[i] = -Math.sin(2 * PI * i / n); }
    return (fftCache[n] = { rev, cos, sin, re: new Float64Array(n), im: new Float64Array(n) });
  }
  function fftMag(x, n, out) {
    const P = fftPrep(n), re = P.re, im = P.im;
    for (let i = 0; i < n; i++) { re[P.rev[i]] = x[i]; im[P.rev[i]] = 0; }
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1, step = n / size;
      for (let s = 0; s < n; s += size) for (let j = 0, t = 0; j < half; j++, t += step) {
        const a = s + j, b = a + half, c = P.cos[t], d = P.sin[t];
        const tr = re[b] * c - im[b] * d, ti = re[b] * d + im[b] * c;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
      }
    }
    for (let k = 0; k <= n / 2; k++) out[k] = Math.hypot(re[k], im[k]);
    return out;
  }

  function spectrum(sr) {
    const win = new Float64Array(FFT_N);
    for (let i = 0; i < FFT_N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * PI * i / FFT_N);
    const binBand = new Int16Array(FFT_N / 2 + 1).fill(-1), binOct = new Int16Array(FFT_N / 2 + 1).fill(-1);
    for (let k = 1; k <= FFT_N / 2; k++) {
      const f = k * sr / FFT_N;
      const b = Math.floor(6 * Math.log2(f / 20) + 0.5); if (b >= 0 && b < NUM_BANDS) binBand[k] = b;
      const o = Math.floor(Math.log2(f / 31.5) + 0.5); if (o >= 0 && o < NUM_OCT && f < 22000) binOct[k] = o;
    }
    const nearest = []; for (let b = 0; b < NUM_BANDS; b++) nearest.push(Math.min(FFT_N / 2, Math.max(1, Math.round(bandHz(b) * FFT_N / sr))));
    const work = new Float64Array(FFT_N), mag = new Float64Array(FFT_N / 2 + 1);
    const sumBands = new Float64Array(NUM_BANDS), sumOct = new Float64Array(NUM_OCT);
    const norm = 4 / (FFT_N * FFT_N);
    let frames = 0;
    return {
      frame(buf, off) {     // FFT_N amostras de buf a partir de off
        for (let i = 0; i < FFT_N; i++) work[i] = buf[off + i] * win[i];
        fftMag(work, FFT_N, mag);
        const bs = new Float64Array(NUM_BANDS), bc = new Int32Array(NUM_BANDS), oc = new Float64Array(NUM_OCT);
        for (let k = 1; k <= FFT_N / 2; k++) {
          const p = mag[k] * mag[k] * norm;
          if (binBand[k] >= 0) { bs[binBand[k]] += p; bc[binBand[k]]++; }
          if (binOct[k] >= 0) oc[binOct[k]] += p;
        }
        for (let b = 0; b < NUM_BANDS; b++) sumBands[b] += bc[b] ? bs[b] / bc[b] : mag[nearest[b]] * mag[nearest[b]] * norm;
        for (let o = 0; o < NUM_OCT; o++) sumOct[o] += oc[o];
        frames++;
      },
      result() {
        return { frames, bands: Array.from(sumBands, v => frames ? v / frames : 0), octaves: Array.from(sumOct, v => frames ? v / frames : 0) };
      }
    };
  }

  const pausa = () => new Promise(r => setTimeout(r, 0));

  // Perfil de um AudioBuffer (os primeiros 8 minutos), como o makeProfile do original.
  async function medir(buffer, progresso, cancelado) {
    const sr = buffer.sampleRate, n = Math.min(buffer.length, Math.round(480 * sr));
    const L = buffer.getChannelData(0), R = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : L;
    const kL = kWeighting(sr), kR = kWeighting(sr);
    const blockLen = Math.max(1, Math.round(sr * 0.1));
    const blocks = [];
    let acc = { k: 0, mid: 0, side: 0, lr: 0, ll: 0, rr: 0 }, count = 0;
    const spec = spectrum(sr), mono = new Float64Array(n);
    const passo = Math.max(blockLen, Math.round(sr * 2));
    for (let start = 0; start < n; start += passo) {
      if (cancelado && cancelado()) return null;
      if (progresso) progresso(0.6 * start / n);
      await pausa();
      const end = Math.min(n, start + passo);
      for (let i = start; i < end; i++) {
        const l = L[i], r = R[i];
        mono[i] = 0.5 * (l + r);
        const a = runK(kL, l), b = runK(kR, r);
        acc.k += a * a + b * b;
        const m = 0.5 * (l + r), s = 0.5 * (l - r);
        acc.mid += m * m; acc.side += s * s; acc.lr += l * r; acc.ll += l * l; acc.rr += r * r;
        if (++count >= blockLen) {
          const inv = 1 / count;
          blocks.push({ k: acc.k * inv, mid: acc.mid * inv, side: acc.side * inv, lr: acc.lr * inv, ll: acc.ll * inv, rr: acc.rr * inv });
          acc = { k: 0, mid: 0, side: 0, lr: 0, ll: 0, rr: 0 }; count = 0;
        }
      }
    }
    for (let off = 0, q = 0; off + FFT_N <= n; off += HOP, q++) {
      if ((q & 63) === 0) { if (cancelado && cancelado()) return null; if (progresso) progresso(0.6 + 0.4 * off / n); await pausa(); }
      spec.frame(mono, off);
    }
    const sp = spec.result();
    // LUFS curto (3 s) a cada 100 ms; guarda o maior
    let mk = 0, run = 0;
    for (let i = 0; i < blocks.length; i++) {
      run += blocks[i].k; if (i >= 30) run -= blocks[i - 30].k;
      if (i >= 29) mk = Math.max(mk, run / 30);
    }
    const p = {
      valid: sp.frames > 0 && blocks.length > 0,
      seconds: buffer.length / sr,
      integrated: integratedLufs(blocks),
      maxShortTerm: blocks.length >= 30 ? toLufs(mk) : toLufs(meanK(blocks, 0, blocks.length)),
      width: widthPercent(blocks),
      corr: correlation(blocks),
      bands: sp.bands, octaves: sp.octaves
    };
    if (progresso) progresso(1);
    return p;
  }

  // Equilíbrio tonal: dB de cada oitava em relação à energia total (não depende do volume).
  function balance(o) {
    const t = o.reduce((a, b) => a + b, 0);
    return o.map(v => t > 0 ? 10 * Math.log10(Math.max(v, 1e-20) / t) : -200);
  }

  const num = (v, d = 1) => isFinite(v) ? v.toFixed(d).replace('.', ',').replace(/^-/, '−') : '--';
  const hzTxt = hz => hz >= 1000 ? num(hz / 1000, 0) + ' kHz' : (hz === 31.5 ? '31,5' : num(hz, 0)) + ' Hz';

  // Comparação: minha música (mine) contra a referência (ref), com frases em português simples.
  function comparar(ref, mine, tol = 1.5) {
    const c = { ready: false, octaveDiff: [], loudnessDiff: 0, widthDiff: 0, lines: [] };
    if (!ref || !mine || !ref.valid || !mine.valid || !isFinite(ref.integrated) || !isFinite(mine.integrated)) return c;
    c.ready = true;
    const br = balance(ref.octaves), bm = balance(mine.octaves);
    c.octaveDiff = bm.map((v, i) => v - br[i]);
    const ordem = c.octaveDiff.map((_, i) => i).sort((a, b) => Math.abs(c.octaveDiff[b]) - Math.abs(c.octaveDiff[a]));
    let ditas = 0;
    for (const o of ordem) {
      const d = c.octaveDiff[o];
      if (Math.abs(d) < tol || ditas >= 4) break;
      if (o === NUM_OCT - 1 && Math.abs(d) < 2 * tol) continue;   // 16 kHz tem pouca energia: só se a diferença for grande
      const [nome, g] = OCT_NOME[o];
      const seu = g === 'a' ? 'Sua' : 'Seu', alto = d > 0 ? (g === 'a' ? 'mais alta' : 'mais alto') : (g === 'a' ? 'mais baixa' : 'mais baixo');
      c.lines.push({ tipo: 'oitava', texto: seu + ' ' + nome + ' (' + hzTxt(OCT_HZ[o]) + ') está ' + num(Math.abs(d)) + ' dB ' + alto +
        ' que na referência: ' + (d > 0 ? 'abaixe' : 'suba') + ' uns ' + num(Math.abs(d)) + ' dB.' });
      ditas++;
    }
    if (!ditas) c.lines.push({ tipo: 'ok', texto: 'Graves, médios e agudos estão parecidos com a referência (tudo dentro de ±' + num(tol) + ' dB).' });
    c.loudnessDiff = mine.integrated - ref.integrated;
    if (Math.abs(c.loudnessDiff) >= 1)
      c.lines.push({ tipo: 'volume', texto: 'Sua música está ' + num(Math.abs(c.loudnessDiff)) + ' dB ' + (c.loudnessDiff < 0 ? 'mais baixa' : 'mais alta') +
        ' que a referência (' + num(mine.integrated) + ' contra ' + num(ref.integrated) + ' LUFS).' });
    else c.lines.push({ tipo: 'ok', texto: 'O volume está igual ao da referência (diferença menor que 1 dB).' });
    c.widthDiff = mine.width - ref.width;
    if (Math.abs(c.widthDiff) >= 10)
      c.lines.push({ tipo: 'largura', texto: 'Sua música está mais ' + (c.widthDiff < 0 ? 'fechada (mais perto do mono)' : 'aberta nos lados') +
        ' que a referência (largura ' + num(mine.width, 0) + '% contra ' + num(ref.width, 0) + '%).' });
    if (mine.corr < 0)
      c.lines.push({ tipo: 'fase', texto: 'Correlação negativa (' + num(mine.corr, 2) + '): parte do som pode sumir no celular ou em mono. Confira a fase do estéreo.' });
    return c;
  }

  // curva em dB, inclinada +3 dB/oitava e centrada na própria média de 60 Hz a 8 kHz (como no editor original)
  function curva(b) {
    let mean = 0, n = 0;
    const r = b.map((v, i) => { const hz = bandHz(i), y = 10 * Math.log10(Math.max(v, 1e-16)) + 3 * Math.log2(hz / 1000); if (hz >= 60 && hz <= 8000) { mean += y; n++; } return y; });
    return r.map(v => v - mean / n);
  }

  const COR = { minha: '#f0997b', ref: '#8fd3ff', buraco: '#141622', painel: '#262a3a', linha: '#3c4157', texto: '#e8eaef', dim: '#9aa0b4' };

  (window.PLUGINS = window.PLUGINS || []).push({
    id: 'espelho',
    nome: 'Espelho de Referência',
    tipo: 'ferramenta',
    versao: '1.0-web',
    descricao: 'Compara sua música com uma referência: volume, graves, médios, agudos e largura do estéreo.',
    _teste: { medir, comparar, balance, kWeighting, runK, integratedLufs },
    criar(ctx, saida, api) {
      api = api || {};
      const lado = { minha: { perfil: null, nome: '', lendo: false, prog: 0 }, ref: { perfil: null, nome: '', lendo: false, prog: 0 } };
      let el = null, cmp = null, vivo = true;

      async function decodificar(file) {
        const dados = await file.arrayBuffer();
        const c = ctx && typeof ctx.decodeAudioData === 'function' ? ctx : new OfflineAudioContext(2, 1, 44100);
        return await new Promise((ok, erro) => { const p = c.decodeAudioData(dados, ok, erro); if (p && p.then) p.then(ok, erro); });
      }

      async function carregarLado(qual, buffer, nome) {
        const s = lado[qual];
        s.lendo = true; s.prog = 0; s.nome = nome; s.perfil = null; desenhar();
        try {
          s.perfil = await medir(buffer, p => { s.prog = p; const b = el && el.querySelector('.espelho-' + qual + ' .espelho-barra i'); if (b) b.style.width = Math.round(p * 100) + '%'; },
            () => !vivo);
          if (s.perfil && !s.perfil.valid) { s.perfil = null; if (api.avisar) api.avisar('Esse áudio é curto demais para medir.'); }
        } finally {
          s.lendo = false;
          cmp = lado.minha.perfil && lado.ref.perfil ? comparar(lado.ref.perfil, lado.minha.perfil) : null;
          desenhar();
        }
      }

      async function soltarArquivo(qual, file) {
        if (!file) return;
        try { await carregarLado(qual, await decodificar(file), file.name); }
        catch (e) { lado[qual].lendo = false; if (api.avisar) api.avisar('Não consegui abrir ' + file.name + '. Use WAV, MP3, OGG ou FLAC.'); desenhar(); }
      }

      function usarClipe() {
        const buf = typeof api.audioDoClipe === 'function' ? api.audioDoClipe() : null;
        if (!buf) { if (api.avisar) api.avisar('Selecione um clipe de áudio primeiro.'); return; }
        carregarLado('minha', buf, 'clipe selecionado');
      }

      function cartao(qual, titulo) {
        const s = lado[qual], p = s.perfil;
        let h = '<div class="espelho-card espelho-' + qual + '"><div class="espelho-ct" style="color:' + (qual === 'minha' ? COR.minha : COR.ref) + '">' + titulo + '</div>';
        if (s.lendo) h += '<div class="espelho-dim">Medindo ' + s.nome + '...</div><div class="espelho-barra"><i style="width:' + Math.round(s.prog * 100) + '%"></i></div>';
        else if (p) h += '<div class="espelho-dim" title="' + s.nome + '">' + s.nome + ' · ' + Math.floor(p.seconds / 60) + ':' + String(Math.round(p.seconds % 60)).padStart(2, '0') + '</div>';
        else h += '<div class="espelho-dim">Arraste um arquivo de áudio aqui</div>';
        h += '<div class="espelho-bts">' + (qual === 'minha' ? '<button class="espelho-bt espelho-clipe">Usar o clipe selecionado</button>' : '') +
          '<label class="espelho-bt">Escolher arquivo<input type="file" accept="audio/*" hidden></label></div></div>';
        return h;
      }

      function caixa(titulo, m, r) {
        return '<div class="espelho-box"><div class="espelho-dim">' + titulo + '</div><b style="color:' + COR.minha + '">' + m + '</b> <span style="color:' + COR.ref + '">' + r + '</span></div>';
      }

      function desenhar() {
        if (!el) return;
        const m = lado.minha.perfil, r = lado.ref.perfil;
        let h = '<div class="espelho-top">' + cartao('minha', 'Minha música') + cartao('ref', 'Referência') + '</div>';
        h += '<canvas class="espelho-esp"></canvas>';
        h += '<div class="espelho-nums">' +
          caixa('Volume (LUFS integrado)', m ? num(m.integrated) : '--', r ? num(r.integrated) : '--') +
          caixa('Volume máximo (curto 3 s)', m ? num(m.maxShortTerm) : '--', r ? num(r.maxShortTerm) : '--') +
          caixa('Largura do estéreo', m ? num(m.width, 0) + '%' : '--', r ? num(r.width, 0) + '%' : '--') +
          caixa('Correlação', m ? num(m.corr, 2) : '--', r ? num(r.corr, 2) : '--') + '</div>';
        h += '<div class="espelho-baixo"><canvas class="espelho-oit"></canvas><div class="espelho-lin"><div class="espelho-dim">O que mudar</div>';
        if (cmp && cmp.ready) for (const l of cmp.lines) h += '<div class="espelho-l espelho-' + l.tipo + '">' + l.texto + '</div>';
        else h += '<div class="espelho-l">' + (!m && !r ? 'Coloque sua música e uma referência para comparar.' : !m ? 'Falta a sua música: use o clipe selecionado ou arraste um arquivo.' : 'Falta a referência: arraste uma música pronta que você admira.') + '</div>';
        h += '</div></div>';
        el.querySelector('.espelho-raiz').innerHTML = h;
        for (const qual of ['minha', 'ref']) {
          const card = el.querySelector('.espelho-' + qual);
          card.addEventListener('dragover', ev => { ev.preventDefault(); card.classList.add('espelho-sobre'); });
          card.addEventListener('dragleave', () => card.classList.remove('espelho-sobre'));
          card.addEventListener('drop', ev => { ev.preventDefault(); card.classList.remove('espelho-sobre'); soltarArquivo(qual, ev.dataTransfer.files[0]); });
          card.querySelector('input').addEventListener('change', ev => soltarArquivo(qual, ev.target.files[0]));
        }
        const bc = el.querySelector('.espelho-clipe'); if (bc) bc.addEventListener('click', usarClipe);
        pintarEspectro(el.querySelector('.espelho-esp'), m, r);
        pintarOitavas(el.querySelector('.espelho-oit'));
      }

      function prepCanvas(cv) {
        const dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 300, H = cv.clientHeight || 100;
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.fillStyle = COR.buraco; g.fillRect(0, 0, W, H);
        return [g, W, H];
      }

      function pintarEspectro(cv, m, r) {
        const [g, W, H] = prepCanvas(cv);
        const x0 = 6, x1 = W - 6, y0 = 14, y1 = H - 14, lo = -30, hi = 18;
        const xOf = hz => x0 + (x1 - x0) * Math.log2(hz / 20) / Math.log2(1000);
        const yOf = db => y1 - (Math.min(hi, Math.max(lo, db)) - lo) / (hi - lo) * (y1 - y0);
        g.font = '10px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        for (const hz of [30, 60, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]) {
          g.fillStyle = COR.painel; g.fillRect(Math.round(xOf(hz)), y0, 1, y1 - y0);
          g.fillStyle = COR.dim; g.fillText(hz >= 1000 ? hz / 1000 + 'k' : String(hz), xOf(hz), H - 6);
        }
        const linha = (p, cor, larg, encher) => {
          const c = curva(p.bands);
          g.beginPath(); c.forEach((v, b) => { const x = xOf(bandHz(b)), y = yOf(v); if (b) g.lineTo(x, y); else g.moveTo(x, y); });
          if (encher) {
            g.save(); g.lineTo(xOf(bandHz(NUM_BANDS - 1)), y1); g.lineTo(x0, y1); g.closePath();
            g.fillStyle = 'rgba(143,211,255,0.18)'; g.fill(); g.restore();
            g.beginPath(); c.forEach((v, b) => { const x = xOf(bandHz(b)), y = yOf(v); if (b) g.lineTo(x, y); else g.moveTo(x, y); });
          }
          g.strokeStyle = cor; g.lineWidth = larg; g.stroke();
        };
        if (r) linha(r, COR.ref, 1.5, true);
        if (m) linha(m, COR.minha, 2.5, false);
        g.textAlign = 'left'; g.font = '11px sans-serif';
        g.fillStyle = COR.minha; g.fillText('Minha música', 8, 8);
        g.fillStyle = COR.ref; g.fillText('Referência', 90, 8);
      }

      function pintarOitavas(cv) {
        const [g, W, H] = prepCanvas(cv);
        g.font = '10px sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = COR.dim;
        g.fillText('Diferença por oitava (sua menos referência, dB)', 6, 8);
        const top = 18, bot = H - 14, mid = (top + bot) / 2, w = (W - 12) / NUM_OCT, unit = ((bot - top) / 2 - 10) / 9;
        g.fillStyle = COR.linha; g.fillRect(6, Math.round(mid), W - 12, 1);
        g.textAlign = 'center';
        for (let o = 0; o < NUM_OCT; o++) {
          const hz = OCT_HZ[o], x = 6 + w * o;
          g.fillStyle = COR.dim; g.fillText(hz >= 1000 ? hz / 1000 + 'k' : String(hz), x + w / 2, H - 6);
          if (!cmp || !cmp.ready) continue;
          const d = cmp.octaveDiff[o], hh = Math.max(-9, Math.min(9, d)) * unit;
          g.fillStyle = Math.abs(d) < 1.5 ? COR.dim : COR.minha;
          g.fillRect(x + 3, hh >= 0 ? mid - hh : mid, w - 6, Math.max(1, Math.abs(hh)));
          g.fillStyle = COR.texto;
          g.fillText((d > 0 ? '+' : '') + num(d), x + w / 2, hh >= 0 ? mid - hh - 6 : mid - hh + 6);
        }
      }

      return {
        painel(alvo) {
          el = alvo; vivo = true;
          el.innerHTML = '<style>' +
            '.espelho-raiz{color:#e8eaef;font:12px sans-serif;height:100%;overflow:auto;display:flex;flex-direction:column;gap:6px}' +
            '.espelho-top{display:flex;gap:6px}.espelho-card{flex:1;background:#262a3a;border:1px dashed #3c4157;border-radius:6px;padding:5px 7px;min-width:0}' +
            '.espelho-sobre{border-color:#8fd3ff;background:#2d3348}.espelho-ct{font-weight:bold;font-size:13px}' +
            '.espelho-dim{color:#9aa0b4;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
            '.espelho-bts{display:flex;gap:4px;margin-top:3px}.espelho-bt{background:#1b1d2a;border:1px solid #3c4157;border-radius:5px;color:#e8eaef;padding:2px 6px;cursor:pointer;font:11px sans-serif}' +
            '.espelho-bt:hover{background:#30364a}.espelho-barra{height:5px;background:#1b1d2a;border-radius:3px;margin-top:3px}.espelho-barra i{display:block;height:100%;background:#8fd3ff;border-radius:3px}' +
            '.espelho-esp{width:100%;height:105px;flex:none;border-radius:6px}' +
            '.espelho-nums{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}.espelho-box{background:#262a3a;border-radius:6px;padding:3px 6px}.espelho-box b{font-size:15px}' +
            '.espelho-baixo{display:flex;gap:6px;min-height:118px}.espelho-oit{width:250px;height:118px;flex:none;border-radius:6px}' +
            '.espelho-lin{flex:1;background:#141622;border-radius:6px;padding:4px 8px;overflow:auto}.espelho-l{margin:3px 0;line-height:1.3}' +
            '.espelho-ok{color:#5dcaa5}.espelho-fase{color:#f56565}' +
            '</style><div class="espelho-raiz"></div>';
          desenhar();
        },
        estado() { return {}; },
        carregar() {},
        destruir() { vivo = false; el = null; }
      };
    }
  });
})();
