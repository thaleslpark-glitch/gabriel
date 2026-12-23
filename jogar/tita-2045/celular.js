/* Titã 2045 no celular: jogar com o dedo, instalar na tela inicial e abrir sem internet.
   Regras, bot e desenho ficam em js/; daqui só se usam as funções e variáveis globais do js/ui.js
   (UI, J, R, comandoDireito, cliqueSelecao, selecionarCaixa...). Com mouse, nada muda na tela. */
(() => {
  'use strict';
  const toque = matchMedia('(pointer:coarse)').matches;
  const instalado = matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches || navigator.standalone;
  const emJogo = () => !!J && !J.fim;
  const novo = (tag, id, html, pai) => { const e = document.createElement(tag); e.id = id; e.innerHTML = html; pai.append(e); return e; };

  if (toque) interfaceDeToque();
  semInternet();

  function interfaceDeToque() {
    document.documentElement.classList.add('cel');
    const tela = $('tela'), baixo = $('baixo'), painel = $('comandos');

    /* ---------- textos: trocam teclado e mouse por dedo ---------- */
    const TROCAS = [
      [/\(tecla H, depois Q\)/g, '(botão 🏠)'],
      [/Arraste para selecionar; clique direito dá as ordens\./g, 'Toque para selecionar e toque no destino para dar a ordem.'],
      [/mande operários com clique direito para acelerar/g, 'selecione operários e toque na obra para acelerar'],
      [/Sem fazendeiro: clique direito com um operário\./g, 'Sem fazendeiro: selecione um operário e toque na fazenda.'],
      [/Clique direito no mapa define/g, 'Segure o dedo no mapa para definir'],
      [/aperte <b>Q<\/b> para construir/g, 'escolha construir'],
      [/Aperte <b>Espaço<\/b> para ver onde, selecione suas tropas e dê clique direito nos inimigos\./g, 'Toque no aviso para ver onde, depois em <b>⚔️</b> e nos inimigos.'],
    ];
    const traduz = (t) => TROCAS.reduce((s, [de, para]) => s.replace(de, para), t);
    const predio = (c) => FACCOES[J.times[0].faccao].predios[c];
    [
      () => `Toque em <b>🏠</b> e no botão do operário para fazer mais um no ${predio('hq')}.`,
      () => 'Toque em <b>Ociosos</b> para achar um operário e depois nos fungos 🍄 para coletar biomassa.',
      () => `Com um operário selecionado, escolha ${predio('casa')} (+5 de população), arraste até o lugar e toque em <b>✓</b>.`,
      () => 'Mande alguns operários ao ferro ⛓️ (as agulhas marrons). <b>Ociosos</b> mostra quem está parado.',
      () => `Construa ${predio('deposito')} perto do ferro e ${predio('estufa')}. Depois, ${predio('quartel')} para treinar soldados.`,
    ].forEach((txt, i) => { if (TUTO[i]) TUTO[i].txt = txt; });

    const infoOriginal = montarInfo; montarInfo = () => traduz(infoOriginal());
    const tutorialOriginal = tutorial;
    tutorial = () => {
      tutorialOriginal();
      const el = $('tuto'); if (el.dataset.cel !== el.dataset.i) { el.dataset.cel = el.dataset.i; el.innerHTML = traduz(el.innerHTML); }
    };
    const dicaOriginal = dica;
    dica = (t) => {
      if (UI.construindo) t = `${predio(UI.construindo)}: ${UI.construindo === 'muralha' ? 'arraste para fazer a linha' : 'arraste até o lugar'} e toque em ✓. Dois dedos movem o mapa.`;
      else if (UI.modo) t = `${UI.modo === 'atacar' ? 'Atacar andando' : 'Patrulhar'}: toque no destino`;
      dicaOriginal(t);
    };
    let tAviso = 0;
    const aviso = (t) => { dicaOriginal(t); clearTimeout(tAviso); tAviso = setTimeout(() => dica(''), 2600); };
    const lista = document.querySelector('#menu details ul');
    lista.innerHTML = `<li><b>Com o dedo:</b> toque seleciona. Com alguém selecionado, toque no destino move, ataca, coleta, constrói ou conserta.</li>
      <li>Arraste move o mapa, dois dedos aproximam. Toque duplo pega todos do mesmo tipo na tela.</li>
      <li>Segure e arraste para selecionar vários. Segure e solte para dar a ordem ali mesmo, como entregar a carga no Centro, ou para marcar o ponto de encontro de um prédio.</li>
      <li>🏠 vai ao Centro de Comando, ⚔️ pega todas as tropas, ▭ seleciona arrastando e ✕ solta a seleção.</li>
      <li>A partida fica guardada no aparelho: ao trocar de app ela pausa, e o botão Continuar traz de volta se o Android fechar o jogo.</li>` +
      [...lista.children].filter(li => !/clique|<kbd>|atalhos|Muralha: arraste/i.test(li.innerHTML)).map(li => li.outerHTML).join('');

    /* ---------- botões ---------- */
    const rapidos = novo('div', 'celRapidos', `<button data-r="casa" aria-label="Centro de Comando">🏠</button><button data-r="tropas" aria-label="Todas as tropas">⚔️</button>
      <button data-r="area" aria-label="Selecionar arrastando">▭</button><button data-r="solta" aria-label="Soltar seleção">✕</button>`, baixo);
    $('mini').after(rapidos);
    const obra = novo('div', 'celObra', '<button id="celSim">✓ Construir aqui</button><button id="celNao">✕ Cancelar</button>', $('meio'));
    let area = false;
    const ligaArea = (v) => { area = v; rapidos.querySelector('[data-r=area]').classList.toggle('lig', v); };
    rapidos.addEventListener('click', (e) => {
      const r = e.target.closest('button')?.dataset.r; if (!r || !J) return;
      if (r !== 'area') { cancelarModo(); ligaArea(false); }
      if (r === 'casa') { const hq = J.hqDe(0); if (hq) { UI.selecao = [hq]; R.centrar(hq.x, hq.y); } else aviso('Você está sem Centro de Comando'); }
      if (r === 'tropas') {
        const us = J.unidades.filter(u => u.time === 0 && u.chave !== 'operario');
        if (us.length) { UI.selecao = us; somSelecao(us[0]); } else aviso('Você ainda não tem tropas');
      }
      if (r === 'area') { cancelarModo(); ligaArea(!area); if (area) aviso('Arraste no mapa para selecionar vários'); }
      if (r === 'solta') UI.selecao = [];
    });
    $('celNao').onclick = () => cancelarModo();
    $('celSim').onclick = () => {
      if (UI.construindo === 'muralha') {
        if (!UI.inicioMuralha) return aviso('Arraste no mapa para fazer a muralha');
        window.dispatchEvent(new MouseEvent('mouseup', { button: 0 }));      // mesmo caminho do mouse
      } else if (UI.construindo) colocarPredio(UI.mouseMundo, false);
    };

    const pausaOriginal = alternarPausa;
    alternarPausa = () => { pausaOriginal(); $('bPausa').textContent = UI.pausado ? '▶' : '⏸'; };
    $('bPausa').textContent = '⏸';
    // "Menu" guarda a partida e sai; se o aparelho não deixar guardar, pede um segundo toque
    let tSair = 0;
    $('bSair').addEventListener('click', async (e) => {
      if (!emJogo() || tSair) return;
      e.stopImmediatePropagation();
      if (await Partida.guarda()) return location.reload();
      $('bSair').textContent = 'Sair?'; aviso('Não deu para guardar a partida. Toque de novo para sair mesmo assim');
      tSair = setTimeout(() => { tSair = 0; $('bSair').textContent = 'Menu'; }, 3000);
    }, true);
    // "Excluir" apaga na hora: no dedo, também pede um segundo toque
    let tExcluir = 0;
    painel.addEventListener('click', (e) => {
      if (!e.target.closest('[data-acao=excluir]') || performance.now() - tExcluir < 2600) { tExcluir = 0; return; }
      e.stopPropagation(); tExcluir = performance.now(); aviso('Excluir a seleção? Toque de novo para confirmar');
    }, true);
    // aviso de ataque: tocar leva ao lugar
    $('eventos').addEventListener('click', () => { const ev = [...J.eventos].reverse().find(v => v.x != null); if (ev) R.centrar(ev.x, ev.y); });

    /* ---------- painel de comandos ---------- */
    // o jogo refaz os botões quando os recursos mudam; com o dedo em cima, o toque se perderia
    let segurando = false;
    const comandosOriginal = painelComandos, painelInfoOriginal = painelInfo;
    painelComandos = () => { if (!segurando) comandosOriginal(); };
    painelInfo = () => { if (!segurando) painelInfoOriginal(); };
    const solta = () => setTimeout(() => { segurando = false; }, 60);        // o clique chega logo depois do toque
    for (const el of [painel, $('info')]) {
      el.addEventListener('touchstart', () => { segurando = true; }, { passive: true });
      el.addEventListener('touchend', solta); el.addEventListener('touchcancel', solta);
    }
    // botão apagado não recebe clique: dizer o motivo
    let yPainel = 0;
    painel.addEventListener('touchstart', (e) => { yPainel = e.touches[0].clientY; }, { passive: true });
    painel.addEventListener('touchend', (e) => {
      const t = e.changedTouches[0], b = document.elementFromPoint(t.clientX, t.clientY)?.closest('.bt:disabled');
      if (!b || Math.abs(t.clientY - yPainel) > 10) return;
      const req = b.title.split(' · ').filter(x => /^Requer/i.test(x)).join(' · ');
      aviso(b.classList.contains('travado') || req ? (req || b.title) : `Falta recurso: custa ${b.querySelector('small').textContent}`);
      somUi('erro');
    });

    /* ---------- câmera: folga para o mapa sair de baixo dos painéis ---------- */
    const limitarOriginal = Render.prototype.limitar;
    Render.prototype.limitar = function () {
      if (this !== R) return limitarOriginal.call(this);
      const m = this.j.mapa, z = this.cam.z, lim = (v, mapa, cv, fim) => Math.max(-40, Math.min(mapa * TILE - cv / z + fim / z, v));
      this.cam.x = lim(this.cam.x, m.L, this.cv.width, painel.offsetWidth + 40);
      this.cam.y = lim(this.cam.y, m.A, this.cv.height, 130);
    };

    /* ---------- dedo no mapa ---------- */
    const SEGURAR = 380, FOLGA = 10, DEDO = 24;       // ms, px até virar arrasto, px de tolerância ao mirar numa unidade
    const ponto = (t) => { const r = cv.getBoundingClientRect(); return { x: t.clientX - r.left, y: t.clientY - r.top }; };
    let g = null, ultToque = null, fantasma = null;

    function fimDaIntro() {
      if (!UI.intro) return;
      R.cam.z = 1; R.centrar(UI.intro.x, UI.intro.y); UI.intro = null; $('apresenta')?.remove();
    }
    function pinca(e) {
      const a = ponto(e.touches[0]), b = ponto(e.touches[1]);
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) };
    }
    function perto(w) {           // unidade mais próxima do dedo
      let m = null, md = DEDO / R.cam.z / TILE;
      for (const u of J.unidades) {
        if (u.time !== 0 && !J.visivelPara(0, u)) continue;
        const d = Math.hypot(u.x - w.x, u.y - w.y); if (d < md) { md = d; m = u; }
      }
      return m;
    }
    function tocou(p) {
      const w = R.telaParaMundo(p.x, p.y), agora = performance.now();
      const duplo = ultToque && agora - ultToque.t < 350 && Math.hypot(p.x - ultToque.x, p.y - ultToque.y) < 30;
      ultToque = { x: p.x, y: p.y, t: agora };
      if (UI.modo) return comandoModo(w, false);
      const minhas = minhasUnidades(), ops = meusOperarios(), exato = entidadeEm(w);
      const seleciona = (e) => cliqueSelecao({ x: e.x, y: e.y }, false, duplo);
      if (!minhas.length) { const e = exato && exato.tipo === 'u' ? exato : perto(w) || exato; if (e) seleciona(e); else UI.selecao = []; return; }
      if (exato && exato.time === 0) {
        const trabalho = ops.length && exato.tipo === 'p' && (!exato.pronto || exato.hp < exato.hpMax || exato.chave === 'fazenda');
        return trabalho ? comandoDireito(w, false) : seleciona(exato);
      }
      const alvo = exato || (ops.length && recursoEm(w) ? null : perto(w));
      comandoDireito(alvo && alvo.time !== 0 ? { x: alvo.x, y: alvo.y } : w, false);
    }
    function moveObra(p) {
      if (UI.construindo === 'muralha') { UI.mouseMundo = R.telaParaMundo(p.x, p.y); return; }
      fantasma.x = Math.max(0, Math.min(cv.width, fantasma.x + p.x - g.x)); fantasma.y = Math.max(0, Math.min(cv.height, fantasma.y + p.y - g.y));
    }

    cv.addEventListener('touchstart', (e) => {
      e.preventDefault(); if (!J) return;             // sem preventDefault o navegador repetiria tudo como mouse
      fimDaIntro();
      clearTimeout(g && g.relogio);
      if (e.touches.length > 1) { UI.caixa = null; g = { tipo: 'pinca', ...pinca(e) }; return; }
      const p = ponto(e.touches[0]);
      g = { tipo: 'toque', x: p.x, y: p.y, x0: p.x, y0: p.y };
      if (UI.construindo || UI.modo) return;
      const eu = g;
      if (!area) g.relogio = setTimeout(() => {
        if (g !== eu || eu.tipo !== 'toque') return;
        eu.tipo = 'segurou'; navigator.vibrate?.(15); marcarOrdem(R.telaParaMundo(eu.x0, eu.y0), '#fff');
      }, SEGURAR);
    }, { passive: false });

    cv.addEventListener('touchmove', (e) => {
      e.preventDefault(); if (!J || !g) return;
      if (g.tipo === 'pinca') {
        if (e.touches.length < 2) return;
        const n = pinca(e), antes = R.telaParaMundo(g.x, g.y);
        R.cam.z = Math.max(0.5, Math.min(1.6, R.cam.z * n.d / g.d));
        R.cam.x = P(antes.x) - n.x / R.cam.z; R.cam.y = P(antes.y) - n.y / R.cam.z; R.limitar();
        Object.assign(g, n); return;
      }
      const p = ponto(e.touches[0]), andou = Math.hypot(p.x - g.x0, p.y - g.y0) > FOLGA;
      if (g.tipo === 'toque' && andou) {
        clearTimeout(g.relogio);
        g.tipo = UI.construindo ? 'obra' : area ? 'caixa' : 'mapa';
        if (UI.construindo === 'muralha') { const w = R.telaParaMundo(g.x0, g.y0); UI.inicioMuralha = { x: Math.round(w.x), y: Math.round(w.y) }; }
      } else if (g.tipo === 'segurou' && andou) g.tipo = 'caixa';
      if (g.tipo === 'caixa') UI.caixa = { x0: g.x0, y0: g.y0, x1: p.x, y1: p.y };
      if (g.tipo === 'mapa') { R.cam.x -= (p.x - g.x) / R.cam.z; R.cam.y -= (p.y - g.y) / R.cam.z; R.limitar(); }
      if (g.tipo === 'obra') moveObra(p);
      if (g.tipo !== 'toque' && g.tipo !== 'segurou') { g.x = p.x; g.y = p.y; }
    }, { passive: false });

    const fimDoToque = (e) => {
      e.preventDefault(); if (!J || !g) return;
      clearTimeout(g.relogio);
      if (e.touches.length) { g = { tipo: 'nada' }; UI.caixa = null; return; }    // tirou um dos dois dedos: não vira toque
      const f = g; g = null;
      if (e.type === 'touchcancel') { UI.caixa = null; return; }
      const p = { x: f.x0, y: f.y0 };
      if (f.tipo === 'caixa') { const b = UI.caixa; UI.caixa = null; ligaArea(false); if (b) selecionarCaixa(b, false); }
      else if (f.tipo === 'segurou') { if (UI.selecao.some(s => s.time === 0)) comandoDireito(R.telaParaMundo(p.x, p.y), false); }
      else if (f.tipo === 'toque') {
        if (UI.construindo === 'muralha') { const w = R.telaParaMundo(p.x, p.y); UI.mouseMundo = w; UI.inicioMuralha = { x: Math.round(w.x), y: Math.round(w.y) }; }
        else if (UI.construindo) fantasma = p;
        else tocou(p);
      }
    };
    cv.addEventListener('touchend', fimDoToque, { passive: false });
    cv.addEventListener('touchcancel', fimDoToque, { passive: false });

    const noMini = (e) => {
      e.preventDefault(); if (!J) return;
      const m = $('mini'), r = m.getBoundingClientRect(), t = e.touches[0], L = J.mapa.L;
      fimDaIntro(); R.centrar((t.clientX - r.left - m.clientLeft) / m.clientWidth * L - 0.5, (t.clientY - r.top - m.clientTop) / m.clientHeight * L - 0.5);
    };
    $('mini').addEventListener('touchstart', noMini, { passive: false });
    $('mini').addEventListener('touchmove', noMini, { passive: false });

    /* ---------- a cada quadro, junto do painel do jogo ---------- */
    const hudOriginal = atualizarHud;
    let obraAtual = null;
    atualizarHud = () => {
      if (UI.construindo !== obraAtual) {
        obraAtual = UI.construindo; ligaArea(false);
        fantasma = obraAtual && obraAtual !== 'muralha' ? { x: cv.width / 2, y: cv.height * 0.45 } : null;
        if (obraAtual === 'muralha') UI.mouseMundo = null;
      }
      if (fantasma) UI.mouseMundo = R.telaParaMundo(fantasma.x, fantasma.y);
      hudOriginal();
      tela.classList.toggle('temsel', UI.selecao.length > 0);
      tela.classList.toggle('emobra', !!(UI.construindo || UI.modo));
      $('celSim').style.display = UI.construindo ? '' : 'none';
    };

    /* ---------- começar, voltar, trocar de app, tela acesa ---------- */
    const iniciarOriginal = iniciar;
    iniciar = (op) => {
      if (!instalado && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen({ navigationUI: 'hide' })
        .then(() => screen.orientation.lock('landscape')).catch(() => {});
      if (instalado) navigator.storage?.persist?.().catch(() => {});       // pede ao navegador para não apagar a partida quando faltar espaço
      iniciarOriginal(op); guarda();
    };
    const guarda = () => { if (emJogo() && !(history.state && history.state.tita)) history.pushState({ tita: 1 }, ''); };
    addEventListener('click', guarda);
    addEventListener('popstate', () => {
      if (!J) return;
      if (J.fim) { location.reload(); return; }
      if (UI.construindo || UI.modo) { cancelarModo(); guarda(); }
      else if (UI.selecao.length && !UI.pausado) { UI.selecao = []; guarda(); }
      else if (!UI.pausado) { alternarPausa(); aviso('Pausado. Voltar de novo guarda a partida e sai'); guarda(); }
      else Partida.guarda().then(() => location.reload());
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden || !emJogo()) return;
      if (!UI.pausado) { alternarPausa(); aviso('Pausado. Toque em ▶ para continuar'); }
      Partida.guarda();
    });
    // também durante o jogo, para bateria que acaba ou navegador que trava; ao acabar, não há o que continuar
    let acabou = false, tGuardada = 0;
    setInterval(() => {
      if (J && J.fim && !acabou) { acabou = true; Partida.apaga(); }
      if (emJogo() && !UI.pausado && J.t - tGuardada >= 15) { tGuardada = J.t; Partida.guarda(); }
    }, 1000);

    /* ---------- continuar a partida guardada ---------- */
    const continua = (g) => { iniciar({ faccao: g.jogo.times[0].faccao }); Partida.devolve(g); tGuardada = J.t; };
    function ofereceContinuar(g) {
      const [eu, ele] = g.jogo.times.map(T => FACCOES[T.faccao].nome), s = Math.floor(g.jogo.t);
      const dif = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil' }[g.jogo.dificuldade];
      const b = novo('button', 'celContinua', `▶ Continuar partida<small>${eu} contra ${ele} · ${dif} · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</small>`, document.body);
      $('escFac').previousElementSibling.before(b);
      b.onclick = () => continua(g);
      // a guardada só some quando a nova for gravada por cima: pede um segundo toque
      let tNova = 0;
      $('jogar').addEventListener('click', (e) => {
        if (tNova) return;
        e.stopImmediatePropagation(); $('jogar').textContent = 'Apagar a guardada e começar outra?';
        tNova = setTimeout(() => { tNova = 0; $('jogar').textContent = 'Jogar'; }, 3000);
      }, true);
    }
    let trava = null, pedindo = false;
    setInterval(async () => {
      if (!navigator.wakeLock || pedindo) return;
      const quer = emJogo() && !UI.pausado && !document.hidden;
      if (quer && !trava) {
        pedindo = true;
        try { trava = await navigator.wakeLock.request('screen'); trava.addEventListener('release', () => { trava = null; }); } catch (e) { /* bateria fraca */ }
        pedindo = false;
      } else if (!quer && trava) trava.release();
    }, 1000);

    /* ---------- atalhos do ícone ---------- */
    const at = new URLSearchParams(location.search).get('atalho');
    if (at) history.replaceState(history.state, '', location.pathname);
Partida.le().then((g) => {
      if (J) return;                                   // já tocou em Jogar
      if (g && at === 'continuar') return continua(g);
      if (g) return ofereceContinuar(g);               // com partida guardada, o atalho de partida nova deixa escolher
      if (at === 'facil' || at === 'normal') iniciar({ ...escolha, dificuldade: at });
    });
  }

  /* ---------- sem internet e versão nova ---------- */
  function semInternet() {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    const sw = navigator.serviceWorker;
    sw.addEventListener('message', (e) => {
      if (e.data !== 'tita-versao-nova' || $('celNova')) return;
      const mostra = () => {
        if (emJogo()) return setTimeout(mostra, 3000);        // nunca no meio da partida
        novo('button', 'celNova', 'Versão nova pronta. Tocar para atualizar', document.body).onclick = () => location.reload();
      };
      mostra();
    });
    sw.startMessages();
    const comeca = () => {
      sw.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
      if (sw.controller) sw.controller.postMessage('tita-confere');   // só depois de tudo carregado, para não misturar versões
    };
    if (document.readyState === 'complete') comeca(); else addEventListener('load', comeca);
  }
})();
