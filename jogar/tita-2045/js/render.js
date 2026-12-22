// Desenho no canvas: terreno de Titã, recursos, prédios, unidades, efeitos, névoa e minimapa.
'use strict';

const P = (v) => v * TILE + TILE / 2;

class Render {
  constructor(jogo, canvas, mini) {
    this.j = jogo; this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.mini = mini; this.mctx = mini.getContext('2d');
    this.cam = { x: 0, y: 0, z: 1 };
    this.preRender();
    this.nevoa = document.createElement('canvas'); this.nevoa.width = jogo.mapa.L; this.nevoa.height = jogo.mapa.A;
    this.nctx = this.nevoa.getContext('2d'); this.nimg = this.nctx.createImageData(jogo.mapa.L, jogo.mapa.A);
  }

  preRender() {
    const m = this.j.mapa, c = document.createElement('canvas');
    c.width = m.L * TILE; c.height = m.A * TILE;
    const g = c.getContext('2d'), R = rng(77);
    // chão de Titã: poeira alaranjada com manchas
    // 1 pixel por casa, ampliado com suavização: o chão vira um degradê contínuo, sem o xadrez das casas
    const pq = document.createElement('canvas'); pq.width = m.L; pq.height = m.A; const gp = pq.getContext('2d');
    for (let y = 0; y < m.A; y++) for (let x = 0; x < m.L; x++) {
      const t = m.tom[m.i(x, y)], v = Math.sin(x * 0.21) * Math.cos(y * 0.17) * 8;
      gp.fillStyle = `rgb(${120 + t * 14 + v | 0},${92 + t * 10 + v | 0},${66 + t * 8 | 0})`;
      gp.fillRect(x, y, 1, 1);
    }
    g.imageSmoothingEnabled = true; g.drawImage(pq, 0, 0, m.L, m.A, -TILE / 2, -TILE / 2, c.width + TILE, c.height + TILE);
    for (let k = 0; k < 18; k++) { // placas de gelo de metano (Titã é gelado)
      const x = R() * c.width, y = R() * c.height, r = 30 + R() * 70;
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(200,215,225,.22)'); gr.addColorStop(1, 'rgba(200,215,225,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * 0.7, R() * 3, 0, 7); g.fill();
    }
    g.lineCap = 'round';
    for (let k = 0; k < 70; k++) { // rachaduras
      let x = R() * c.width, y = R() * c.height, an = R() * 7;
      g.strokeStyle = 'rgba(55,35,22,.4)'; g.lineWidth = 1 + R(); g.beginPath(); g.moveTo(x, y);
      for (let p = 0; p < 6 + R() * 8; p++) { an += (R() - 0.5) * 1.1; x += Math.cos(an) * 9; y += Math.sin(an) * 9; g.lineTo(x, y); }
      g.stroke();
    }
    for (let k = 0; k < 2600; k++) { // pedrinhas e crateras
      const x = R() * c.width, y = R() * c.height, r = R() * 2.5 + 0.5;
      g.fillStyle = R() < 0.5 ? 'rgba(60,40,25,.35)' : 'rgba(210,170,120,.25)';
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    for (let k = 0; k < 40; k++) {
      const x = R() * c.width, y = R() * c.height, r = 10 + R() * 30;
      // cratera com luz do mesmo lado dos sprites (sol vindo de cima à esquerda): borda clara em cima, sombra embaixo
      g.fillStyle = 'rgba(70,48,30,.25)'; g.beginPath(); g.ellipse(x, y, r * 0.85, r * 0.7, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(225,190,140,.28)'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      g.strokeStyle = 'rgba(45,28,18,.35)'; g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, Math.PI * 0.05, Math.PI * 0.95); g.stroke();
    }
    // rochas
    for (let y = 0; y < m.A; y++) for (let x = 0; x < m.L; x++) {
      if (!m.rocha[m.i(x, y)]) continue;
      const px = x * TILE, py = y * TILE;
      g.fillStyle = 'rgba(35,25,20,.45)'; g.beginPath(); g.ellipse(px + 19, py + 20, 19 + R() * 4, 15 + R() * 4, R(), 0, 7); g.fill();   // sombra irregular, sem quadrado
    }
    for (let y = 0; y < m.A; y++) for (let x = 0; x < m.L; x++) {
      if (!m.rocha[m.i(x, y)]) continue;
      const px = x * TILE + 16, py = y * TILE + 16;
      for (let s = 0; s < 4; s++) {
        const ox = (R() - 0.5) * 20, oy = (R() - 0.5) * 20, r = 7 + R() * 9;
        g.fillStyle = ['#5a4b44', '#4b3f3a', '#665650', '#54463f'][s];
        g.beginPath();
        for (let a = 0; a < 7; a++) { const an = a / 7 * Math.PI * 2, rr = r * (0.75 + R() * 0.4); g.lineTo(px + ox + Math.cos(an) * rr, py + oy + Math.sin(an) * rr); }
        g.fill();
        g.fillStyle = 'rgba(255,230,200,.12)'; g.beginPath(); g.arc(px + ox - r * 0.3, py + oy - r * 0.3, r * 0.4, 0, 7); g.fill();
      }
    }
    this.terreno = c;
    // minimapa base
    const mc = document.createElement('canvas'); mc.width = m.L; mc.height = m.A;
    const mg = mc.getContext('2d');
    for (let y = 0; y < m.A; y++) for (let x = 0; x < m.L; x++) { mg.fillStyle = m.rocha[m.i(x, y)] ? '#3d342f' : '#8a6a4c'; mg.fillRect(x, y, 1, 1); }
    this.miniBase = mc;
  }

  centrar(x, y) {
    const z = this.cam.z;
    this.cam.x = P(x) - this.cv.width / 2 / z; this.cam.y = P(y) - this.cv.height / 2 / z;
    this.limitar();
  }
  limitar() {
    const m = this.j.mapa, z = this.cam.z;
    this.cam.x = Math.max(-40, Math.min(m.L * TILE - this.cv.width / z + 40, this.cam.x));
    this.cam.y = Math.max(-40, Math.min(m.A * TILE - this.cv.height / z + 40, this.cam.y));
  }
  telaParaMundo(sx, sy) { return { x: (sx / this.cam.z + this.cam.x) / TILE - 0.5, y: (sy / this.cam.z + this.cam.y) / TILE - 0.5 }; }

  desenhar(ui) {
    const { ctx, cv, cam, j } = this, m = j.mapa, me = j.times[0];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(cam.z, 0, 0, cam.z, -cam.x * cam.z, -cam.y * cam.z);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.terreno, 0, 0);
    const x0 = Math.max(0, Math.floor(cam.x / TILE) - 1), y0 = Math.max(0, Math.floor(cam.y / TILE) - 1);
    const x1 = Math.min(m.L - 1, Math.ceil((cam.x + cv.width / cam.z) / TILE) + 1), y1 = Math.min(m.A - 1, Math.ceil((cam.y + cv.height / cam.z) / TILE) + 1);
    const naTela = (x, y, r = 3) => x >= x0 - r && x <= x1 + r && y >= y0 - r && y <= y1 + r;

    // recursos
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const k = m.i(x, y); if (!m.recTipo[k] || !me.expl[k]) continue;
      this.recurso(x, y, m.recTipo[k], m.recQtd[k] / RECURSOS[TIPO_REC[m.recTipo[k]]].porTile);
    }
    // sucatas
    for (const s of j.sucatas) {
      if (!naTela(s.x, s.y) || !me.expl[m.i(Math.round(s.x), Math.round(s.y))]) continue;
      if (s.predio && s.tam) { this.ruina(s); continue; }
      ctx.save(); ctx.translate(P(s.x), P(s.y)); ctx.rotate(s.ang);
      ctx.globalAlpha = Math.min(1, s.t / 10);
      const r = (s.raio || 0.5) * TILE;
      ctx.fillStyle = '#2b2522'; ctx.fillRect(-r, -r * 0.7, r * 2, r * 1.4);
      ctx.fillStyle = '#4a3c33'; ctx.fillRect(-r * 0.6, -r * 0.4, r * 0.9, r * 0.8);
      ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-r, r * 0.5); ctx.lineTo(r * 0.8, -r * 0.6); ctx.stroke();
      ctx.restore();
    }
    // prédios
    // fazendas (chatas) primeiro; o resto, prédios e unidades juntos, de trás para a frente (quem está mais ao sul cobre quem está atrás)
    const cena = [];
    for (const p of j.predios) {
      if (!naTela(p.x, p.y, 4) || (p.time !== 0 && !this.explorado(p))) continue;
      if (p.chave === 'fazenda') this.predio(p, ui.selecao.includes(p)); else cena.push({ e: p, y: p.ty + p.tam - 0.5 });
    }
    for (const u of j.unidades) {
      if (!naTela(u.x, u.y) || (u.time !== 0 && !j.visivelPara(0, u))) continue;
      cena.push({ e: u, y: u.y });
    }
    cena.sort((a, b) => a.y - b.y);
    for (const { e } of cena) if (e.tipo === 'p') this.predio(e, ui.selecao.includes(e)); else this.unidade(e, ui.selecao.includes(e));
    // projéteis
    for (const p of j.projeteis) {
      if (p.time !== 0 && !me.vis[m.i(Math.round(p.x), Math.round(p.y))]) continue;
      ctx.save(); ctx.translate(P(p.x), P(p.y)); ctx.rotate(p.ang);
      if (p.tipo === 'missil') {
        ctx.fillStyle = 'rgba(255,200,120,.5)'; ctx.fillRect(-14, -1.5, 10, 3);
        ctx.fillStyle = '#ddd'; ctx.fillRect(-5, -2, 9, 4); ctx.fillStyle = '#ff5a2a'; ctx.fillRect(-7, -1.5, 3, 3);
      } else { ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    // efeitos
    for (const e of j.efeitos) {
      if (e.t < 0) continue;
      const k = e.t / e.max;
      if (e.tipo === 'explosao') {
        const r = e.r * TILE * (0.4 + k);
        ctx.fillStyle = `rgba(255,${200 - k * 150 | 0},60,${0.9 * (1 - k)})`; ctx.beginPath(); ctx.arc(P(e.x), P(e.y), r, 0, 7); ctx.fill();
        ctx.fillStyle = `rgba(60,50,45,${0.5 * (1 - k)})`; ctx.beginPath(); ctx.arc(P(e.x) + 3, P(e.y) - 3, r * 0.7, 0, 7); ctx.fill();
      } else if (e.tipo === 'tracer' || e.tipo === 'laser') {
        ctx.strokeStyle = e.tipo === 'laser' ? e.cor : `rgba(255,240,170,${1 - k})`;
        ctx.globalAlpha = 1 - k; ctx.lineWidth = e.tipo === 'laser' ? 3 : 1.5;
        ctx.beginPath(); ctx.moveTo(P(e.x), P(e.y)); ctx.lineTo(P(e.x2), P(e.y2)); ctx.stroke(); ctx.globalAlpha = 1;
        if (e.tipo === 'laser') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.globalAlpha = 1 - k; ctx.stroke(); ctx.globalAlpha = 1; }
      } else if (e.tipo === 'texto') {
        const yy = P(e.y) - 22 * (1 - Math.pow(1 - k, 2)), esc = k < 0.15 ? 0.7 + 2 * k : 1;
        ctx.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3; ctx.font = `bold ${Math.round(14 * esc)}px Arial`; ctx.textAlign = 'center';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.strokeText(e.txt, P(e.x), yy);
        ctx.fillStyle = e.cor; ctx.fillText(e.txt, P(e.x), yy); ctx.globalAlpha = 1;
      } else if (e.tipo === 'queda') {
        const q = e.chave && this.quadro(e.fac + '/' + e.chave, ((Math.round(e.ang / (Math.PI / 4)) % 8) + 8) % 8);
        if (q) { // sprite tomba para o lado e desbota
          const cai = Math.min(1, k * 3);
          ctx.save(); ctx.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.4) / 0.6); ctx.translate(P(e.x), P(e.y) + 4);
          ctx.fillStyle = 'rgba(90,40,30,.5)'; ctx.beginPath(); ctx.ellipse(0, 0, 4 + cai * 5, 3 + cai * 2, 0, 0, 7); ctx.fill();
          ctx.rotate(cai * 1.35); this.desenharQuadro(q, 0, -4, 0.5); ctx.restore(); continue;
        }
        ctx.globalAlpha = 1 - k; ctx.fillStyle = '#5a2a22'; ctx.beginPath(); ctx.ellipse(P(e.x), P(e.y), 7, 4, 0.5, 0, 7); ctx.fill();
        ctx.fillStyle = '#333'; ctx.fillRect(P(e.x) - 6, P(e.y) - 1, 12, 3); ctx.globalAlpha = 1;
      } else if (e.tipo === 'golpe') {
        ctx.strokeStyle = `rgba(255,255,220,${1 - k})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(P(e.x), P(e.y), 5 + k * 6, 0, 7); ctx.stroke();
      } else if (e.tipo === 'ordem') {
        ctx.strokeStyle = e.cor; ctx.globalAlpha = 1 - k; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(P(e.x), P(e.y), 12 * (1 - k) + 3, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
      }
    }
    // linhas de caminho dos selecionados
    for (const s of ui.selecao) {
      if (s.tipo === 'u' && s.time === 0 && s.ordens.length) {
        ctx.strokeStyle = 'rgba(120,255,140,.45)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(P(s.x), P(s.y));
        for (const o of s.ordens) if (o.x != null) ctx.lineTo(P(o.x), P(o.y)); else if (o.alvo) ctx.lineTo(P(o.alvo.x), P(o.alvo.y));
        ctx.stroke(); ctx.setLineDash([]);
      }
      if (s.tipo === 'p' && s.rally) {
        ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.moveTo(P(s.x), P(s.y)); ctx.lineTo(P(s.rally.x), P(s.rally.y)); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#fff'; ctx.fillRect(P(s.rally.x) - 1, P(s.rally.y) - 12, 2, 12); ctx.fillStyle = FACCOES[me.faccao].cor; ctx.fillRect(P(s.rally.x) + 1, P(s.rally.y) - 12, 8, 6);
      }
    }
    // névoa
    const d = this.nimg.data;
    for (let k = 0; k < m.L * m.A; k++) { d[k * 4 + 3] = me.vis[k] ? 0 : me.expl[k] ? 130 : 255; }
    this.nctx.putImageData(this.nimg, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.nevoa, 0, 0, m.L, m.A, 0, 0, m.L * TILE, m.A * TILE);

    // fantasma de construção
    if (ui.construindo && ui.mouseMundo) {
      const c = ui.construindo, tam = PREDIOS[c].tam;
      const pts = ui.linhaMuralha ? ui.linhaMuralha() : [{ x: Math.round(ui.mouseMundo.x - tam / 2 + 0.5), y: Math.round(ui.mouseMundo.y - tam / 2 + 0.5) }];
      for (const { x: tx, y: ty } of pts) {
        const ok = j.posicaoValida(0, c, tx, ty);
        ctx.globalAlpha = 0.55;
        this.predio({ chave: c, tam, tx, ty, x: tx + tam / 2 - 0.5, y: ty + tam / 2 - 0.5, time: 0, pronto: true, progresso: 1, hp: 1, hpMax: 1, fila: [] }, false, true);
        ctx.globalAlpha = 1;
        ctx.fillStyle = ok ? 'rgba(80,255,100,.25)' : 'rgba(255,60,60,.35)';
        ctx.fillRect(tx * TILE, ty * TILE, tam * TILE, tam * TILE);
      }
    }
    // caixa de seleção
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (ui.caixa) {
      const b = ui.caixa; ctx.strokeStyle = '#7dff8a'; ctx.lineWidth = 1; ctx.fillStyle = 'rgba(120,255,140,.08)';
      ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); ctx.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    }
    this.minimapa();
  }

  explorado(p) {
    const m = this.j.mapa, me = this.j.times[0];
    for (let y = p.ty; y < p.ty + p.tam; y++) for (let x = p.tx; x < p.tx + p.tam; x++) if (me.expl[m.i(x, y)]) return true;
    return false;
  }

  recurso(x, y, tipo, frac) {
    const ctx = this.ctx, px = x * TILE, py = y * TILE, R = rng(x * 131 + y * 7);
    if (tipo === 1) { // ferro: "árvores" de minério enferrujado, como uma mata
      const n = frac > 0.5 ? 2 : 1;
      ctx.fillStyle = 'rgba(30,18,10,.35)'; ctx.beginPath(); ctx.ellipse(px + 18, py + 24, 14, 6, 0, 0, 7); ctx.fill();
      for (let k = 0; k < n; k++) {
        const cx = px + 8 + R() * 16, base = py + 22 + R() * 6, h = (16 + R() * 12) * (0.55 + frac * 0.45), w = 5 + R() * 4;
        ctx.fillStyle = '#5b3a26'; ctx.beginPath(); ctx.moveTo(cx - w, base); ctx.lineTo(cx - w * 0.3, base - h); ctx.lineTo(cx + w * 0.2, base - h * 0.85); ctx.lineTo(cx + w, base); ctx.fill();
        ctx.fillStyle = '#8a5a36'; ctx.beginPath(); ctx.moveTo(cx - w * 0.6, base - 2); ctx.lineTo(cx - w * 0.3, base - h); ctx.lineTo(cx, base - 3); ctx.fill();
        ctx.fillStyle = '#b58457'; ctx.fillRect(cx - w * 0.35, base - h + 2, 2, h * 0.4);
      }
      return;
    }
    if (tipo === 4) { // biomassa: fungos nativos
      for (let k = 0; k < 1 + Math.ceil(frac * 3); k++) {
        const cx = px + 7 + R() * 18, cy = py + 9 + R() * 16, r = 4 + R() * 4;
        ctx.fillStyle = '#e8d8c0'; ctx.fillRect(cx - 1.5, cy, 3, r);
        ctx.fillStyle = R() < 0.5 ? '#b04ae0' : '#d070ff'; ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(cx - r * 0.4, cy - r * 0.4, 1.2, 0, 7); ctx.fill();
      }
      return;
    }
    // urânio (verde brilhante) e silício (azul claro): cristais
    const cor = tipo === 2 ? ['#2f8a2a', '#9dff7a', 'rgba(110,255,90,'] : ['#4a7a9a', '#d8f4ff', 'rgba(150,220,255,'];
    const pul = 0.6 + Math.sin(this.j.t * 3 + x + y) * 0.25;
    ctx.fillStyle = cor[2] + (0.15 * pul) + ')'; ctx.beginPath(); ctx.arc(px + 16, py + 16, 16, 0, 7); ctx.fill();
    for (let k = 0; k < 2 + Math.ceil(frac * 3); k++) {
      const cx = px + 6 + R() * 20, cy = py + 10 + R() * 16, s = (4 + R() * 4) * (0.6 + frac * 0.5);
      ctx.fillStyle = cor[0]; ctx.beginPath(); ctx.moveTo(cx, cy - s * 1.7); ctx.lineTo(cx + s * 0.7, cy); ctx.lineTo(cx, cy + s * 0.5); ctx.lineTo(cx - s * 0.7, cy); ctx.fill();
      ctx.fillStyle = cor[1]; ctx.beginPath(); ctx.moveTo(cx, cy - s * 1.7); ctx.lineTo(cx + s * 0.35, cy - s * 0.2); ctx.lineTo(cx - s * 0.2, cy); ctx.fill();
    }
  }

  // forma da facção: humanos = retângulo arredondado, robôs = octógono chanfrado
  forma(fac, x, y, w, h, r) {
    const ctx = this.ctx; ctx.beginPath();
    if (fac === 'robos') {
      const c = Math.min(w, h) * 0.25;
      ctx.moveTo(x + c, y); ctx.lineTo(x + w - c, y); ctx.lineTo(x + w, y + c); ctx.lineTo(x + w, y + h - c);
      ctx.lineTo(x + w - c, y + h); ctx.lineTo(x + c, y + h); ctx.lineTo(x, y + h - c); ctx.lineTo(x, y + c); ctx.closePath();
    } else ctx.roundRect(x, y, w, h, r ?? 4);
  }

  predio(p, sel, fantasma) {
    const ctx = this.ctx, j = this.j, fac = j.times[p.time].faccao, F = FACCOES[fac];
    const x = p.tx * TILE, y = p.ty * TILE, w = p.tam * TILE, t = j.t;
    const metal = fac === 'humanos' ? ['#8d969e', '#5f676e', '#c7ced4'] : ['#4a4550', '#2e2a33', '#77707e'];
    ctx.save();
    if (!p.pronto && !fantasma) ctx.globalAlpha = 0.35 + p.progresso * 0.65;
    if (p.chave === 'fazenda') {
      ctx.fillStyle = '#4a3020'; ctx.fillRect(x + 2, y + 2, w - 4, w - 4);
      ctx.strokeStyle = F.corEsc; ctx.lineWidth = 2; ctx.strokeRect(x + 2, y + 2, w - 4, w - 4);
      const f = p.pronto ? Math.max(0.15, (p.comida || 0) / PREDIOS.fazenda.comida) : 0;
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
        ctx.fillStyle = '#2b1c12'; ctx.fillRect(x + 6 + a * 14, y + 6 + b * 14, 10, 10);
        if (p.pronto) { ctx.fillStyle = fac === 'humanos' ? '#6fd04a' : '#b04ae0'; const r = 2 + f * 3; ctx.beginPath(); ctx.arc(x + 11 + a * 14, y + 11 + b * 14, r, 0, 7); ctx.fill(); }
      }
      ctx.restore();
      if (!fantasma && !p.pronto) { ctx.fillStyle = '#ffd24a'; ctx.fillRect(x + 4, y + w - 7, (w - 8) * p.progresso, 3); }
      if (sel) { ctx.strokeStyle = '#7dff8a'; ctx.lineWidth = 2; ctx.strokeRect(x - 1, y - 1, w + 2, w + 2); }
      return;
    }
    if (p.chave === 'muralha') {
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x + 3, y + 5, w, w);
      ctx.fillStyle = metal[1]; ctx.fillRect(x, y, w, w);
      ctx.fillStyle = metal[0]; ctx.fillRect(x + 2, y + 2, w - 4, w - 8);
      ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y + w / 2); ctx.lineTo(x + w, y + w / 2); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + w / 2); ctx.stroke();
      ctx.fillStyle = F.cor; ctx.fillRect(x + 4, y + w - 6, w - 8, 2);
      ctx.restore();
      if (!fantasma) { if (!p.pronto) { ctx.fillStyle = '#ffd24a'; ctx.fillRect(x + 2, y + w - 4, (w - 4) * p.progresso, 2); } if (sel) { ctx.strokeStyle = '#7dff8a'; ctx.strokeRect(x, y, w, w); } if (sel || p.hp < p.hpMax) this.barra(x + 2, y - 6, w - 4, p.hp / p.hpMax); }
      return;
    }
    if (!this.spritePredio(p, fac, x, y, w)) {
    // sombra
    ctx.fillStyle = 'rgba(0,0,0,.3)'; this.forma(fac, x + 5, y + 6, w - 4, w - 4); ctx.fill();
    // base
    ctx.fillStyle = metal[1]; this.forma(fac, x + 2, y + 2, w - 4, w - 4); ctx.fill();
    ctx.fillStyle = metal[0]; this.forma(fac, x + 4, y + 4, w - 8, w - 10); ctx.fill();
    ctx.strokeStyle = F.corEsc; ctx.lineWidth = 2; this.forma(fac, x + 2, y + 2, w - 4, w - 4); ctx.stroke();
    const cx = x + w / 2, cy = y + w / 2;
    switch (p.chave) {
      case 'hq':
        ctx.fillStyle = metal[1]; this.forma(fac, x + 14, y + 14, w - 28, w - 28); ctx.fill();
        ctx.fillStyle = F.cor; ctx.beginPath(); ctx.arc(cx, cy, 15, 0, 7); ctx.fill();
        ctx.fillStyle = F.corClara; ctx.beginPath(); ctx.arc(cx - 4, cy - 4, 6, 0, 7); ctx.fill();
        ctx.strokeStyle = metal[2]; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + w - 14, y + 12); ctx.lineTo(x + w - 14, y - 6); ctx.stroke();
        ctx.save(); ctx.translate(x + w - 14, y - 6); ctx.rotate(t * 1.5); ctx.strokeStyle = metal[2]; ctx.beginPath(); ctx.ellipse(0, 0, 8, 3, 0, 0, 7); ctx.stroke(); ctx.restore();
        for (let k = 0; k < 4; k++) { ctx.fillStyle = (Math.floor(t * 2) + k) % 4 ? F.corEsc : F.corClara; ctx.fillRect(x + 10 + k * 8, y + w - 12, 5, 4); }
        break;
      case 'casa':
        ctx.fillStyle = fac === 'humanos' ? '#6a7680' : '#3a3540'; this.forma(fac, x + 8, y + 8, w - 16, w - 16); ctx.fill();
        ctx.fillStyle = F.cor; ctx.fillRect(x + 12, y + 12, 8, 6); ctx.fillRect(x + w - 20, y + 12, 8, 6);
        ctx.fillStyle = '#ffe9a0'; ctx.fillRect(x + 14, y + w - 20, 4, 4); ctx.fillRect(x + w - 18, y + w - 20, 4, 4);
        ctx.fillStyle = '#222'; ctx.fillRect(cx - 5, y + w - 14, 10, 10);
        break;
      case 'deposito':
        ctx.fillStyle = '#2b2b2b'; ctx.fillRect(x + 8, y + 8, w - 16, w - 16);
        ctx.fillStyle = RECURSOS.ferro.cor; ctx.fillRect(x + 10, y + 10, 10, 8);
        ctx.fillStyle = RECURSOS.uranio.cor; ctx.fillRect(x + 22, y + 10, 10, 8);
        ctx.fillStyle = RECURSOS.silicio.cor; ctx.fillRect(x + 34, y + 10, 10, 8);
        ctx.fillStyle = '#e0b030'; for (let k = 0; k < 4; k++) ctx.fillRect(x + 10 + k * 11, y + w - 14, 6, 4);
        ctx.strokeStyle = metal[2]; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + w - 10, y + 24); ctx.lineTo(x + w + 4, y + 10); ctx.stroke();
        break;
      case 'estufa':
        ctx.fillStyle = 'rgba(140,255,160,.35)'; ctx.beginPath(); ctx.ellipse(cx, cy, w / 2 - 8, w / 2 - 12, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = metal[2]; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx, cy, w / 2 - 8, w / 2 - 12, 0, 0, 7); ctx.stroke();
        for (let k = -1; k <= 1; k++) { ctx.fillStyle = '#5ac84a'; ctx.beginPath(); ctx.arc(cx + k * 10, cy + 2, 4, 0, 7); ctx.fill(); }
        ctx.fillStyle = RECURSOS.bio.cor; ctx.fillRect(x + 8, y + w - 12, 10, 6);
        break;
      case 'atiradores':
        ctx.fillStyle = metal[1]; ctx.fillRect(x + 10, y + 10, w - 20, 22);
        ctx.fillStyle = F.cor; ctx.fillRect(x + 10, y + 10, w - 20, 4);
        for (let k = 0; k < 3; k++) { ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + 22 + k * 24, y + w - 18, 7, 0, 7); ctx.stroke(); ctx.fillStyle = '#d33'; ctx.beginPath(); ctx.arc(x + 22 + k * 24, y + w - 18, 2.5, 0, 7); ctx.fill(); }
        break;
      case 'garagem':
        ctx.fillStyle = metal[1]; this.forma(fac, x + 8, y + 8, w - 16, w - 30); ctx.fill();
        ctx.fillStyle = '#1e1e1e'; ctx.fillRect(x + 14, y + w - 26, w / 2 - 18, 22); ctx.fillRect(cx + 4, y + w - 26, w / 2 - 18, 22);
        ctx.fillStyle = F.cor; ctx.fillRect(x + 14, y + 14, 14, 6);
        ctx.fillStyle = '#e0b030'; ctx.fillRect(x + 14, y + w - 6, w - 28, 3);
        break;
      case 'quartel':
        ctx.fillStyle = metal[1]; ctx.fillRect(x + 10, y + 12, w - 20, 26);
        ctx.fillStyle = F.cor; for (let k = 0; k < 5; k++) ctx.fillRect(x + 16 + k * 14, y + 18, 8, 6);
        ctx.fillStyle = '#222'; ctx.fillRect(cx - 12, y + w - 26, 24, 22);
        ctx.fillStyle = F.corClara; ctx.fillRect(cx - 12, y + w - 26, 24, 3);
        break;
      case 'fabrica':
        ctx.fillStyle = metal[1]; ctx.fillRect(x + 8, y + 8, w - 16, w - 34);
        ctx.strokeStyle = metal[2]; ctx.lineWidth = 2;
        for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x + 14 + k * 18, y + 10); ctx.lineTo(x + 14 + k * 18, y + w - 28); ctx.stroke(); }
        ctx.fillStyle = '#1e1e1e'; ctx.fillRect(x + 18, y + w - 28, w - 36, 24);
        ctx.fillStyle = '#e0b030'; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(x + 18 + k * 10, y + w - 4); ctx.lineTo(x + 23 + k * 10, y + w - 4); ctx.lineTo(x + 18 + k * 10 + 10, y + w - 10); ctx.lineTo(x + 13 + k * 10 + 10, y + w - 10); ctx.fill(); }
        if (p.prod) { ctx.fillStyle = `rgba(255,220,120,${0.5 + Math.sin(t * 12) * 0.5})`; ctx.fillRect(x + 12, y + 12, 6, 6); }
        break;
      case 'laboratorio':
        ctx.fillStyle = 'rgba(150,220,255,.75)'; ctx.beginPath(); ctx.arc(cx, cy, 19, 0, 7); ctx.fill();
        ctx.strokeStyle = metal[2]; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, 19, 0, 7); ctx.moveTo(cx - 19, cy); ctx.lineTo(cx + 19, cy); ctx.moveTo(cx, cy - 19); ctx.lineTo(cx, cy + 19); ctx.stroke();
        ctx.fillStyle = p.fila.length ? `hsl(${t * 120 % 360},90%,60%)` : '#555'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill();
        break;
      case 'torre': {
        ctx.fillStyle = metal[1]; ctx.beginPath(); ctx.arc(cx, cy, 11, 0, 7); ctx.fill();
        const ang = p.alvo ? Math.atan2(P(p.alvo.y) - cy, P(p.alvo.x) - cx) : (p.angT = (p.angT || 0) + 0.004);
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
        ctx.fillStyle = fac === 'robos' ? '#ff6a5a' : metal[2]; ctx.fillRect(0, -2.5, 17, 5);
        ctx.fillStyle = F.cor; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill(); ctx.restore();
        break;
      }
    }
    }
    ctx.restore();
    if (fantasma) return;
    if (!p.pronto) { // andaime
      ctx.strokeStyle = 'rgba(255,210,80,.8)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.strokeRect(x + 1, y + 1, w - 2, w - 2); ctx.setLineDash([]);
      ctx.fillStyle = '#ffd24a'; ctx.fillRect(x + 4, y + w - 7, (w - 8) * p.progresso, 3);
    }
    if (sel) { ctx.strokeStyle = '#7dff8a'; ctx.lineWidth = 2; ctx.strokeRect(x - 1, y - 1, w + 2, w + 2); }
    if (sel || p.hp < p.hpMax) this.barra(x + 4, y - 6, w - 8, p.hp / p.hpMax);
    if (p.fila.length && p.time === 0 && p.pronto) { // progresso da produção
      const it = p.fila[0]; ctx.fillStyle = '#3fb7ff'; ctx.fillRect(x + 4, y + w - 4, (w - 8) * ((p.prod ? p.prod.t : 0) / it.tempo), 3);
    }
  }

  barra(x, y, w, f) {
    const ctx = this.ctx; f = Math.max(0, Math.min(1, f));
    ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(x - 1, y - 1, w + 2, 5);
    ctx.fillStyle = f > 0.6 ? '#4cff5a' : f > 0.3 ? '#ffd23a' : '#ff4a3a'; ctx.fillRect(x, y, w * f, 3);
  }

  // ----- sprites 3D (ferramentas/blender → sprites/atlas.png + atlas.js). Sem atlas, cai no desenho por código. -----
  quadro(chave, dir) {
    if (!window.ATLAS || !ATLAS[chave]) return null;
    if (!Render.img) { Render.img = new Image(); Render.img.onload = () => Render.pronto = true; Render.img.src = 'sprites/atlas.png'; }
    if (!Render.pronto) return null;
    const q = ATLAS[chave].q; return q[dir % q.length] || q[0];
  }
  desenharQuadro(q, x, y, esc) { this.ctx.drawImage(Render.img, q[0], q[1], q[2], q[3], x - q[4] * esc, y - q[5] * esc, q[2] * esc, q[3] * esc); }
  spriteUnidade(u, fac, movendo) {
    const dir = a => ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8, ESC = 0.5;
    const balanco = movendo && u.classe !== 'veiculo' ? Math.abs(Math.sin(this.j.t * 12 + u.id)) * 1.5 : 0;
    if (u.chave === 'veiculo' || (u.design && UNIDADES[u.chave] && UNIDADES[u.chave].visual && !this.quadro(fac + '/' + u.chave, 0))) {
      const q = this.quadro(fac + '/chassi_' + u.design.chassis, dir(u.ang)), t = this.quadro(fac + '/torre_' + u.design.arma, dir(u.angTorre));
      if (!q || !t) return false;
      const ctx = this.ctx, tt = this.j.t;
      if (movendo) for (let k = 0; k < 3; k++) { // poeira atrás do veículo
        const a = (tt * 2.2 + k / 3 + u.id * 0.17) % 1, d = 12 + a * 14;
        ctx.fillStyle = `rgba(200,170,130,${0.55 * (1 - a)})`; ctx.beginPath(); ctx.arc(-Math.cos(u.ang) * d, -Math.sin(u.ang) * d * 0.77 + 3, 3 + a * 5, 0, 7); ctx.fill();
      }
      this.desenharQuadro(q, 0, 0, ESC);
      const topo = { leve: 0.46, medio: 0.6, pesado: 0.76 }[u.design.chassis] * Math.cos(50 * Math.PI / 180) * 36 * ESC;
      this.desenharQuadro(t, 0, -topo, ESC);
      if (u.hp < u.hpMax * 0.4) for (let k = 0; k < 3; k++) { // fumaça de avaria
        const a = (tt * 0.8 + k / 3 + u.id * 0.31) % 1;
        ctx.fillStyle = `rgba(30,27,26,${0.85 * (1 - a * 0.8)})`; ctx.beginPath(); ctx.arc(Math.sin(k * 2.1 + u.id) * 4 + a * 6, -topo - 4 - a * 26, 4 + a * 9, 0, 7); ctx.fill();
      }
      return true;
    }
    const q = this.quadro(fac + '/' + u.chave, dir(u.ang)) || (UNIDADES[u.chave] && UNIDADES[u.chave].faccao ? this.quadro(UNIDADES[u.chave].faccao + '/' + u.chave, dir(u.ang)) : null);
    if (!q) return false;
    const tiro = this.j.t - u.ultimoTiro, recuo = tiro < 0.12 ? (1 - tiro / 0.12) * 1.5 : 0;
    this.desenharQuadro(q, -Math.cos(u.ang) * recuo, -balanco - Math.sin(u.ang) * recuo * 0.77, ESC);
    if (tiro < 0.07 && u.chave !== 'operario') { // brilho na ponta da arma
      const d = u.chave === 'atirador' ? 15 : u.chave === 'bazuqueiro' ? 12 : 10, fx = Math.cos(u.ang) * d, fy = Math.sin(u.ang) * d * 0.77 - 11, ctx = this.ctx;
      ctx.fillStyle = u.chave === 'bazuqueiro' ? 'rgba(255,150,60,.9)' : 'rgba(255,235,150,.95)'; ctx.beginPath(); ctx.arc(fx, fy, u.chave === 'bazuqueiro' ? 4 : 2.5, 0, 7); ctx.fill();
    }
    if (u.chave === 'operario' && u.carga > 0) { this.ctx.fillStyle = RECURSOS[u.cargaRec].cor; this.ctx.fillRect(-3, -16, 6, 5); }
    return true;
  }
  spritePredio(p, fac, x, y, w) {
    const q = this.quadro(fac + '/' + p.chave, 0);
    if (!q) return false;
    const cx = x + w / 2, cy = y + w / 2, ctx = this.ctx;
    if (p.pronto) { this.desenharQuadro(q, cx, cy, 0.5); return true; }
    // em construção: o prédio "sobe" de baixo para cima dentro de um andaime
    const f = Math.max(0.08, p.progresso || 0), esc = 0.5, alto = q[3] * esc, topo = cy - q[5] * esc;
    ctx.save(); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 3, y + 5, w - 4, w - 4);
    ctx.beginPath(); ctx.rect(x - 20, topo + alto * (1 - f), w + 40, alto * f + 2); ctx.clip();
    this.desenharQuadro(q, cx, cy, esc); ctx.restore();
    // postes e tábuas do andaime
    const h = Math.max(10, Math.min(alto * 0.35, w * 0.6)), ys = y + w - 2;
    ctx.save(); ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 1.5;
    for (const px of [x + 3, x + w - 3]) for (const py of [y + 4, ys]) { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - h); ctx.stroke(); }
    ctx.strokeStyle = '#8a6a32'; ctx.lineWidth = 2;
    for (let k = 1; k <= 3; k++) { const yy = ys - h * k / 3; ctx.beginPath(); ctx.moveTo(x + 3, yy); ctx.lineTo(x + w - 3, yy); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(201,162,74,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 3, ys); ctx.lineTo(x + w - 3, ys - h); ctx.stroke();
    // poeira de obra
    const t = this.j.t;
    for (let k = 0; k < 3; k++) { const a = (t * 0.7 + k / 3 + p.id * 0.13) % 1; ctx.fillStyle = `rgba(190,170,140,${0.35 * (1 - a)})`; ctx.beginPath(); ctx.arc(x + w * (0.25 + 0.25 * k), ys - a * 18, 3 + a * 6, 0, 7); ctx.fill(); }
    ctx.restore();
    return true;
  }
  // escombros de prédio destruído: blocos espalhados, pedaços de parede e fumaça nos primeiros segundos
  ruina(s) {
    const ctx = this.ctx, w = s.tam * TILE, x = P(s.x) - w / 2, y = P(s.y) - w / 2;
    let sem = s.semente * 9301 + 49297; const rnd = () => (sem = (sem * 9301 + 49297) % 233280) / 233280;
    const parede = s.fac === 'robos' ? ['#3c3842', '#57525e'] : ['#7d776c', '#a39b8a'];
    ctx.save(); ctx.globalAlpha = Math.min(1, s.t / 10);
    ctx.fillStyle = 'rgba(20,15,12,.55)'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + w / 2, w * 0.55, w * 0.45, 0, 0, 7); ctx.fill();
    for (let k = 0; k < s.tam * 7; k++) {
      const bx = x + rnd() * w, by = y + rnd() * w, bw = 3 + rnd() * 7, bh = 3 + rnd() * 5;
      ctx.fillStyle = parede[k % 2]; ctx.fillRect(bx, by, bw, bh); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(bx, by + bh - 1.5, bw, 1.5);
    }
    for (let k = 0; k < 2; k++) { // pedaços de parede ainda de pé
      const bx = x + w * (0.2 + 0.5 * k) + rnd() * 6, by = y + w * (0.3 + 0.3 * rnd());
      ctx.fillStyle = parede[1]; ctx.beginPath(); ctx.moveTo(bx, by + 8); ctx.lineTo(bx, by - 6 - rnd() * 6); ctx.lineTo(bx + 5, by - 2); ctx.lineTo(bx + 10, by - 9); ctx.lineTo(bx + 12, by + 8); ctx.closePath(); ctx.fill();
    }
    if (s.t > 55) { const v = (s.t - 55) / 35, t = this.j.t; // fumaça
      for (let k = 0; k < 4; k++) { const a = (t * 0.4 + k / 4) % 1; ctx.fillStyle = `rgba(60,55,50,${0.45 * v * (1 - a)})`; ctx.beginPath(); ctx.arc(x + w * (0.3 + 0.15 * k), y + w * 0.5 - a * 40, 5 + a * 12, 0, 7); ctx.fill(); } }
    ctx.restore();
  }

  unidade(u, sel) {
    const ctx = this.ctx, j = this.j, fac = j.times[u.time].faccao, F = FACCOES[fac], x = P(u.x), y = P(u.y), r = u.raio * TILE;
    if (sel) { ctx.strokeStyle = '#7dff8a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y + 2, r + 4, (r + 4) * 0.8, 0, 0, 7); ctx.stroke(); }
    ctx.save(); ctx.translate(x, y);
    if (u.invisivel) ctx.globalAlpha = u.time === 0 ? 0.55 : 0.8;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(3, 4, r, r * 0.8, 0, 0, 7); ctx.fill();
    const movendo = u.caminho.length > 0;
    if (this.spriteUnidade(u, fac, movendo)) { /* sprite 3D do Blender */ } else if (u.classe !== 'veiculo' && u.classe !== 'cavalaria') {
      ctx.rotate(u.ang);
      const passo = movendo ? Math.sin(j.t * 14 + u.id) * 3 : 0;
      ctx.fillStyle = '#222'; ctx.fillRect(-3 + passo, -5, 5, 3); ctx.fillRect(-3 - passo, 2, 5, 3);
      const corpo = u.chave === 'operario' ? (fac === 'humanos' ? '#c08a3a' : '#7a7480') : (fac === 'humanos' ? '#55624a' : '#55505e');
      ctx.fillStyle = corpo; ctx.beginPath(); ctx.ellipse(0, 0, 5, 7, 0, 0, 7); ctx.fill();
      ctx.fillStyle = F.cor; ctx.fillRect(-4, -6, 3, 12);
      const trab = j.t - (u.trabalhando || -9) < 0.3;
      if (u.chave === 'operario') {
        ctx.save(); ctx.translate(4, 3); if (trab) ctx.rotate(Math.sin(j.t * 16) * 0.8);
        ctx.fillStyle = '#777'; ctx.fillRect(0, -1, 8, 2); ctx.fillStyle = '#bbb'; ctx.fillRect(7, -3, 2, 6); ctx.restore();
        if (u.carga > 0) { ctx.fillStyle = RECURSOS[u.cargaRec].cor; ctx.fillRect(-9, -4, 5, 8); }
      } else if (u.chave === 'bazuqueiro') { ctx.fillStyle = '#5a5a5a'; ctx.fillRect(-4, 3, 15, 4); }
      else if (u.chave === 'atirador') { ctx.fillStyle = '#222'; ctx.fillRect(1, 2, 15, 1.6); ctx.fillRect(6, 1, 3, 3); }
      else if (u.chave === 'soldado') { ctx.fillStyle = '#222'; ctx.fillRect(2, 1, 9, 2.4); }
      const cab = fac === 'humanos' ? (u.chave === 'operario' ? '#f0c020' : '#e0b38a') : '#c9c9d6';
      ctx.fillStyle = cab; ctx.beginPath(); ctx.arc(1, 0, 3.4, 0, 7); ctx.fill();
      if (fac === 'robos') { ctx.fillStyle = '#ff3a2a'; ctx.fillRect(2.5, -1, 2, 2); }
      if (u.chave === 'espiao') { ctx.strokeStyle = F.corClara; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.stroke(); }
    } else if (u.classe === 'cavalaria') { // moto flutuante (batedor) e moto blindada
      ctx.rotate(u.ang);
      const L = u.chave === 'blindado' ? 13 : 11, flut = Math.sin(j.t * 6 + u.id) * 1;
      ctx.fillStyle = movendo ? 'rgba(120,200,255,.35)' : 'rgba(120,200,255,.15)'; ctx.beginPath(); ctx.ellipse(-L * 0.8, 0, 5, 3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = fac === 'humanos' ? '#6f7a68' : '#4a4550'; this.forma(fac, -L, -5 + flut * 0.3, L * 2, 10, 4); ctx.fill();
      ctx.fillStyle = F.cor; ctx.fillRect(-L * 0.6, -5, L * 0.5, 10);
      if (u.chave === 'blindado') { ctx.fillStyle = '#999'; ctx.fillRect(-L * 0.9, -7, L * 1.6, 2); ctx.fillRect(-L * 0.9, 5, L * 1.6, 2); ctx.fillStyle = '#222'; ctx.fillRect(L * 0.4, -1.5, 9, 3); }
      ctx.fillStyle = fac === 'humanos' ? '#e0b38a' : '#c9c9d6'; ctx.beginPath(); ctx.arc(-1, 0, 3.2, 0, 7); ctx.fill();
    } else {
      ctx.rotate(u.ang);
      const ch = u.design.chassis;
      const L = r * 1.25, W = r * 0.95;
      const lagarta = (yy, h) => {
        ctx.fillStyle = '#1f1d1c'; ctx.fillRect(-L, yy, L * 2, h);
        ctx.fillStyle = '#3d3a38'; const off = movendo ? (j.t * 30) % 6 : 0;
        for (let k = -L + off; k < L; k += 6) ctx.fillRect(k, yy, 2, h);
      };
      if (ch === 'leve' && fac === 'robos') {
        ctx.strokeStyle = '#2a2730'; ctx.lineWidth = 2.5;
        for (let k = 0; k < 4; k++) { const a = (k < 2 ? -1 : 1) * (0.6 + (k % 2) * 1.6) + (movendo ? Math.sin(j.t * 12 + k) * 0.25 : 0); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.5); ctx.stroke(); }
        ctx.fillStyle = '#4a4550'; ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, 7); ctx.fill();
      } else if (ch === 'leve') {
        ctx.fillStyle = '#1f1d1c'; for (const [a, b] of [[-0.7, -1], [0.7, -1], [-0.7, 1], [0.7, 1]]) ctx.fillRect(a * L - 3, b * W - (b > 0 ? 0 : 2), 7, 3);
        ctx.fillStyle = '#7d8a6a'; ctx.beginPath(); ctx.roundRect(-L, -W * 0.8, L * 2, W * 1.6, 4); ctx.fill();
      } else {
        lagarta(-W, W * 0.5); lagarta(W * 0.5, W * 0.5);
        ctx.fillStyle = fac === 'humanos' ? '#6f7a68' : '#4a4550';
        this.forma(fac, -L * 0.9, -W * 0.65, L * 1.8, W * 1.3, 3); ctx.fill();
        if (ch === 'pesado') { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-L * 0.9, -2, L * 1.8, 4); }
      }
      ctx.fillStyle = F.cor; ctx.fillRect(-L * 0.85, -W * 0.6, 4, W * 1.2);
      const md = u.design.modulo;
      if (md === 'blindagem') { ctx.fillStyle = '#8a8a8a'; ctx.fillRect(-L * 0.9, -W * 0.75, L * 1.6, 3); ctx.fillRect(-L * 0.9, W * 0.75 - 3, L * 1.6, 3); }
      if (md === 'reparo') { ctx.fillStyle = '#3cff6a'; ctx.fillRect(-L * 0.6, -1.5, 7, 3); ctx.fillRect(-L * 0.6 + 2, -3.5, 3, 7); }
      ctx.rotate(u.angTorre - u.ang);
      const arma = u.design.arma;
      ctx.fillStyle = fac === 'humanos' ? '#59644f' : '#38343e';
      this.forma(fac, -W * 0.55, -W * 0.5, W * 1.1, W, 3); ctx.fill();
      const recuo = j.t - u.ultimoTiro < 0.1 ? -3 : 0;
      if (arma === 'metralhadora') { ctx.fillStyle = '#222'; ctx.fillRect(4 + recuo, -3, r * 1.1, 2); ctx.fillRect(4 + recuo, 1, r * 1.1, 2); }
      if (arma === 'canhao') { ctx.fillStyle = '#2a2a2a'; ctx.fillRect(4 + recuo, -2.5, r * (ch === 'pesado' ? 1.6 : 1.3), 5); }
      if (arma === 'missil') { ctx.fillStyle = '#5a5a5a'; ctx.fillRect(-2, -W * 0.55, 10, W * 0.4); ctx.fillRect(-2, W * 0.15, 10, W * 0.4); ctx.fillStyle = '#ff5a2a'; ctx.fillRect(7, -W * 0.5, 2, W * 0.3); ctx.fillRect(7, W * 0.2, 2, W * 0.3); }
      if (arma === 'laser') { ctx.fillStyle = '#333'; ctx.fillRect(3, -2, r * 1.2, 4); ctx.fillStyle = F.corClara; ctx.beginPath(); ctx.arc(3 + r * 1.2, 0, 3, 0, 7); ctx.fill(); }
      if (md === 'radar') { ctx.save(); ctx.rotate(j.t * 3); ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(-3, 0, 4, -1, 1); ctx.stroke(); ctx.restore(); }
    }
    ctx.restore();
    if (sel || u.hp < u.hpMax) this.barra(x - r, y - r - 8, r * 2, u.hp / u.hpMax);
  }

  minimapa() {
    const g = this.mctx, j = this.j, m = j.mapa, me = j.times[0], W = this.mini.width, s = W / m.L;
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    g.drawImage(this.miniBase, 0, 0, W, W);
    for (let k = 0; k < m.L * m.A; k++) if (m.recTipo[k] && me.expl[k]) { g.fillStyle = RECURSOS[TIPO_REC[m.recTipo[k]]].cor; g.fillRect((k % m.L) * s, ((k / m.L) | 0) * s, s, s); }
    for (const p of j.predios) if (p.time === 0 || this.explorado(p)) { g.fillStyle = FACCOES[j.times[p.time].faccao].cor; g.fillRect(p.tx * s, p.ty * s, p.tam * s, p.tam * s); }
    for (const u of j.unidades) if (u.time === 0 || j.visivelPara(0, u)) { g.fillStyle = u.time === 0 ? FACCOES[me.faccao].corClara : FACCOES[j.times[1].faccao].corClara; g.fillRect(u.x * s - 1, u.y * s - 1, 2.5, 2.5); }
    g.globalAlpha = 1; g.imageSmoothingEnabled = true;
    g.drawImage(this.nevoa, 0, 0, W, W);
    const c = this.cam;
    g.strokeStyle = '#fff'; g.lineWidth = 1;
    g.strokeRect(c.x / TILE * s, c.y / TILE * s, this.cv.width / c.z / TILE * s, this.cv.height / c.z / TILE * s);
    for (const e of j.eventos) if (e.alerta && j.t - e.t < 3 && e.x != null) { g.strokeStyle = `rgba(255,60,60,${1 - (j.t - e.t) / 3})`; g.beginPath(); g.arc(e.x * s, e.y * s, 4 + (j.t - e.t) * 6, 0, 7); g.stroke(); }
  }
}
