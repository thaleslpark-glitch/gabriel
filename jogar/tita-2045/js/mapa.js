// Mapa: geração com semente, terreno, recursos, ocupação e caminho (A*).
'use strict';

function rng(semente) {
  let a = semente >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Mapa {
  constructor(L, A, semente) {
    this.L = L; this.A = A;
    const n = L * A;
    this.rocha = new Uint8Array(n);
    this.recTipo = new Uint8Array(n);   // 0 nada, 1 ferro, 2 urânio, 3 silício, 4 biomassa
    this.recQtd = new Float32Array(n);
    this.ocup = new Int32Array(n);      // id do prédio ou 0 (bloqueia)
    this.faz = new Int32Array(n);       // fazenda (não bloqueia a passagem)
    this.tom = new Float32Array(n);     // variação de cor do chão
    this.rand = rng(semente);
    this.gerar();
  }
  i(x, y) { return y * this.L + x; }
  dentro(x, y) { return x >= 0 && y >= 0 && x < this.L && y < this.A; }
  livre(x, y) { if (!this.dentro(x, y)) return false; const k = this.i(x, y); return !this.rocha[k] && !this.ocup[k] && !this.recTipo[k]; }

  gerar() {
    const { L, A } = this, R = this.rand;
    const bases = this.bases = [{ x: 12, y: 12 }, { x: L - 13, y: A - 13 }];
    for (let k = 0; k < L * A; k++) this.tom[k] = R();
    const espelho = (x, y) => [L - 1 - x, A - 1 - y];
    const perto = (x, y, d) => bases.some(b => Math.hypot(b.x - x, b.y - y) < d);
    const pinta = (cx, cy, r, f, irregular = 0.9) => {
      // cada casa sorteada vale também para a casa espelhada: os dois lados do mapa ficam idênticos (antes o ruído era sorteado de novo no espelho)
      for (let y = Math.floor(cy - r - 2); y <= cy + r + 2; y++) for (let x = Math.floor(cx - r - 2); x <= cx + r + 2; x++) {
        if (!this.dentro(x, y) || x < 1 || y < 1 || x > L - 2 || y > A - 2) continue;
        const d = Math.hypot(x - cx, y - cy) + (R() - 0.5) * irregular;
        if (d < r) { f(this.i(x, y), x, y); const [ex, ey] = espelho(x, y); f(this.i(ex, ey), ex, ey); }
      }
    };
    const rec = (tipo) => (k) => { if (this.rocha[k]) return; this.recTipo[k] = RECURSOS[TIPO_REC[tipo]].tile; this.recQtd[k] = RECURSOS[TIPO_REC[tipo]].porTile; };
    // poucas rochas (crateras)
    for (let b = 0; b < 9; b++) {
      const cx = 8 + Math.floor(R() * (L - 16)), cy = 8 + Math.floor(R() * (A - 16));
      if (cx + cy > L - 2 || perto(cx, cy, 16) || Math.hypot(cx - L / 2, cy - A / 2) < 8) { b--; continue; }
      pinta(cx, cy, 1.5 + R() * 2, (k) => { this.rocha[k] = 1; });
    }
    // florestas de ferro (como as matas do AoE): perto das bordas e espalhadas
    const florestas = [[12, 3, 4.5], [3, 13, 4.5], [24, 6, 3.5], [5, 25, 3.5], [22, 22, 2.6]];
    for (let b = 0; b < 16; b++) {
      const cx = 4 + Math.floor(R() * (L - 8)), cy = 4 + Math.floor(R() * (A - 8));
      if (cx + cy > L - 4 || perto(cx, cy, 13)) { b--; continue; }
      florestas.push([cx, cy, 2.2 + R() * 3]);
    }
    for (const [cx, cy, r] of florestas) pinta(cx, cy, r, (k, x, y) => { if (!perto(x, y, 7.5)) rec(1)(k); }, 1.6);
    // recursos da base: biomassa, urânio (2 minas), silício
    const b0 = bases[0];
    const pilha = (cx, cy, n, tipo) => {
      const pts = [[cx, cy]];
      while (pts.length < n) { const [x, y] = pts[Math.floor(R() * pts.length)]; const d = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(R() * 4)]; if (!pts.some(p => p[0] === x + d[0] && p[1] === y + d[1])) pts.push([x + d[0], y + d[1]]); }
      for (const [x, y] of pts) for (const [px, py] of [[x, y], espelho(x, y)]) { const k = this.i(px, py); this.rocha[k] = 0; rec(tipo)(k); }
    };
    pilha(b0.x + 6, b0.y - 1, 6, 4);
    pilha(b0.x - 1, b0.y + 7, 7, 2);
    pilha(b0.x + 15, b0.y + 4, 7, 2);
    pilha(b0.x + 8, b0.y + 8, 5, 3);
    pilha(b0.x + 3, b0.y + 18, 5, 3);
    pilha(b0.x - 4, b0.y - 5, 5, 4);
    pilha(L / 2 - 3, A / 2 - 1, 8, 2);
    pilha(L / 2 + 8, A / 2 - 12, 6, 3);
    // limpa a área das bases
    for (const b of bases) for (let y = b.y - 4; y <= b.y + 4; y++) for (let x = b.x - 4; x <= b.x + 4; x++) { const k = this.i(x, y); this.rocha[k] = 0; this.recTipo[k] = 0; this.recQtd[k] = 0; }
    // borda de rocha
    for (let x = 0; x < L; x++) { this.rocha[this.i(x, 0)] = 1; this.rocha[this.i(x, A - 1)] = 1; }
    for (let y = 0; y < A; y++) { this.rocha[this.i(0, y)] = 1; this.rocha[this.i(L - 1, y)] = 1; }
    // garante caminho entre as bases
    if (!this.alcancavel(b0.x, b0.y, bases[1].x, bases[1].y)) {
      let x = b0.x, y = b0.y;
      while (x !== bases[1].x || y !== bases[1].y) {
        if (x < bases[1].x) x++; if (y < bases[1].y) y++;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const k = this.i(x + dx, y + dy); if (x + dx > 0 && y + dy > 0 && x + dx < L - 1 && y + dy < A - 1) { this.rocha[k] = 0; this.recTipo[k] = 0; this.recQtd[k] = 0; } }
      }
    }
  }

  alcancavel(x0, y0, x1, y1) {
    const vis = new Uint8Array(this.L * this.A), fila = [this.i(x0, y0)];
    vis[fila[0]] = 1;
    while (fila.length) {
      const k = fila.pop(), x = k % this.L, y = (k / this.L) | 0;
      if (x === x1 && y === y1) return true;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (!this.dentro(nx, ny)) continue;
        const nk = this.i(nx, ny);
        if (!vis[nk] && !this.rocha[nk] && !this.recTipo[nk]) { vis[nk] = 1; fila.push(nk); }
      }
    }
    return false;
  }

  // tile livre mais próximo de (x,y)
  // desempate igual para os dois lados do mapa: entre casas à mesma distância, vence a mais perto do centro
  // (antes vencia sempre a de cima à esquerda, o que espelhado favorece um dos lados)
  desempate(x, y) { return Math.hypot(x - (this.L - 1) / 2, y - (this.A - 1) / 2) * 1e-4; }
  livrePerto(x, y, max = 12) {
    x = Math.round(x); y = Math.round(y);
    if (this.livre(x, y)) return { x, y };
    for (let r = 1; r <= max; r++) {
      let melhor = null, md = 1e9;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (this.livre(x + dx, y + dy)) { const d = dx * dx + dy * dy + this.desempate(x + dx, y + dy); if (d < md) { md = d; melhor = { x: x + dx, y: y + dy }; } }
      }
      if (melhor) return melhor;
    }
    return null;
  }

  linhaLivre(x0, y0, x1, y1) {
    const d = Math.hypot(x1 - x0, y1 - y0), passos = Math.ceil(d * 3);
    for (let s = 1; s < passos; s++) {
      const t = s / passos, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      // checa os 4 cantos de uma caixa pequena (unidades têm corpo)
      for (const [ox, oy] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]])
        if (!this.livre(Math.floor(x + ox + 0.5), Math.floor(y + oy + 0.5))) return false;
    }
    return true;
  }

  // A* em grade, 8 direções, sem cortar canto. Coordenadas em tiles (centro = inteiro).
  caminho(sx, sy, tx, ty) {
    const L = this.L, A = this.A;
    sx = Math.round(sx); sy = Math.round(sy);
    let alvo = this.livrePerto(tx, ty, 15);
    if (!alvo) return [];
    if (!this.livre(sx, sy)) { const s = this.livrePerto(sx, sy, 4); if (s) { sx = s.x; sy = s.y; } }
    const ini = this.i(sx, sy), fim = this.i(alvo.x, alvo.y);
    if (ini === fim) return [alvo];
    const g = new Float32Array(L * A).fill(1e9), pai = new Int32Array(L * A).fill(-1), fechado = new Uint8Array(L * A);
    const heap = [];
    const h = (k) => { const x = k % L, y = (k / L) | 0, dx = Math.abs(x - alvo.x), dy = Math.abs(y - alvo.y); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
    const push = (k, f) => { heap.push([f, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    g[ini] = 0; push(ini, h(ini));
    let melhor = ini, melhorH = h(ini), expand = 0;
    while (heap.length && expand < 9000) {
      const [, k] = pop();
      if (fechado[k]) continue;
      fechado[k] = 1; expand++;
      if (k === fim) { melhor = k; break; }
      const hk = h(k); if (hk < melhorH) { melhorH = hk; melhor = k; }
      const x = k % L, y = (k / L) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (!this.livre(nx, ny)) continue;
        if (dx && dy && (!this.livre(x + dx, y) || !this.livre(x, y + dy))) continue;
        const nk = this.i(nx, ny), ng = g[k] + (dx && dy ? 1.414 : 1);
        if (ng < g[nk]) { g[nk] = ng; pai[nk] = k; push(nk, ng + h(nk)); }
      }
    }
    const pts = [];
    for (let k = melhor; k !== -1 && k !== ini; k = pai[k]) pts.push({ x: k % L, y: (k / L) | 0 });
    pts.reverse();
    // suaviza: pula pontos com linha de visão
    const out = []; let px = sx, py = sy, i = 0;
    while (i < pts.length) {
      let j = i;
      while (j + 1 < pts.length && this.linhaLivre(px, py, pts[j + 1].x, pts[j + 1].y)) j++;
      out.push(pts[j]); px = pts[j].x; py = pts[j].y; i = j + 1;
    }
    return out;
  }
}
