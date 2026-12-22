// Bot inimigo no estilo Age of Empires: economia com operários, casas, depósitos,
// fazendas, avanço de eras, pesquisas, exército e ataques em ondas.
'use strict';

class IA {
  constructor(jogo, time) {
    this.j = jogo; this.time = time; this.relogio = 0; this.ciclo = 0;
    const dif = jogo.dificuldade;
    this.alvoOp = { facil: 20, normal: 28, dificil: 36 }[dif];
    this.proxAtaque = { facil: 720, normal: 450, dificil: 420 }[dif];
    this.limiar = { facil: 8, normal: 10, dificil: 12 }[dif];
    this.intervalo = { facil: 200, normal: 130, dificil: 120 }[dif];
    this.plano = {
      1: ['estufa', 'deposito', 'quartel'],
      2: ['deposito', 'atiradores', 'garagem', 'laboratorio', 'torre', 'torre'],
      3: ['fabrica', 'quartel', 'torre', 'atiradores'],
      4: ['fabrica', 'garagem', 'torre', 'torre'],
    };
    this.pesquisas = { hq: ['tear', 'carrinho'], estufa: ['colheita', 'adubo'], deposito: ['brocas', 'refino'],
      laboratorio: ['armas1', 'blindagem1', 'missil', 'pesado', 'armas2', 'blindagem2', 'reparo', 'muralhas', 'laser'] };
    this.ataque = null;
  }

  passo(dt) {
    this.relogio += dt;
    if (this.relogio < 0.8) return;
    this.relogio = 0; this.ciclo++;
    try { this.pensar(); } catch (e) { console.error('IA', e); }
  }

  meus(chave) { return this.j.predios.filter(p => p.time === this.time && (!chave || p.chave === chave)); }
  ops() { return this.j.unidades.filter(u => u.time === this.time && u.chave === 'operario'); }
  sobra(c, reserva) { const R = this.j.times[this.time].rec; return LISTA_REC.every(r => R[r] - (reserva[r] || 0) >= (c[r] || 0)); }

  pensar() {
    const j = this.j, T = j.times[this.time], hq = j.hqDe(this.time);
    const base = hq || this.meus()[0];
    if (!base) { const o = this.ops()[0]; if (o && j.pode(this.time, PREDIOS.hq.custo)) this.construirPerto('hq', o, [o]); return; }
    this.base = base;
    this.rally = this.rally || this.pontoRally(base);
    const ops = this.ops();

    // reserva para a próxima era
    let reserva = {};
    const prox = null; // sem avanço de eras: o nível sobe com os prédios do plano
    if (prox && ops.length >= Math.min(this.alvoOp * 0.6 + T.era * 3, this.alvoOp)) {
      const req = j.requisitoEra(this.time);
      if (req.tem >= req.precisa && !j.avancando(this.time)) { if (j.pode(this.time, prox.custo) && hq) j.enfileirar(hq, { era: T.era + 1 }); else reserva = prox.custo; }
    }

    // operários
    for (const h of this.meus('hq')) if (h.pronto && h.fila.length < 2 && ops.length + this.fila('operario') < this.alvoOp) j.enfileirar(h, { chave: 'operario' });

    // casas
    const obras = this.meus().filter(p => !p.pronto);
    const casasObra = obras.filter(p => p.chave === 'casa').length;
    const folga = T.popMax - T.pop;
    if (T.popMax < CONFIG.popMax && folga <= 3 + this.meus().filter(p => PREDIOS[p.chave].produz).length && casasObra < (T.popMax > 60 ? 2 : 1)) this.construirPerto('casa', base);

    // plano de prédios da era (um por vez)
    if (obras.filter(p => p.chave !== 'casa' && p.chave !== 'fazenda').length === 0) {
      const cont = {};
      for (let e = 1; e <= T.era; e++) for (const c of this.plano[e]) {
        cont[c] = (cont[c] || 0) + 1;
        if (this.meus(c).length < cont[c] && j.podeConstruir(this.time, c)) {
          if (this.sobra(PREDIOS[c].custo, c === 'casa' ? {} : reserva)) this.construirPerto(c, this.centroPara(c, base));
          e = 99; break;
        }
      }
    }

    this.economia(ops, base);
    this.pesquisar(reserva);
    this.produzir(reserva, ops.length);
    this.exercito(base);
  }

  fila(chave) { return this.meus().reduce((s, p) => s + p.fila.filter(f => f.chave === chave).length, 0); }

