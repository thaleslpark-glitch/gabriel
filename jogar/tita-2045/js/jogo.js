// Núcleo do jogo (regras do Age of Empires, tema Outlive): recursos, operários,
// construção, população, eras, produção, pesquisas, combate e visão.
'use strict';

const somarCusto = (...cs) => { const r = {}; for (const c of cs) for (const k in c) r[k] = (r[k] || 0) + c[k]; return r; };

class Jogo {
  constructor(op) {
    this.mapa = new Mapa(96, 96, op.semente || 12345);
    this.t = 0; this.proxId = 1;
    this.ents = new Map(); this.unidades = []; this.predios = [];
    this.sucatas = []; this.projeteis = []; this.efeitos = []; this.eventos = [];
    this.fim = null;
    if (op.trocarBases) this.mapa.bases.reverse(); // só para testes: separa vantagem do lado do mapa da vantagem do time
    // inimigo: escolhido no menu, ou sorteado entre as outras facções (nunca a mesma: a cor do time é a da facção)
    const fj = op.faccao || 'humanos', outras = Object.keys(FACCOES).filter(f => f !== fj);
    const fi = op.inimigo && op.inimigo !== fj && FACCOES[op.inimigo] ? op.inimigo : outras[(op.semente || 0) % outras.length];
    this.dificuldade = op.dificuldade || 'normal';
    const bonusIa = { facil: 0.8, normal: 1, dificil: 1.25 }[this.dificuldade];
    const n = this.mapa.L * this.mapa.A;
    const time = (id, faccao, ia, mult) => ({ id, faccao, ia, mult, rec: { ...CONFIG.inicial }, pesq: {}, era: 1,
      vis: new Uint8Array(n), expl: new Uint8Array(n), pop: 0, popMax: 0, coletado: { bio: 0, ferro: 0, uranio: 0, silicio: 0 } });
    this.times = [time(0, fj, false, 1), time(1, fi, true, bonusIa)];
    this.revelarTudo = false;
    this.mapa.bases.forEach((b, t) => {
      const hq = this.criarPredio(t, 'hq', b.x - 1, b.y - 1, true);
      const s = t === 0 ? 1 : -1; // time 1 fica no canto oposto: posições espelhadas
      for (let k = 0; k < 3; k++) this.criarUnidade(t, 'operario', null, hq.x + s * (-1 + k), hq.y + s * 2.3);
      this.criarUnidade(t, 'batedor', null, hq.x + s * 2.4, hq.y - s * 2.2);
    });
    this.atualizarPop();
    this.atualizarVisao();
  }

  // ---------- recursos ----------
  pode(time, c) { const R = this.times[time].rec; return LISTA_REC.every(r => (R[r] || 0) >= (c[r] || 0)); }
  pagar(time, c) { if (!this.pode(time, c)) return false; const R = this.times[time].rec; for (const r in c) R[r] -= c[r]; return true; }
  devolver(time, c) { const R = this.times[time].rec; for (const r in c) R[r] += c[r]; }

  // ---------- criação ----------
  criarPredio(time, chave, tx, ty, pronto) {
    const d = PREDIOS[chave], id = this.proxId++, T = this.times[time];
    const hpMax = Math.round(d.hp * (CONFIG.vidaPredios || 1) * (T.pesq.muralhas ? 1.3 : 1));
    const p = { id, tipo: 'p', classe: 'predio', time, chave, tam: d.tam, tx, ty, x: tx + d.tam / 2 - 0.5, y: ty + d.tam / 2 - 0.5,
      hpMax, hp: pronto ? hpMax : 1, arm: d.arm.slice(), visao: d.visao, raio: 0,
      pronto: !!pronto, progresso: pronto ? 1 : 0, fila: [], prod: null, rally: null, cd: 0, alvo: null, ultimoDano: -99, cont: 0, nAnt: 1 };
    if (d.arma) p.arma = { ...d.arma, bonus: {} };
    if (chave === 'fazenda') p.comida = Math.round(d.comida * (FACCOES[T.faccao].bonus.comidaFazenda || 1)) + (T.pesq.adubo ? 150 : 0);
    const m = this.mapa;
    for (let y = ty; y < ty + d.tam; y++) for (let x = tx; x < tx + d.tam; x++) { if (d.passavel) m.faz[m.i(x, y)] = id; else m.ocup[m.i(x, y)] = id; }
    if (!d.passavel) for (const u of this.unidades) if (u.x > tx - 0.6 && u.x < tx + d.tam - 0.4 && u.y > ty - 0.6 && u.y < ty + d.tam - 0.4) {
      const l = m.livrePerto(u.x, u.y, 6); if (l) { u.x = l.x; u.y = l.y; u.caminho = []; }
    }
    this.ents.set(id, p); this.predios.push(p);
    return p;
  }

  statsUnidade(time, chave, design) {
    const T = this.times[time], P = T.pesq;
    let s;
    if (chave === 'veiculo') {
      const c = CHASSIS[design.chassis], a = ARMAS[design.arma], m = MODULOS[design.modulo];
      s = { classe: 'veiculo', hpMax: Math.round(c.hp * (m.hpMult || 1)), vel: c.vel * (m.velMult || 1), arm: c.arm.slice(), raio: c.raio,
        visao: c.visao + (m.visaoMais || 0), custo: somarCusto(c.custo, a.custo, m.custo), tempo: c.tempo + 5, regen: m.regen || 0,
        arma: { ...a, alcance: a.alcance + (m.alcanceMais || 0), bonus: { ...a.bonus } } };
    } else {
      const d = UNIDADES[chave];
      s = { classe: d.classe, hpMax: d.hp, vel: d.vel, arm: d.arm.slice(), raio: d.raio, visao: d.visao, custo: { ...d.custo }, tempo: d.tempo,
        regen: d.regen || 0, invisivel: !!d.invisivel, arma: d.arma ? { ...d.arma, bonus: { ...(d.arma.bonus || {}) } } : null };
      if (chave === 'operario') { if (P.tear) s.hpMax += 15; if (P.carrinho) s.vel *= 1.1; }
    }
    const B = FACCOES[T.faccao].bonus; // bônus da facção, como as civilizações do AoE
    if (B.vidaInfantaria && (s.classe === 'infantaria' || s.classe === 'atirador')) s.hpMax = Math.round(s.hpMax * B.vidaInfantaria);
    if (B.velocidade) s.vel *= B.velocidade;
    if (B.regen && s.classe !== 'operario') s.regen = (s.regen || 0) + B.regen; // Aliens: carne que se refaz
    if (s.classe !== 'operario') {
      if (s.arma && s.classe !== 'veiculo') s.arma.dano += (P.armas1 ? 1 : 0) + (P.armas2 ? 2 : 0);
      if (s.classe !== 'veiculo') { if (P.blindagem1) { s.arm[0]++; s.arm[1]++; } if (P.blindagem2) { s.arm[0]++; s.arm[1] += 2; } }
    }
    return s;
  }

  criarUnidade(time, chave, design, x, y) {
    const id = this.proxId++, s = this.statsUnidade(time, chave, design);
    const u = { ...s, id, tipo: 'u', time, chave, design: design ? { ...design } : (UNIDADES[chave] && UNIDADES[chave].visual ? { ...UNIDADES[chave].visual } : null), x, y, hp: s.hpMax,
      ang: time ? Math.PI * 1.25 : Math.PI * 0.25, ordens: [], caminho: [], cd: Math.random() * 0.5, alvo: null, guarda: null,
      recuo: false, carga: 0, cargaRec: null, col: null, ultimoDano: -99, ultimoTiro: -99, travado: 0, ultimaPos: { x, y }, pensar: Math.random() * 0.3 };
    u.angTorre = u.ang;
    this.ents.set(id, u); this.unidades.push(u);
    return u;
  }

  aplicarPesquisas(time) {
    for (const u of this.unidades) if (u.time === time) {
      const s = this.statsUnidade(time, u.chave, u.design), f = u.hp / u.hpMax;
      Object.assign(u, { hpMax: s.hpMax, vel: s.vel, arm: s.arm, arma: s.arma }); u.hp = s.hpMax * f;
    }
    if (this.times[time].pesq.muralhas) for (const p of this.predios) if (p.time === time && !p.reforcado) { p.reforcado = true; const f = p.hp / p.hpMax; p.hpMax = Math.round(p.hpMax * 1.3); p.hp = p.hpMax * f; }
  }

  // ---------- consultas ----------
  temPredio(time, chave) { return this.predios.some(p => p.time === time && p.chave === chave && p.pronto); }
  eraPredio(chave) { return PREDIOS[chave].eraConstruir || PREDIOS[chave].era; }
  podeConstruir(time, chave) {
    const d = PREDIOS[chave], T = this.times[time];
    return T.era >= this.eraPredio(chave) && (d.req || []).every(r => this.temPredio(time, r));
  }
  hqDe(time, perto) {
    let melhor = null, md = 1e9;
    for (const p of this.predios) if (p.time === time && p.chave === 'hq' && p.pronto) { const d = perto ? Math.hypot(p.x - perto.x, p.y - perto.y) : 0; if (d < md) { md = d; melhor = p; } }
    return melhor;
  }
  distEnt(a, b) {
    if (b.tipo === 'p') {
      const dx = Math.max(b.tx - 0.5 - a.x, 0, a.x - (b.tx + b.tam - 0.5)), dy = Math.max(b.ty - 0.5 - a.y, 0, a.y - (b.ty + b.tam - 0.5));
      return Math.hypot(dx, dy);
    }
    return Math.max(0, Math.hypot(a.x - b.x, a.y - b.y) - (b.raio || 0));
  }
  alcance(u) { return u.arma.alcance + (u.raio || 0); }
  visivelPara(time, e) {
    if (e.time === time) return true;
    const m = this.mapa, V = this.times[time].vis;
    if (e.tipo === 'p') {
      for (let y = e.ty; y < e.ty + e.tam; y++) for (let x = e.tx; x < e.tx + e.tam; x++) if (V[m.i(x, y)]) return true;
      return false;
    }
    const tx = Math.round(e.x), ty = Math.round(e.y);
    if (!m.dentro(tx, ty) || !V[m.i(tx, ty)]) return false;
    if (e.invisivel) return this.detectado(e, time);
    return true;
  }
  detectado(e, time) {
    for (const o of this.unidades) if (o.time === time && Math.hypot(o.x - e.x, o.y - e.y) < 2.2) return true;
    for (const p of this.predios) if (p.time === time && p.arma && p.pronto && Math.hypot(p.x - e.x, p.y - e.y) < 4) return true;
    return false;
  }
  posicaoValida(time, chave, tx, ty) {
    const d = PREDIOS[chave], m = this.mapa;
    for (let y = ty; y < ty + d.tam; y++) for (let x = tx; x < tx + d.tam; x++) {
      if (!m.dentro(x, y) || x < 1 || y < 1 || x > m.L - 2 || y > m.A - 2) return false;
      const k = m.i(x, y);
      if (m.rocha[k] || m.ocup[k] || m.recTipo[k] || m.faz[k]) return false;
      if (!this.times[time].ia && !this.times[time].expl[k]) return false;
    }
    for (const u of this.unidades) if (u.time !== time && u.x > tx - 0.5 && u.x < tx + d.tam - 0.5 && u.y > ty - 0.5 && u.y < ty + d.tam - 0.5) return false;
    return true;
  }
  depositoPara(u, rec) {
    let melhor = null, md = 1e9;
    for (const p of this.predios) {
      if (p.time !== u.time || !p.pronto) continue;
      const d = PREDIOS[p.chave].deposito; if (!d || !d.includes(rec)) continue;
      const dd = this.distEnt(u, p); if (dd < md) { md = dd; melhor = p; }
    }
    return melhor;
  }
  capacidade(u) { return CONFIG.carga + (this.times[u.time].pesq.carrinho ? 5 : 0); }
  ritmo(u, rec) {
    const P = this.times[u.time].pesq;
    let r = RECURSOS[rec].ritmo;
    if (rec === 'bio' && FACCOES[this.times[u.time].faccao].bonus.ritmoBio) r *= FACCOES[this.times[u.time].faccao].bonus.ritmoBio;
    if (rec === 'bio' && P.colheita) r *= 1.2;
    if (rec === 'ferro' && P.brocas) r *= 1.2;
    if ((rec === 'uranio' || rec === 'silicio') && P.refino) r *= 1.15;
    if ((rec === 'ferro' || rec === 'silicio') && FACCOES[this.times[u.time].faccao].bonus.ritmoMinerio) r *= FACCOES[this.times[u.time].faccao].bonus.ritmoMinerio;
    return r * this.times[u.time].mult;
  }
  // texto do que falta para liberar o nível n (o prédio-chave)
  requerNivel(time, n) { return 'Requer ' + FACCOES[this.times[time].faccao].predios[PREDIO_NIVEL[n]]; }
  requisitoEra(time) {
    const T = this.times[time];
    const tipos = CONTA_ERA.filter(c => PREDIOS[c].era === T.era);
    const tem = tipos.filter(c => this.temPredio(time, c)).length;
    return { precisa: Math.min(2, tipos.length), tem, tipos };
  }
  avancando(time) { return this.predios.some(p => p.time === time && p.fila.some(f => f.era)); }
  pesquisando(time, chave) { return this.predios.some(p => p.time === time && p.fila.some(f => f.pesquisa === chave)); }
  atualizarPop() {
    for (const T of this.times) { T.pop = 0; T.popMax = 0; }
    for (const u of this.unidades) this.times[u.time].pop++;
    for (const p of this.predios) {
      const T = this.times[p.time];
      if (p.pronto && PREDIOS[p.chave].pop) T.popMax += PREDIOS[p.chave].pop;
      if (p.prod && p.prod.ativo && p.fila[0] && p.fila[0].chave) T.pop++;
    }
    for (const T of this.times) T.popMax = Math.min(CONFIG.popMax, T.popMax);
  }