  // ---------- economia ----------
  economia(ops, base) {
    const j = this.j, T = j.times[this.time];
    const proporcao = { 1: { bio: 0.55, ferro: 0.35, uranio: 0.07, silicio: 0.03 }, 2: { bio: 0.42, ferro: 0.3, uranio: 0.22, silicio: 0.06 },
      3: { bio: 0.38, ferro: 0.24, uranio: 0.32, silicio: 0.06 }, 4: { bio: 0.36, ferro: 0.24, uranio: 0.34, silicio: 0.06 } }[T.era];
    const cont = { bio: 0, ferro: 0, uranio: 0, silicio: 0 };
    for (const o of ops) { const or = o.ordens[0]; if (or && or.tipo === 'coletar') cont[or.rec]++; }
    const livres = ops.filter(o => !o.ordens.length);
    for (const o of livres) {
      let rec = null, falta = -1;
      for (const r of LISTA_REC) { const f = proporcao[r] * ops.length - cont[r]; if (f > falta) { falta = f; rec = r; } }
      cont[rec]++;
      this.mandarColetar(o, rec, base);
    }
    // a cada ~12 s rebalanceia um operário
    if (this.ciclo % 15 === 0 && ops.length > 6) {
      let mais = null, menos = null, dm = 0, dn = 0;
      for (const r of LISTA_REC) { const d = cont[r] - proporcao[r] * ops.length; if (d > dm) { dm = d; mais = r; } if (-d > dn) { dn = -d; menos = r; } }
      if (mais && menos && dm > 1.5 && dn > 1.5) {
        const o = ops.find(x => x.ordens[0] && x.ordens[0].tipo === 'coletar' && x.ordens[0].rec === mais && !x.ordens[0].fazenda);
        if (o) this.mandarColetar(o, menos, base);
      }
    }
    // depósito perto de quem anda longe
    if (this.ciclo % 6 === 0 && !this.meus().some(p => !p.pronto && (p.chave === 'deposito' || p.chave === 'estufa'))) {
      for (const r of ['ferro', 'uranio', 'silicio', 'bio']) {
        const grupo = ops.filter(o => o.ordens[0] && o.ordens[0].tipo === 'coletar' && o.ordens[0].rec === r && !o.ordens[0].fazenda);
        if (grupo.length < 3) continue;
        const alvo = grupo[0].ordens[0], dep = j.depositoPara({ x: alvo.x, y: alvo.y, time: this.time }, r);
        const chave = r === 'bio' ? 'estufa' : 'deposito';
        if ((!dep || j.distEnt({ x: alvo.x, y: alvo.y }, dep) > 7) && j.podeConstruir(this.time, chave) && j.pode(this.time, PREDIOS[chave].custo)) {
          this.construirPerto(chave, { x: alvo.x, y: alvo.y }, grupo.slice(0, 2));
          break;
        }
      }
    }
  }