  // ---------- comandos ----------
  construir(time, chave, tx, ty, operarios, enfileirar) {
    const d = PREDIOS[chave];
    if (!this.podeConstruir(time, chave) || !this.posicaoValida(time, chave, tx, ty)) return null;
    if (!this.pagar(time, d.custo)) return null;
    const p = this.criarPredio(time, chave, tx, ty, false);
    if (operarios && operarios.length) this.ordenar(operarios, { tipo: 'construir', predio: p }, enfileirar);
    return p;
  }
  construirLinha(time, chave, pts, operarios) {
    const feitos = [];
    for (const pt of pts) { const p = this.construir(time, chave, pt.x, pt.y, null); if (p) feitos.push(p); }
    if (operarios && operarios.length) feitos.forEach((p, i) => this.ordenar(operarios, { tipo: 'construir', predio: p }, i > 0));
    return feitos;
  }

  enfileirar(p, item) {
    const T = this.times[p.time];
    if (!p.pronto || p.fila.length >= 15) return false;
    let custo, tempo;
    if (item.era) {
      if (item.era !== T.era + 1 || this.avancando(p.time) || p.chave !== 'hq') return false;
      const r = this.requisitoEra(p.time); if (r.tem < r.precisa) return false;
      custo = ERAS[item.era - 1].custo; tempo = ERAS[item.era - 1].tempo;
    } else if (item.pesquisa) {
      const pq = PESQUISAS[item.pesquisa];
      if (T.pesq[item.pesquisa] || this.pesquisando(p.time, item.pesquisa) || T.era < pq.era || pq.predio !== p.chave) return false;
      if (pq.req && !T.pesq[pq.req]) return false;
      custo = pq.custo; tempo = pq.tempo;
    } else if (item.chave === 'veiculo') {
      const d = item.design;
      if (T.era < 3) return false;
      for (const o of [CHASSIS[d.chassis], ARMAS[d.arma], MODULOS[d.modulo]]) if (o.pesq && !T.pesq[o.pesq]) return false;
      const s = this.statsUnidade(p.time, 'veiculo', d); custo = s.custo; tempo = s.tempo;
    } else {
      const d = UNIDADES[item.chave];
      if (T.era < d.era || (item.chave === 'espiao' && !T.pesq.espionagem) || (d.faccao && d.faccao !== T.faccao)) return false;
      custo = d.custo; tempo = d.tempo;
    }
    if (!this.pagar(p.time, custo)) return false;
    p.fila.push({ ...item, custo, tempo });
    return true;
  }
  cancelar(p, idx) {
    const it = p.fila[idx]; if (!it) return;
    this.devolver(p.time, it.custo);
    p.fila.splice(idx, 1);
    if (idx === 0) p.prod = null;
  }

  ordenar(us, ordem, enfileirar) {
    const n = us.length, vaga = new Map();
    if (ordem.formacao && n > 1) {
      // formação (só nas ordens do jogador; o bot mantém o agrupamento antigo, já balanceado nas simulações): linhas de frente voltadas para o destino; quem aguenta pancada na frente, quem atira de longe atrás.
      // Dentro de cada linha, a vaga vai para quem já está daquele lado (ninguém cruza o caminho do outro).
      const mx = us.reduce((s, u) => s + u.x, 0) / n, my = us.reduce((s, u) => s + u.y, 0) / n;
      let dx = ordem.x - mx, dy = ordem.y - my; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const px = -dy, py = dx, lado = Math.max(2, Math.ceil(Math.sqrt(n * 1.6))), esp = 0.95;
      const alc = u => !u.arma ? 0.5 : (u.arma.alcance || 1);
      const ord = us.slice().sort((a, b) => alc(a) - alc(b));
      const linhas = Math.ceil(n / lado);
      for (let r = 0; r < linhas; r++) {
        const fila = ord.slice(r * lado, (r + 1) * lado).sort((a, b) => (a.x * px + a.y * py) - (b.x * px + b.y * py));
        fila.forEach((u, c) => {
          const lat = (c - (fila.length - 1) / 2) * esp, prof = ((linhas - 1) / 2 - r) * esp;
          vaga.set(u, { x: ordem.x + px * lat + dx * prof, y: ordem.y + py * lat + dy * prof });
        });
      }
    }
    us.forEach((u, k) => {
      let o = { ...ordem };
      if (vaga.has(u)) { const v = vaga.get(u); o.x = v.x; o.y = v.y; }
      else if ((o.tipo === 'mover' || o.tipo === 'atacarMover' || o.tipo === 'patrulha') && n > 1) {
        const lado = Math.ceil(Math.sqrt(n)), cx = k % lado, cy = Math.floor(k / lado);
        o.x += (cx - (lado - 1) / 2) * 0.9; o.y += (cy - (lado - 1) / 2) * 0.9;
      }
      delete o.formacao;
      if ((o.tipo === 'coletar' || o.tipo === 'construir' || o.tipo === 'reparar') && u.chave !== 'operario') {
        const alvo = o.predio || o.fazenda || o; o = { tipo: 'mover', x: alvo.x ?? u.x, y: alvo.y ?? u.y };
      }
      if (o.tipo === 'atacar' && !u.arma) o = { tipo: 'mover', x: o.alvo.x, y: o.alvo.y };
      if (o.tipo === 'patrulha') o.de = { x: u.x, y: u.y };
      if (o.tipo === 'coletar' && !o.fazenda) u.ultimaColeta = { rec: o.rec, x: o.x, y: o.y };
      if (o.tipo === 'coletar' && o.fazenda) u.ultimaColeta = { fazenda: o.fazenda, rec: 'bio' };
      if (enfileirar && u.ordens.length) u.ordens.push(o);
      else { this.largarFazenda(u); u.ordens = [o]; u.caminho = []; u.alvo = null; u.col = null; }
      u.guarda = null;
    });
  }
  largarFazenda(u) { for (const p of this.predios) if (p.fazendeiro === u) p.fazendeiro = null; }

  // ---------- atualização ----------
  passo(dt) {
    if (this.fim) return;
    this.t += dt;
    const v = dt * CONFIG.velJogo;
    for (const p of this.predios) { p.nAnt = Math.max(1, p.cont); p.cont = 0; }
    for (const p of this.predios.slice()) if (p.hp > 0) this.atualizarPredio(p, v);
    for (const u of this.unidades.slice()) if (u.hp > 0) this.atualizarUnidade(u, dt, v);
    this.separar(dt);
    this.atualizarProjeteis(dt);
    for (const e of this.efeitos) e.t += dt;
    this.efeitos = this.efeitos.filter(e => e.t < e.max);
    for (const s of this.sucatas) s.t -= dt;
    this.sucatas = this.sucatas.filter(s => s.t > 0);
    this.atualizarPop();
    if (Math.floor(this.t * 5) !== Math.floor((this.t - dt) * 5)) this.atualizarVisao();
    if (Math.floor(this.t) !== Math.floor(this.t - dt)) this.verificarFim();
  }

  atualizarPredio(p, v) {
    const T = this.times[p.time];
    if (!p.pronto) return;
    if (p.fila.length) {
      const it = p.fila[0];
      if (!p.prod) p.prod = { t: 0, ativo: false };
      const precisaPop = it.chave && !p.prod.ativo;
      if (precisaPop && T.pop >= T.popMax) { p.esperandoCasa = true; }
      else {
        p.esperandoCasa = false;
        if (it.chave && !p.prod.ativo) { p.prod.ativo = true; T.pop++; }
        p.prod.t += v;
        if (p.prod.t >= it.tempo) {
          p.fila.shift(); p.prod = null;
          if (it.era) {
            T.era = it.era;
            this.evento(p.time, `Avançamos para a ${ERAS[it.era - 1].nome}!`, p);
            this.som && this.som('era', p, true);
          } else if (it.pesquisa) {
            T.pesq[it.pesquisa] = true; this.aplicarPesquisas(p.time);
            this.evento(p.time, `Pesquisa concluída: ${PESQUISAS[it.pesquisa].nome}`, p);
            this.som && this.som('pesquisa', p, true);
          } else {
            const u = this.spawn(p, it.chave, it.design);
            this.irParaRally(u, p);
          }
        }
      }
    }
    if (p.arma) {
      p.cd -= v;
      if (!p.alvo || p.alvo.hp <= 0 || this.distEnt(p, p.alvo) > p.arma.alcance || !this.visivelPara(p.time, p.alvo)) p.alvo = this.procurarAlvo(p, p.arma.alcance);
      if (p.alvo && p.cd <= 0) { this.atirar(p, p.alvo); p.cd = p.arma.cad; }
    }
  }

  irParaRally(u, p) {
    const r = p.rally; if (!r) return;
    if (u.chave === 'operario') {
      const m = this.mapa, x = Math.round(r.x), y = Math.round(r.y);
      if (m.dentro(x, y) && m.recTipo[m.i(x, y)]) { this.ordenar([u], { tipo: 'coletar', rec: TIPO_REC[m.recTipo[m.i(x, y)]], x, y }); return; }
      const f = m.dentro(x, y) && m.faz[m.i(x, y)] && this.ents.get(m.faz[m.i(x, y)]);
      if (f && !f.fazendeiro) { this.ordenar([u], { tipo: 'coletar', fazenda: f, rec: 'bio' }); return; }
    }
    this.ordenar([u], { tipo: u.arma && u.chave !== 'operario' ? 'atacarMover' : 'mover', x: r.x, y: r.y });
  }

  spawn(p, chave, design) {
    const alvo = p.rally || { x: p.x, y: p.time === 0 ? p.ty + p.tam : p.ty - 1 };
    const ang = Math.atan2(alvo.y - p.y, alvo.x - p.x), raio = p.tam / 2 + 0.6;
    const l = this.mapa.livrePerto(p.x + Math.cos(ang) * raio, p.y + Math.sin(ang) * raio, 8) || { x: p.x, y: p.y + p.tam };
    const u = this.criarUnidade(p.time, chave, design, l.x, l.y);
    this.som && this.som('nova', u);
    return u;
  }

  procurarAlvo(e, raio) {
    let melhor = null, md = 1e9;
    for (const o of this.unidades) {
      if (o.time === e.time || o.hp <= 0) continue;
      const d = Math.hypot(o.x - e.x, o.y - e.y);
      if (d > raio + 2 || d >= md) continue;
      if (this.distEnt(e, o) > raio || !this.visivelPara(e.time, o)) continue;
      const dd = d - (o.arma && o.classe !== 'operario' ? 1.5 : 0);
      if (dd < md) { md = dd; melhor = o; }
    }
    if (melhor) return melhor;
    for (const p of this.predios) {
      if (p.time === e.time) continue;
      const d = this.distEnt(e, p) + (p.chave === 'muralha' ? 3 : 0);
      if (d <= raio && d < md && this.visivelPara(e.time, p)) { md = d; melhor = p; }
    }
    return melhor;
  }