  mandarColetar(o, rec, base) {
    const j = this.j;
    if (rec === 'bio') {
      const arbusto = j.acharRecurso(base.x, base.y, 'bio', 14);
      if (arbusto) { j.ordenar([o], { tipo: 'coletar', rec, x: arbusto.x, y: arbusto.y }); return; }
      const f = this.meus('fazenda').find(p => p.pronto && !p.fazendeiro);
      if (f) { j.ordenar([o], { tipo: 'coletar', fazenda: f, rec: 'bio' }); return; }
      if (j.podeConstruir(this.time, 'fazenda') && j.pode(this.time, PREDIOS.fazenda.custo)) {
        const estufa = this.meus('estufa')[0] || base;
        if (this.construirPerto('fazenda', estufa, [o])) return;
      }
      rec = 'ferro';
    }
    // procura perto da base e de depósitos
    let melhor = null, md = 1e9;
    for (const p of this.meus()) {
      if (!p.pronto || !PREDIOS[p.chave].deposito || !PREDIOS[p.chave].deposito.includes(rec)) continue;
      const a = j.acharRecurso(p.x, p.y, rec, 12);
      if (a) { const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < md) { md = d; melhor = a; } }
    }
    if (!melhor) melhor = j.acharRecurso(base.x, base.y, rec, 40);
    if (melhor) j.ordenar([o], { tipo: 'coletar', rec, x: melhor.x, y: melhor.y });
  }

  // ---------- construção ----------
  centroPara(c, base) {
    const j = this.j;
    if (c === 'deposito') {
      const T = j.times[this.time];
      const rec = T.era >= 2 && this.meus('deposito').length ? 'uranio' : 'ferro';
      const a = j.acharRecurso(base.x, base.y, rec, 30);
      if (a) return a;
    }
    if (c === 'estufa') { const a = j.acharRecurso(base.x, base.y, 'bio', 14); if (a) return a; }
    if (c === 'torre') { const r = this.rally || base; return { x: (r.x + base.x) / 2, y: (r.y + base.y) / 2 }; }
    return base;
  }

  construirPerto(chave, centro, construtores) {
    const j = this.j;
    const pos = this.lugar(chave, centro);
    if (!pos) return null;
    let ops = construtores;
    if (!ops) {
      ops = this.ops().filter(o => !(o.ordens[0] && o.ordens[0].tipo === 'construir'))
        .sort((a, b) => Math.hypot(a.x - pos.x, a.y - pos.y) - Math.hypot(b.x - pos.x, b.y - pos.y))
        .slice(0, PREDIOS[chave].tam >= 3 ? 3 : 1);
    }
    if (!ops.length) return null;
    // quem constrói volta à coleta depois (depoisDeConstruir usa ultimaColeta)
    return j.construir(this.time, chave, pos.x, pos.y, ops);
  }

  lugar(chave, centro) {
    const j = this.j, tam = PREDIOS[chave].tam, m = j.mapa;
    const precisaFolga = chave !== 'fazenda' && chave !== 'torre';
    const folga = (x0, y0) => {
      if (!precisaFolga) return true;
      for (let y = y0 - 1; y <= y0 + tam; y++) for (let x = x0 - 1; x <= x0 + tam; x++) if (m.dentro(x, y)) { const k = m.i(x, y); if (m.ocup[k] || m.faz[k]) return false; }
      return true;
    };
    for (let r = chave === 'fazenda' ? 2 : 2; r < 16; r++) {
      const cands = [];
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = Math.round(centro.x + dx - tam / 2 + 0.5), y = Math.round(centro.y + dy - tam / 2 + 0.5);
        if (j.posicaoValida(this.time, chave, x, y) && folga(x, y)) cands.push({ x, y });
      }
      if (cands.length) return cands[Math.floor(Math.random() * cands.length)];
    }
    return null;
  }

  // ---------- pesquisa e tropas ----------
  pesquisar(reserva) {
    const j = this.j, T = j.times[this.time];
    for (const [chave, lista] of Object.entries(this.pesquisas)) {
      for (const p of this.meus(chave)) {
        if (!p.pronto || p.fila.length) continue;
        const pq = lista.find(k => !T.pesq[k] && !j.pesquisando(this.time, k) && T.era >= PESQUISAS[k].era && (!PESQUISAS[k].req || T.pesq[PESQUISAS[k].req]));
        if (pq && this.sobra(PESQUISAS[pq].custo, reserva)) j.enfileirar(p, { pesquisa: pq });
        break;
      }
    }
  }

  // último ataque sofrido pela base DESTE time, se foi há menos de 'seg' segundos
  ameaca(seg = 10) { const a = this.j.atacado && this.j.atacado[this.time]; return a && this.j.t - a.t < seg ? a : null; }

  produzir(reserva, nOps) {
    const j = this.j, T = j.times[this.time];
    const ameacado = !!this.ameaca(10);
    if (nOps < 12 && !ameacado) return;
    const escolher = { quartel: () => T.era >= 2 && Math.random() < 0.45 ? 'bazuqueiro' : 'soldado', atiradores: () => 'atirador',
      garagem: () => T.era >= 3 && Math.random() < 0.6 ? 'blindado' : 'batedor' };
    for (const [chave, f] of Object.entries(escolher)) for (const p of this.meus(chave)) {
      if (!p.pronto || p.fila.length >= 2) continue;
      p.rally = this.rally;
      const u = f(); if (this.sobra(UNIDADES[u].custo, ameacado ? {} : reserva)) j.enfileirar(p, { chave: u });
    }
    for (const p of this.meus('fabrica')) {
      if (!p.pronto || p.fila.length >= 1) continue;
      p.rally = this.rally;
      // 4ª era: metade das vezes faz a unidade única da facção
      const unica = T.era >= 4 && Math.random() < 0.5 ? Object.keys(UNIDADES).find(k => UNIDADES[k].faccao === T.faccao) : null;
      if (unica) { if (this.sobra(UNIDADES[unica].custo, reserva)) j.enfileirar(p, { chave: unica }); continue; }
      const d = this.design();
      if (this.sobra(j.statsUnidade(this.time, 'veiculo', d).custo, reserva)) j.enfileirar(p, { chave: 'veiculo', design: d });
    }
  }

  design() {
    const T = this.j.times[this.time], R = Math.random();
    const chassis = T.pesq.pesado && R < 0.5 ? 'pesado' : R < 0.75 ? 'medio' : 'leve';
    const armas = ['metralhadora', 'canhao', 'canhao'];
    if (T.pesq.missil) armas.push('missil', 'missil');
    if (T.pesq.laser) armas.push('laser', 'laser');
    const mods = ['nenhum', 'blindagem', 'radar'];
    if (T.pesq.reparo) mods.push('reparo');
    return { chassis, arma: armas[Math.floor(Math.random() * armas.length)], modulo: mods[Math.floor(Math.random() * mods.length)] };
  }

  exercito(base) {
    const j = this.j;
    const exercito = j.unidades.filter(u => u.time === this.time && u.arma && u.classe !== 'operario');
    const at = this.ameaca(5);
    if (at && Math.hypot(at.x - base.x, at.y - base.y) < 26) {
      const def = exercito.filter(u => !u.ordens.length || u.ordens[0].tipo !== 'atacarMover' || Math.hypot(u.x - base.x, u.y - base.y) < 26);
      j.ordenar(def.filter(u => !u.alvo), { tipo: 'atacarMover', x: at.x, y: at.y });
    }
    // fim de jogo: depois de 25 min o bot para de juntar exércitos enormes e pressiona sempre, para a partida não empacar
    const tarde = j.t > 1200, muitoTarde = j.t > 1380, fim = j.t > 1560, limiar = fim ? 6 : muitoTarde ? Math.min(this.limiar, 18) : tarde ? Math.min(this.limiar, 14) : this.limiar;
    if (j.t > this.proxAtaque && exercito.length >= limiar) {
      const alvo = this.alvoAtaque(base);
      if (alvo) {
        j.ordenar(exercito, { tipo: 'atacarMover', x: alvo.x, y: alvo.y });
        this.ataque = { unidades: exercito, t: j.t };
        // aviso ao jogador (como o radar do AoE): a onda saiu, com o tamanho e para onde vai
        if (this.time === 1) { j.evento(0, `Radar: ${exercito.length} inimigos a caminho da base!`, alvo, true); j.som && j.som('alerta', alvo, true); }
        this.proxAtaque = j.t + (fim ? 35 : muitoTarde ? 55 : tarde ? Math.min(70, this.intervalo) : this.intervalo);
        this.limiar = Math.min(28, this.limiar + 3);
      }
    } else {
      const longe = exercito.filter(u => !u.ordens.length && Math.hypot(u.x - this.rally.x, u.y - this.rally.y) > 7 && Math.hypot(u.x - base.x, u.y - base.y) < 30);
      if (longe.length) j.ordenar(longe, { tipo: 'atacarMover', x: this.rally.x, y: this.rally.y });
    }
    if (this.ataque) {
      const vivos = this.ataque.unidades.filter(u => u.hp > 0);
      if (!vivos.length) this.ataque = null;
      else {
        // reforços: quem ficou no ponto de encontro vai atrás da onda em grupos de 4, em vez de a onda se desmanchar sozinha
        const naOnda = new Set(vivos), parados = exercito.filter(u => !naOnda.has(u) && !u.ordens.length && Math.hypot(u.x - this.rally.x, u.y - this.rally.y) < 9);
        if (parados.length >= 4 && !(at && Math.hypot(at.x - base.x, at.y - base.y) < 26)) {
          const cx = vivos.reduce((s, u) => s + u.x, 0) / vivos.length, cy = vivos.reduce((s, u) => s + u.y, 0) / vivos.length;
          j.ordenar(parados, { tipo: 'atacarMover', x: cx, y: cy }); parados.forEach(u => this.ataque.unidades.push(u));
        }
      }
      if (vivos.length && vivos.every(u => !u.ordens.length)) {
        const alvo = this.alvoAtaque(vivos[0]);
        if (alvo) j.ordenar(vivos, { tipo: 'atacarMover', x: alvo.x, y: alvo.y }); else this.ataque = null;
      }
    }
  }

  alvoAtaque(ref) {
    const j = this.j;
    const alvos = j.predios.filter(p => p.time !== this.time && p.chave !== 'muralha');
    if (!alvos.length) { const u = j.unidades.find(x => x.time !== this.time); return u ? { x: u.x, y: u.y } : null; }
    // torres pesam como se estivessem 12 casas mais longe: a onda mira a economia e a produção, não a torre da frente
    const custo = (p) => Math.hypot(p.x - ref.x, p.y - ref.y) + (p.chave === 'torre' ? 12 : 0);
    alvos.sort((a, b) => custo(a) - custo(b));
    return { x: alvos[0].x, y: alvos[0].y };
  }

  pontoRally(base) {
    const j = this.j, cx = j.mapa.L / 2, cy = j.mapa.A / 2;
    const d = Math.hypot(cx - base.x, cy - base.y) || 1;
    return j.mapa.livrePerto(base.x + (cx - base.x) / d * 8, base.y + (cy - base.y) / d * 8, 6) || { x: base.x, y: base.y };
  }
}