  // ---------- unidades ----------
  atualizarUnidade(u, dt, v) {
    if (u.regen && this.t - u.ultimoDano > 3) u.hp = Math.min(u.hpMax, u.hp + u.regen * dt);
    u.cd -= v;
    const o = u.ordens[0];
    if (!o) { this.ocioso(u, dt); return; }
    switch (o.tipo) {
      case 'mover':
        if (this.andar(u, o.x, o.y, dt)) this.proxOrdem(u);
        break;
      case 'atacar': {
        const a = o.alvo;
        if (!a || a.hp <= 0 || (a.tipo === 'u' && !this.visivelPara(u.time, a))) { this.proxOrdem(u); break; }
        if (this.distEnt(u, a) <= this.alcance(u)) { u.caminho = []; this.mirarAtirar(u, a, dt); }
        else this.andar(u, a.x, a.y, dt, true);
        break;
      }
      case 'atacarMover':
      case 'patrulha': {
        if (u.arma) {
          u.pensar -= dt;
          if (u.alvo && (u.alvo.hp <= 0 || !this.visivelPara(u.time, u.alvo) || this.distEnt(u, u.alvo) > u.visao + 1)) u.alvo = null;
          if (!u.alvo && u.pensar <= 0) { u.pensar = 0.3; u.alvo = this.procurarAlvo(u, u.visao); if (u.alvo) u.caminho = []; }
          if (u.alvo) {
            if (this.distEnt(u, u.alvo) <= this.alcance(u)) { u.caminho = []; this.mirarAtirar(u, u.alvo, dt); }
            else this.andar(u, u.alvo.x, u.alvo.y, dt, true);
            break;
          }
        }
        if (this.andar(u, o.x, o.y, dt)) {
          if (o.tipo === 'patrulha') { u.ordens.shift(); u.ordens.push({ tipo: 'patrulha', x: o.de.x, y: o.de.y, de: { x: o.x, y: o.y } }); u.caminho = []; }
          else this.proxOrdem(u);
        }
        break;
      }
      case 'coletar': this.coletar(u, o, dt, v); break;
      case 'construir': this.construirPasso(u, o, dt, v); break;
      case 'reparar': this.repararPasso(u, o, dt, v); break;
      default: this.proxOrdem(u);
    }
  }

  proxOrdem(u) { u.ordens.shift(); u.caminho = []; u.alvo = null; u.col = null; if (!u.ordens.length) u.guarda = { x: u.x, y: u.y }; }

  ocioso(u, dt) {
    if (!u.arma || u.classe === 'operario') return;
    if (!u.guarda) u.guarda = { x: u.x, y: u.y };
    u.pensar -= dt;
    if (u.alvo && (u.alvo.hp <= 0 || !this.visivelPara(u.time, u.alvo))) u.alvo = null;
    if (u.alvo && Math.hypot(u.x - u.guarda.x, u.y - u.guarda.y) > 8) u.alvo = null;
    if (!u.alvo && u.pensar <= 0) { u.pensar = 0.35; u.alvo = this.procurarAlvo(u, u.visao); }
    if (u.alvo) {
      if (this.distEnt(u, u.alvo) <= this.alcance(u)) { u.caminho = []; this.mirarAtirar(u, u.alvo, dt); }
      else this.andar(u, u.alvo.x, u.alvo.y, dt, true);
    } else if (Math.hypot(u.x - u.guarda.x, u.y - u.guarda.y) > 0.6) this.andar(u, u.guarda.x, u.guarda.y, dt);
  }

  mirarAtirar(u, a, dt) {
    const ang = Math.atan2(a.y - u.y, a.x - u.x);
    u.angTorre = girar(u.angTorre, ang, 6 * dt);
    if (u.classe !== 'veiculo') u.ang = u.angTorre;
    if (u.cd <= 0 && Math.abs(difAng(u.angTorre, ang)) < 0.35) { this.atirar(u, a); u.cd = u.arma.cad; }
  }

  andar(u, x, y, dt, perseguindo) {
    const m = this.mapa;
    const dFinal = Math.hypot(x - u.x, y - u.y);
    if (dFinal < 0.25) { u.caminho = []; return true; }
    const precisa = !u.caminho.length || !u.destino || Math.hypot(u.destino.x - x, u.destino.y - y) > (perseguindo ? 1.5 : 0.3);
    if (precisa) {
      if (m.linhaLivre(u.x, u.y, x, y) && m.livre(Math.round(x), Math.round(y))) u.caminho = [{ x, y }];
      else { u.caminho = m.caminho(u.x, u.y, x, y); if (u.caminho.length && m.livre(Math.round(x), Math.round(y))) u.caminho[u.caminho.length - 1] = { x, y }; }
      u.destino = { x, y };
      if (!u.caminho.length) return true;
    }
    const alvo = u.caminho[0];
    const dx = alvo.x - u.x, dy = alvo.y - u.y, d = Math.hypot(dx, dy);
    const ultimo = u.caminho.length === 1;
    if (d < (ultimo ? 0.12 : 0.4)) { u.caminho.shift(); if (!u.caminho.length) return true; return false; }
    const ang = Math.atan2(dy, dx);
    const veic = u.classe === 'veiculo';
    u.ang = girar(u.ang, ang, (veic ? 5 : 12) * dt);
    if (veic) u.angTorre = girar(u.angTorre, u.alvo ? Math.atan2(u.alvo.y - u.y, u.alvo.x - u.x) : u.ang, 5 * dt); else u.angTorre = u.ang;
    const frente = Math.max(0.25, Math.cos(difAng(u.ang, ang)));
    const vel = u.vel * CONFIG.velJogo * (u.carga > 0 && u.chave === 'operario' ? 0.95 : 1);
    const passo = Math.min(d, vel * dt * frente);
    const nx = u.x + Math.cos(u.ang) * passo, ny = u.y + Math.sin(u.ang) * passo;
    if (m.livre(Math.round(nx), Math.round(ny))) { u.x = nx; u.y = ny; }
    else if (m.livre(Math.round(nx), Math.round(u.y))) u.x = nx;
    else if (m.livre(Math.round(u.x), Math.round(ny))) u.y = ny;
    u.travado += dt;
    if (u.travado > 1.2) {
      if (Math.hypot(u.x - u.ultimaPos.x, u.y - u.ultimaPos.y) < 0.3) { u.caminho = []; u.destino = null; if (dFinal < 1.6) return true; }
      u.travado = 0; u.ultimaPos = { x: u.x, y: u.y };
    }
    return false;
  }

  separar(dt) {
    const us = this.unidades, m = this.mapa;
    for (let i = 0; i < us.length; i++) {
      const a = us[i];
      for (let j = i + 1; j < us.length; j++) {
        const b = us[j];
        const dx = b.x - a.x, dy = b.y - a.y, r = (a.raio + b.raio) * 0.9;
        if (dx > r || dx < -r || dy > r || dy < -r) continue;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d < r) {
          // operários trabalhando quase não empurram (vários juntos na mesma mina)
          const trab = (u) => u.col && (u.col.estado === 'coletar') || (u.ordens[0] && u.ordens[0].tipo === 'construir' && !u.caminho.length);
          const emp = (r - d) * 0.5 * Math.min(1, dt * 10) * (trab(a) && trab(b) ? 0.15 : 1), nx = dx / d, ny = dy / d;
          const aParado = !a.caminho.length, bParado = !b.caminho.length;
          const fa = aParado && !bParado ? 1.6 : bParado && !aParado ? 0.4 : 1;
          const ax = a.x - nx * emp * fa, ay = a.y - ny * emp * fa, bx = b.x + nx * emp * (2 - fa), by = b.y + ny * emp * (2 - fa);
          if (m.livre(Math.round(ax), Math.round(ay))) { a.x = ax; a.y = ay; }
          if (m.livre(Math.round(bx), Math.round(by))) { b.x = bx; b.y = by; }
        }
      }
      if (!m.livre(Math.round(a.x), Math.round(a.y))) { const l = m.livrePerto(a.x, a.y, 4); if (l) { a.x += (l.x - a.x) * Math.min(1, dt * 4); a.y += (l.y - a.y) * Math.min(1, dt * 4); } }
    }
  }

  // ---------- coleta ----------
  acharRecurso(x, y, rec, raio = 200) {
    const m = this.mapa, tipo = RECURSOS[rec].tile; let melhor = null, md = 1e9;
    const x0 = Math.max(0, Math.floor(x - raio)), x1 = Math.min(m.L - 1, Math.ceil(x + raio)), y0 = Math.max(0, Math.floor(y - raio)), y1 = Math.min(m.A - 1, Math.ceil(y + raio));
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const k = m.i(tx, ty);
      if (m.recTipo[k] !== tipo || !m.recQtd[k]) continue;
      // precisa ter um lado livre para o operário ficar
      if (!m.livre(tx + 1, ty) && !m.livre(tx - 1, ty) && !m.livre(tx, ty + 1) && !m.livre(tx, ty - 1)) continue;
      const d = Math.hypot(tx - x, ty - y);
      if (d <= raio && d + m.desempate(tx, ty) < md) { md = d + m.desempate(tx, ty); melhor = { x: tx, y: ty }; }
    }
    return melhor;
  }

  coletar(u, o, dt, v) {
    const m = this.mapa;
    if (!u.col) u.col = { estado: u.carga >= this.capacidade(u) && u.cargaRec === o.rec ? 'voltar' : 'ir' };
    const c = u.col;
    if (c.estado === 'ir') {
      if (o.fazenda) {
        const f = o.fazenda;
        if (f.hp <= 0 || !this.ents.has(f.id) || !f.pronto || (f.fazendeiro && f.fazendeiro !== u)) {
          const outra = this.predios.find(p => p.time === u.time && p.chave === 'fazenda' && p.pronto && !p.fazendeiro && Math.hypot(p.x - u.x, p.y - u.y) < 15);
          if (outra) { o.fazenda = outra; u.ultimaColeta = { fazenda: outra, rec: 'bio' }; } else { this.proxOrdem(u); return; }
        }
        o.fazenda.fazendeiro = u;
        const fx = o.fazenda.x + Math.sin(this.t * 0.4 + u.id) * 0.5, fy = o.fazenda.y + Math.cos(this.t * 0.3) * 0.3;
        if (Math.hypot(o.fazenda.x - u.x, o.fazenda.y - u.y) < 0.9 || this.andar(u, fx, fy, dt)) { c.estado = 'coletar'; u.caminho = []; }
        return;
      }
      const k = m.dentro(o.x, o.y) ? m.i(o.x, o.y) : -1;
      if (k < 0 || m.recTipo[k] !== RECURSOS[o.rec].tile || !m.recQtd[k]) {
        const r = this.acharRecurso(o.x ?? u.x, o.y ?? u.y, o.rec, 14) || this.acharRecurso(u.x, u.y, o.rec, 30);
        if (!r) { if (u.carga > 0) c.estado = 'voltar'; else this.proxOrdem(u); return; }
        o.x = r.x; o.y = r.y; u.ultimaColeta = { rec: o.rec, x: r.x, y: r.y }; u.caminho = [];
      }
      if (Math.hypot(o.x - u.x, o.y - u.y) <= 1.55) { c.estado = 'coletar'; u.caminho = []; }
      else if (this.andar(u, o.x, o.y, dt) && Math.hypot(o.x - u.x, o.y - u.y) > 1.6) { // não chegou: tile cercado
        c.falhas = (c.falhas || 0) + 1;
        if (c.falhas > 3) { const r = this.acharRecurso(u.x, u.y, o.rec, 30); if (r && (r.x !== o.x || r.y !== o.y)) { o.x = r.x; o.y = r.y; c.falhas = 0; } else this.proxOrdem(u); }
      }
    } else if (c.estado === 'coletar') {
      if (u.cargaRec !== o.rec) { u.carga = 0; u.cargaRec = o.rec; }
      const q0 = this.ritmo(u, o.rec) * v;
      if (o.fazenda) {
        const f = o.fazenda;
        if (f.hp <= 0 || !this.ents.has(f.id)) { c.estado = u.carga > 0 ? 'voltar' : 'ir'; return; }
        const q = Math.min(f.comida, q0, this.capacidade(u) - u.carga);
        f.comida -= q; u.carga += q;
        u.trabalhando = this.t;
        if (f.comida <= 0.01) { this.evento(u.time, 'Fazenda esgotada', f); this.morrer(f, true); c.estado = 'voltar'; o.fazenda = null; }
      } else {
        const k = m.i(o.x, o.y);
        if (!m.recQtd[k] || m.recTipo[k] !== RECURSOS[o.rec].tile) { c.estado = u.carga >= this.capacidade(u) * 0.6 ? 'voltar' : 'ir'; return; }
        const q = Math.min(m.recQtd[k], q0, this.capacidade(u) - u.carga);
        m.recQtd[k] -= q; u.carga += q;
        if (m.recQtd[k] < 0.5) { m.recQtd[k] = 0; m.recTipo[k] = 0; }
        u.ang = Math.atan2(o.y - u.y, o.x - u.x); u.angTorre = u.ang;
        u.trabalhando = this.t;
      }
      if (u.carga >= this.capacidade(u) - 0.01) c.estado = 'voltar';
    } else if (c.estado === 'voltar') {
      const dep = this.depositoPara(u, u.cargaRec || o.rec);
      if (!dep) { u.caminho = []; return; }
      if (this.distEnt(u, dep) <= 1.05) {
        const T = this.times[u.time], r = u.cargaRec || o.rec;
        T.rec[r] += u.carga; T.coletado[r] += u.carga;
        if (u.time === 0 && u.carga >= 1) this.efeitos.push({ tipo: 'texto', x: u.x, y: u.y - 0.5, txt: `+${Math.round(u.carga)} ${RECURSOS[r].icone}`, cor: RECURSOS[r].cor, t: 0, max: 1.4 });
        u.carga = 0; c.estado = 'ir'; u.caminho = [];
        if (o.fazenda === null) this.proxOrdem(u);
      } else {
        const ponto = this.pontoEntrega(u, dep);
        this.andar(u, ponto.x, ponto.y, dt);
      }
    }
  }
  pontoEntrega(u, p) { // tile livre encostado no prédio, o mais perto da unidade (varia um pouco por unidade)
    const m = this.mapa; let melhor = null, md = 1e9;
    for (let y = p.ty - 1; y <= p.ty + p.tam; y++) for (let x = p.tx - 1; x <= p.tx + p.tam; x++) {
      if (x >= p.tx && x < p.tx + p.tam && y >= p.ty && y < p.ty + p.tam) continue;
      if (!m.livre(x, y)) continue;
      const d = Math.hypot(x - u.x, y - u.y) + ((x * 7 + y * 13 + u.id) % 5) * 0.15;
      if (d < md) { md = d; melhor = { x, y }; }
    }
    return melhor || { x: p.x, y: p.ty + p.tam };
  }

  construirPasso(u, o, dt, v) {
    const p = o.predio;
    if (!p || p.hp <= 0 || !this.ents.has(p.id)) { this.proxOrdem(u); return; }
    if (p.pronto) { this.depoisDeConstruir(u, p); return; }
    if (this.distEnt(u, p) <= 1.05) {
      u.caminho = [];
      const n = p.nAnt, d = PREDIOS[p.chave];
      const passo = v * (n + 2) / (3 * d.tempo * n);
      p.cont++;
      p.progresso = Math.min(1, p.progresso + passo);
      p.hp = Math.min(p.hpMax, p.hp + p.hpMax * passo);
      u.ang = Math.atan2(p.y - u.y, p.x - u.x); u.trabalhando = this.t;
      if (p.progresso >= 1) this.concluir(p);
    } else {
      const ponto = this.pontoEntrega(u, p);
      if (this.andar(u, ponto.x, ponto.y, dt) && this.distEnt(u, p) > 1.1) { o.falhas = (o.falhas || 0) + 1; if (o.falhas > 5) this.proxOrdem(u); }
    }
  }

  concluir(p) {
    p.pronto = true; p.progresso = 1; p.hp = Math.max(p.hp, p.hpMax * 0.98);
    const nv = NIVEL_DO_PREDIO[p.chave], Tn = this.times[p.time];
    if (nv && Tn.era < nv) { Tn.era = nv; this.evento(p.time, `${FACCOES[Tn.faccao].predios[p.chave]} pronto: novas tropas e pesquisas liberadas!`, p); }
    if (p.chave !== 'muralha') this.evento(p.time, `${this.nomePredio(p)} pronto`, p);
    this.som && this.som('pronto', p);
  }

  depoisDeConstruir(u, p) {
    u.ordens.shift(); u.caminho = []; u.col = null;
    if (u.ordens.length) return;
    // como no AoE: quem fez fazenda planta; quem fez depósito começa a coletar ali perto
    if (p.chave === 'fazenda' && !p.fazendeiro) { this.ordenar([u], { tipo: 'coletar', fazenda: p, rec: 'bio' }); return; }
    const dep = PREDIOS[p.chave].deposito;
    if (dep && p.chave !== 'hq') {
      let melhor = null;
      for (const r of dep) { const a = this.acharRecurso(p.x, p.y, r, 10); if (a && (!melhor || Math.hypot(a.x - p.x, a.y - p.y) < Math.hypot(melhor.x - p.x, melhor.y - p.y))) melhor = { ...a, rec: r }; }
      if (melhor) { this.ordenar([u], { tipo: 'coletar', rec: melhor.rec, x: melhor.x, y: melhor.y }); return; }
    }
    const ult = u.ultimaColeta;
    if (ult && ult.fazenda && ult.fazenda.hp > 0 && !ult.fazenda.fazendeiro) this.ordenar([u], { tipo: 'coletar', fazenda: ult.fazenda, rec: 'bio' });
    else if (ult && ult.rec && !ult.fazenda) this.ordenar([u], { tipo: 'coletar', rec: ult.rec, x: ult.x, y: ult.y });
    else u.guarda = { x: u.x, y: u.y };
  }

  repararPasso(u, o, dt, v) {
    const p = o.predio;
    if (!p || p.hp <= 0 || !this.ents.has(p.id) || p.hp >= p.hpMax) { this.proxOrdem(u); return; }
    if (this.distEnt(u, p) <= 1.05) { u.caminho = []; p.hp = Math.min(p.hpMax, p.hp + p.hpMax / (PREDIOS[p.chave].tempo * 2.5) * v); u.trabalhando = this.t; }
    else { const ponto = this.pontoEntrega(u, p); this.andar(u, ponto.x, ponto.y, dt); }
  }

  // ---------- combate ----------
  atirar(de, alvo) {
    const a = de.arma, T = this.times[de.time];
    de.ultimoTiro = this.t;
    const ox = de.x + Math.cos(de.angTorre || 0) * (de.raio || 0.4), oy = de.y + Math.sin(de.angTorre || 0) * (de.raio || 0.4);
    this.som && this.som(a.tipo, de);
    const pesqDano = de.tipo === 'p' ? (T.pesq.armas1 ? 1 : 0) + (T.pesq.armas2 ? 2 : 0) : 0;
    const golpe = { dano: a.dano + pesqDano, tipo: a.tipo, bonus: a.bonus || {} };
    if (a.vel) this.projeteis.push({ x: ox, y: oy, alvo, vel: a.vel, golpe, time: de.time, de, tipo: a.tipo, ang: Math.atan2(alvo.y - oy, alvo.x - ox), cor: FACCOES[T.faccao].corClara });
    else {
      if (a.tipo === 'corpo' && a.alcance < 1.5) this.efeitos.push({ tipo: 'golpe', x: alvo.x, y: alvo.y, t: 0, max: 0.15 });
      else this.efeitos.push({ tipo: a.tipo === 'laser' ? 'laser' : 'tracer', x: ox, y: oy, x2: alvo.x + (Math.random() - 0.5) * 0.3, y2: alvo.y + (Math.random() - 0.5) * 0.3, cor: FACCOES[T.faccao].corClara, t: 0, max: a.tipo === 'laser' ? 0.18 : 0.08 });
      this.danificar(alvo, golpe, de);
    }
  }

  atualizarProjeteis(dt) {
    for (const p of this.projeteis) {
      const tx = p.alvo.x, ty = p.alvo.y, dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
      const passo = p.vel * dt;
      if (d <= passo + 0.2) {
        p.morto = true;
        if (p.alvo.hp > 0) this.danificar(p.alvo, p.golpe, p.de);
        if (p.tipo === 'expl') this.efeitos.push({ tipo: 'explosao', x: tx, y: ty, r: 0.5, t: 0, max: 0.35 });
      } else { p.ang = Math.atan2(dy, dx); p.x += dx / d * passo; p.y += dy / d * passo; }
    }
    this.projeteis = this.projeteis.filter(p => !p.morto);
  }

  calcularDano(golpe, alvo) {
    const base = golpe.dano + (golpe.bonus[alvo.classe] || 0);
    if (golpe.tipo === 'laser') return base;
    const arm = alvo.arm[golpe.tipo === 'perf' ? 1 : 0];
    return Math.max(1, base - arm);
  }

  danificar(alvo, golpe, de) {
    if (alvo.hp <= 0) return;
    alvo.hp -= this.calcularDano(golpe, alvo);
    alvo.ultimoDano = this.t;
    if (de && de.hp > 0) {
      if (alvo.tipo === 'u' && alvo.arma && alvo.classe !== 'operario' && !alvo.ordens.length && !alvo.alvo) alvo.alvo = de;
      if (alvo.time === 0 && (!this.ultimoAviso || this.t - this.ultimoAviso > 12)) { this.ultimoAviso = this.t; this.evento(0, alvo.tipo === 'p' ? 'Nossa base está sob ataque!' : 'Unidades sob ataque!', alvo, true); this.som && this.som('alerta', alvo, true); }
      const hqA = this.times[alvo.time].ia && this.hqDe(alvo.time), naBase = alvo.tipo === 'p' || (hqA && Math.hypot(alvo.x - hqA.x, alvo.y - hqA.y) < 26);
      if (this.times[alvo.time].ia && naBase) { this.atacado = this.atacado || []; this.atacado[alvo.time] = { x: de.x, y: de.y, t: this.t, alvo }; } // registro por time
    }
    if (alvo.hp <= 0) this.morrer(alvo);
  }

  morrer(e, silencioso) {
    e.hp = 0;
    this.ents.delete(e.id);
    if (e.tipo === 'u') {
      this.largarFazenda(e);
      this.unidades = this.unidades.filter(u => u !== e);
      this.efeitos.push({ tipo: e.classe === 'veiculo' ? 'explosao' : 'queda', x: e.x, y: e.y, r: e.classe === 'veiculo' ? 1 : 0.4, t: 0, max: e.classe === 'veiculo' ? 0.6 : 1.5, chave: e.chave, fac: this.times[e.time].faccao, ang: e.ang });
      if (e.classe === 'veiculo') this.sucatas.push({ x: e.x, y: e.y, ang: e.ang, t: 90, raio: e.raio });
      this.som && this.som('morte', e);
    } else {
      this.predios = this.predios.filter(p => p !== e);
      const m = this.mapa;
      for (let y = e.ty; y < e.ty + e.tam; y++) for (let x = e.tx; x < e.tx + e.tam; x++) { const k = m.i(x, y); if (m.ocup[k] === e.id) m.ocup[k] = 0; if (m.faz[k] === e.id) m.faz[k] = 0; }
      if (!silencioso) {
        const n = Math.min(5, e.tam * 2);
        for (let k = 0; k < n; k++) this.efeitos.push({ tipo: 'explosao', x: e.tx + Math.random() * e.tam - 0.5, y: e.ty + Math.random() * e.tam - 0.5, r: 0.6 + Math.random() * e.tam * 0.4, t: -k * 0.12, max: 0.8 });
        if (e.tam > 1) this.sucatas.push({ x: e.x, y: e.y, ang: 0, t: 90, raio: e.tam * 0.4, predio: true, tam: e.tam, fac: this.times[e.time].faccao, semente: e.id });
        this.som && this.som('predio', e);
        if (e.time === 0 && e.chave !== 'muralha') this.evento(0, `${this.nomePredio(e)} destruído`, e, true);
      }
      if (!e.pronto) {} // obra perdida
    }
    for (const u of this.unidades) if (u.alvo === e) u.alvo = null;
    for (const p of this.predios) if (p.alvo === e) p.alvo = null;
  }

  verificarFim() {
    for (const T of this.times) {
      const temPredio = this.predios.some(p => p.time === T.id && p.chave !== 'muralha' && p.chave !== 'fazenda');
      const temOp = this.unidades.some(u => u.time === T.id && u.chave === 'operario');
      const temUn = this.unidades.some(u => u.time === T.id);
      if ((!temPredio && !temOp) || (!temPredio && !temUn)) this.fim = { vencedor: 1 - T.id, t: this.t };
    }
  }

  // ---------- visão ----------
  atualizarVisao() {
    const m = this.mapa;
    for (const T of this.times) {
      T.vis.fill(0);
      const marcar = (x0, y0, r) => {
        const r2 = r * r;
        for (let y = Math.max(0, Math.floor(y0 - r)); y <= Math.min(m.A - 1, Math.ceil(y0 + r)); y++)
          for (let x = Math.max(0, Math.floor(x0 - r)); x <= Math.min(m.L - 1, Math.ceil(x0 + r)); x++)
            if ((x - x0) ** 2 + (y - y0) ** 2 <= r2) { const k = m.i(x, y); T.vis[k] = 1; T.expl[k] = 1; }
      };
      for (const u of this.unidades) if (u.time === T.id) marcar(u.x, u.y, u.visao);
      for (const p of this.predios) if (p.time === T.id) marcar(p.x, p.y, p.visao + p.tam / 2);
      if (this.revelarTudo && T.id === 0) { T.vis.fill(1); T.expl.fill(1); }
    }
  }

  // ---------- textos ----------
  nomePredio(p) { return FACCOES[this.times[p.time].faccao].predios[p.chave]; }
  nomeUnidade(u) {
    const F = FACCOES[this.times[u.time].faccao];
    if (u.chave === 'veiculo') return `${F.chassis[u.design.chassis]} (${ARMAS[u.design.arma].nome})`;
    return F.unidades[u.chave];
  }
  evento(time, txt, ent, alerta) { if (time === 0) { this.eventos.push({ txt, t: this.t, x: ent && ent.x, y: ent && ent.y, alerta }); if (this.eventos.length > 6) this.eventos.shift(); } }
}

function difAng(a, b) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
function girar(a, b, max) { const d = difAng(a, b); return Math.abs(d) <= max ? b : a + Math.sign(d) * max; }
