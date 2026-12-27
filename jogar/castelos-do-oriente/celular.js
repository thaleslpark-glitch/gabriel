/* Castelos do Oriente no celular. Só toque, tela e instalação: regras, arte e IA ficam no index.html.
   Usa do jogo: SCR, S, go, pause, play, discardFromHand, laneAt, xAt, rowAt, medida53,
   defStars, traitOf, lvCard, FTRAIT, FACN. */
(() => {
  'use strict';
  const par = new URLSearchParams(location.search);
  const toque = par.has('toque') || matchMedia('(pointer:coarse)').matches;
  const instalado = matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches || navigator.standalone;
  const jogando = () => SCR === 'game' && S && S.state === 'play';
  const cv = document.getElementById('cv'), mao = document.getElementById('hand'), lixo = document.getElementById('discard');

  /* ---------- tela ---------- */
  const css = document.createElement('style');
  css.textContent = `
html.cel,html.cel body{overscroll-behavior:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
html.cel body{height:100dvh}
html.cel #cv,html.cel #hand .card{touch-action:none}
html.cel #cv{width:min(100vw,calc((100dvh - 104px)*1130/580))}
html.cel #hud{padding-left:max(8px,env(safe-area-inset-left))!important;padding-right:max(8px,env(safe-area-inset-right))!important}
html.cel #modal{padding:8px}
html.cel #modal .box{max-height:calc(100dvh - 16px);overflow:auto;overscroll-behavior:contain}
#cel-fantasma{position:fixed;left:0;top:0;z-index:95;pointer-events:none;opacity:.88;margin:0!important}
html.cel #hand .card.cel-indo{opacity:.3}
#cel-nova,#cel-deite{position:fixed;left:50%;transform:translateX(-50%);z-index:60;min-height:48px;padding:10px 18px;border:2px solid #d7b35c;border-radius:10px;background:#24121af2;color:#fff4dc;font:600 15px/1.3 var(--body,sans-serif)}
#cel-nova{top:max(8px,env(safe-area-inset-top))}
#cel-deite{top:26%;display:none;width:min(300px,84vw);z-index:9}
#cel-tela{min-width:48px;min-height:40px;border:2px solid #b8862e;border-radius:20px;background:#24121ae0;color:#fff4dc;font-size:19px;line-height:1}
#cel-ficha{position:fixed;z-index:96;pointer-events:none;width:min(290px,calc(100vw - 16px));overflow:hidden}
#cel-ficha .uct .cst{margin-left:auto;flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#2c6bd6;color:#fff;font:700 17px/1 var(--display);opacity:1}
html.cel #deck #coll .citem .indeck::after{content:none!important}
@media (max-height:500px){
  #cel-ficha{width:min(430px,calc(100vw - 16px));padding:6px 10px;font-size:12px;line-height:1.25}
  #cel-ficha .uct img{width:38px;height:38px}
  #cel-ficha .ucs{grid-template-columns:1fr 1fr;gap:1px 14px;margin-top:4px}
  #cel-ficha .ucx{margin-top:4px}#cel-ficha .ucf{margin-top:2px;font-size:11px}
}
@media (orientation:portrait){
  html.cel.cel-jogo #cel-deite{display:block}
  html.cel .hpv48 .hpP{display:none}
  html.cel #bar{gap:4px;padding-left:4px;padding-right:4px}
  html.cel #manaBox{width:66px}html.cel #orb{width:54px;height:54px;font-size:26px}
  html.cel #next{width:62px;overflow:hidden}
  html.cel #deck .back{flex:none;min-width:0;padding-left:12px!important;padding-right:12px!important;white-space:nowrap}
  html.cel #deck .plv .pxp{display:none}
}
@media (orientation:landscape) and (max-height:500px){
  html.cel #modal .box{padding:12px 18px!important}
  html.cel #modal .box:has(.fgrid){max-width:min(860px,96vw)!important}
  html.cel #modal .box:has(.fgrid) h1{font-size:24px;margin:0}
  html.cel #modal .box:has(.fgrid)>p{font-size:12.5px;line-height:1.35;margin:4px 0 8px}
  html.cel .fgrid{grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:8px;margin:0}
  html.cel .fcard{padding:6px 6px;gap:2px;font-size:11.5px}html.cel .fcard .fp{font-size:10.5px}html.cel #modal .fpics{width:54px;height:54px;margin-bottom:0}
  html.cel #modal .box:has(.fgrid) .btns{margin-top:8px}
  html.cel #menu .m53{padding-top:6px!important;padding-bottom:6px!important}
  html.cel #menu .quem53{min-height:44px}html.cel #menu .quem53 .emb{width:36px;height:36px}
  html.cel #menu .meio53{gap:6px}
  html.cel #menu .meio53 h1{margin-top:0;padding-bottom:2px;font-size:26px}
  html.cel #menu .arc53{min-height:62px;padding:5px 16px!important}
  html.cel #menu .par53 button,html.cel #menu .tres53 button{min-height:44px;padding:4px 6px!important}
  html.cel #menu .fim53 button{min-height:44px;padding-top:2px!important;padding-bottom:2px!important}
  html.cel #deck .ph.dh{padding-top:4px;padding-bottom:4px}
  html.cel #deck .dstage{padding:6px}
  html.cel #deck #pedestals{--cw:min(calc((52vw - 40px)/5),calc((100dvh - 118px)*5/14));grid-template-columns:repeat(5,var(--cw))!important;gap:6px 5px!important;width:auto!important;max-width:none!important;margin:0 auto!important}
  html.cel #deck .ped,html.cel #deck .ped .fig{width:var(--cw)!important}
  html.cel #deck .ped .fig{height:calc(var(--cw)*1.4)!important}
  html.cel #deck #pedestals{align-content:center}html.cel #deck .ped{align-self:start}
  html.cel #deck .ped .pname{transform:translateY(-4px);font-size:clamp(10px,1.45vw,13px)}
  html.cel #deck .ctitle{display:grid;grid-template-columns:auto 1fr;gap:2px 8px;padding:4px 10px;margin:0;align-items:center}
  html.cel #deck .ctitle>b,html.cel #dFound{display:none}
  html.cel #dAvg{grid-area:2/1/3/3;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  html.cel #deck .dtools{grid-area:1/2;justify-content:flex-end;gap:6px;flex-wrap:nowrap}
  html.cel #deck .dtools .tbtn{white-space:nowrap;padding-left:clamp(6px,1.6vw,14px)!important;padding-right:clamp(6px,1.6vw,14px)!important;font-size:clamp(12px,1.75vw,15px)!important}
  html.cel #coll{padding-top:6px}
}`;
  document.head.append(css);
  if (toque) document.documentElement.classList.add('cel');

  async function telaCheia() {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      await screen.orientation.lock('landscape');
    } catch (e) { /* iPhone não tem tela cheia nem trava: basta deitar o aparelho */ }
  }
  if (toque) {
    const d = document.createElement('button');
    d.id = 'cel-deite'; d.type = 'button'; d.textContent = 'Deite o celular: a arena fica bem maior';
    d.onclick = telaCheia; document.body.append(d);
    const bens = document.querySelector('#menu .bens53');
    if (bens && !instalado && document.fullscreenEnabled) {
      const b = document.createElement('button');
      b.id = 'cel-tela'; b.type = 'button'; b.textContent = '⛶'; b.setAttribute('aria-label', 'Tela cheia');
      b.onclick = () => document.fullscreenElement ? document.exitFullscreen() : telaCheia();
      bens.append(b);
    }
  }

  /* ---------- arrastar carta com o dedo (o arrastar do navegador só existe com mouse ou toque longo) ---------- */
  let arr = null;        // carta: {pid,i,id,x,y,el,fant}   mira: {pid,x,y,mira:true}
  let ultimoToque = 0;
  const MEXEU = 10;
  const miraEm = e => { S.hover = laneAt(e); S.hoverRow = S.hover < 0 ? 0 : rowAt(e, S.hover); S.hx = xAt(e); };
  const sobre = (el, e) => { const r = el.getBoundingClientRect(); return e.clientX >= r.left - 8 && e.clientX <= r.right + 8 && e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8; };
  // a mão fica por cima do pé da arena: soltar em cima da barra devolve a carta
  const naArena = e => e.clientY < document.getElementById('bar').getBoundingClientRect().top && sobre(cv, e);

  /* segurar a carta parada mostra a ficha; soltar fecha; arrastar fecha e segue o arrasto */
  const SEGURA = 380;
  let ficha = null;
  function fechaFicha() { if (ficha) { ficha.remove(); ficha = null; } }
  function abreFicha(id, el) {
    fechaFicha();
    const c = CARDS[id]; if (!c) return;
    const nv = cardLv(id), tropa = c.type === 'troop', linha = (i, n, v) => `<div><i>${i}</i>${n}<b>${v}</b></div>`;
    let h = `<div class="uct"><img alt="" src="${tropa ? pic(id) : spellPic(id)}"><div><b>${c.name}</b><span>${tropa ? `${FACN[c.f] || ''} · Nível ${nv}` : 'Feitiço'}</span></div><span class="cst">${c.cost}</span></div>`;
    if (tropa) {
      const u = { cid: id, c: lvCard(id, nv), side: 0 }; u.hp = u.max = u.c.hp;
      const d = defStars(u), k = u.c, tr = FTRAIT[c.f], t = traitOf(u);
      h += `<div class="ucs">${linha('❤', 'Vida', k.hp)}${linha('⚔', 'Ataque', `${k.dmg} a cada ${k.cd.toFixed(1).replace('.', ',')}s`)}${linha('🛡', 'Defesa', '■'.repeat(d) + '□'.repeat(5 - d))}${linha('➶', 'Alcance', k.proj ? 'De longe' : k.range > 60 ? 'Longo' : 'Corpo a corpo')}${linha('»', 'Velocidade', Math.round(k.spd))}</div>`
        + (t ? `<p class="ucx">★ ${t}</p>` : '') + (c.note && c.note !== t ? `<p class="ucf">${c.note}</p>` : '') + (tr ? `<p class="ucf">${tr[0]}: ${tr[1]}</p>` : '');
    } else h += `<p class="ucx">${c.desc || ''}</p>`;
    ficha = document.createElement('div'); ficha.id = 'cel-ficha'; ficha.className = 'ucard'; ficha.innerHTML = h;
    document.body.append(ficha);
    // acima da barra, para o dedo não tapar
    const r = el.getBoundingClientRect(), w = ficha.offsetWidth, base = Math.min(r.top, document.getElementById('bar').getBoundingClientRect().top);
    ficha.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    ficha.style.top = Math.max(8, base - ficha.offsetHeight - 8) + 'px';
    if (navigator.vibrate) navigator.vibrate(12);
  }

  function solta() {
    fechaFicha();
    if (!arr) return;
    clearTimeout(arr.espera);
    if (arr.fant) arr.fant.remove();
    mao.querySelectorAll('.cel-indo').forEach(c => c.classList.remove('cel-indo'));
    lixo.classList.remove('drop-ready'); arr = null;
  }
  function engoleClique() { cardJustDragged = true; setTimeout(() => { cardJustDragged = false; }, 180); }

  addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    ultimoToque = performance.now();
    if (arr || !jogando()) return;
    const c = e.target.closest && e.target.closest('#hand .card');
    const prox = !c && e.target.closest && e.target.closest('#next');
    if (c || prox) {
      const a = arr = { pid: e.pointerId, i: c ? +c.dataset.i : -1, id: c ? S.p[0].hand[+c.dataset.i] : S.p[0].queue[0], x: e.clientX, y: e.clientY, el: c || prox, prox: !!prox };
      a.espera = setTimeout(() => { if (arr === a && !a.foi && jogando()) { a.viu = true; abreFicha(a.id, a.el); } }, SEGURA);
    }
    else if (e.target === cv && S.sel >= 0) { arr = { pid: e.pointerId, x: e.clientX, y: e.clientY, mira: true }; miraEm(e); }
  }, true);

  addEventListener('pointermove', e => {
    if (!arr || e.pointerId !== arr.pid) return;
    if (!jogando()) return solta();
    if (arr.prox) return;                        // a próxima carta só mostra a ficha
    if (!arr.foi) {
      if (Math.hypot(e.clientX - arr.x, e.clientY - arr.y) < MEXEU) return;
      arr.foi = true; clearTimeout(arr.espera); fechaFicha();
      if (!arr.mira) {
        S.sel = arr.i;
        const r = arr.el.getBoundingClientRect(), f = arr.el.cloneNode(true);
        f.id = 'cel-fantasma'; f.style.cssText = `width:${arr.el.offsetWidth}px;height:${arr.el.offsetHeight}px`;
        const k = Math.min(1, r.height / arr.el.offsetHeight);
        arr.leva = (x, y) => { f.style.transform = `translate(${x - arr.el.offsetWidth / 2}px,${y - arr.el.offsetHeight - 26}px) scale(${k * .65})`; };
        document.body.append(f); arr.fant = f;
      }
    }
    if (!arr.mira) {
      arr.leva(e.clientX, e.clientY);
      const c = mao.querySelector(`.card[data-i="${arr.i}"]`); if (c) c.classList.add('cel-indo');
      lixo.classList.toggle('drop-ready', !(S.lixoT > 0) && sobre(lixo, e));
    }
    if (naArena(e)) miraEm(e); else S.hover = -1;
  }, true);

  addEventListener('pointerup', e => {
    if (!arr || e.pointerId !== arr.pid) return;
    const a = arr; solta();
    if (a.viu && !a.foi) return engoleClique(); // só olhou a ficha: a carta não fica escolhida
    if (!a.foi || !jogando()) return;          // toque simples: o clique do jogo cuida
    const i = a.mira ? S.sel : a.i;
    engoleClique(); placeLock();
    if (!a.mira && S.p[0].hand[i] !== a.id) { S.sel = -1; return; }
    if (!a.mira && sobre(lixo, e)) discardFromHand(i);
    else if (i >= 0 && naArena(e)) { const l = laneAt(e); if (l >= 0) play(0, i, l, xAt(e), rowAt(e, l)); }
    if (!a.mira) S.sel = -1;
    S.hover = -1;
  }, true);
  addEventListener('pointercancel', e => { if (arr && e.pointerId === arr.pid) { solta(); if (S) { S.sel = -1; S.hover = -1; } } }, true);

  // toque longo na carta não pode abrir o arrastar nem o menu do navegador
  const doDedo = () => performance.now() - ultimoToque < 3000;
  mao.addEventListener('dragstart', e => { if (doDedo()) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('contextmenu', e => { if (toque && SCR === 'game') e.preventDefault(); });

  /* ---------- botão voltar do Android ---------- */
  const guarda = () => { if (!(history.state && history.state.castelos)) history.pushState({ castelos: 1 }, ''); };
  function volta() {
    const m = document.getElementById('modal');
    if (!m.hidden) {
      const b = [...m.querySelectorAll('.btns button')].find(x => /^(Voltar|Fechar|Continuar)$/.test(x.textContent.trim()));
      if (b) b.click();
      return true;                               // resultado e 1ª escolha de facção: fica na tela
    }
    if (jogando()) { pause(); return true; }
    if (SCR !== 'menu') { go('menu'); return true; }
    return false;
  }
  if (toque || instalado) {
    addEventListener('pointerdown', guarda, true);
    addEventListener('popstate', () => { if (volta()) guarda(); else toast('Volte de novo para sair.'); });
  }

  /* ---------- tela acesa, pausa ao sair, som ---------- */
  let trava = null, pedindo = false;
  async function acesa() {
    if (!navigator.wakeLock || pedindo) return;
    const quer = jogando() && !document.hidden;
    if (quer && !trava) {
      pedindo = true;
      try { trava = await navigator.wakeLock.request('screen'); trava.addEventListener('release', () => { trava = null; }); } catch (e) { /* bateria fraca */ }
      pedindo = false;
    } else if (!quer && trava) trava.release();
  }
  setInterval(() => {
    document.documentElement.classList.toggle('cel-jogo', SCR === 'game');
    if (toque) acesa();
  }, 1000);
  document.addEventListener('visibilitychange', () => {
    if (!toque) return;
    if (document.hidden) { solta(); if (jogando()) pause(); if (SFX.ctx && SFX.ctx.state === 'running') SFX.ctx.suspend(); }
    else if (SFX.ctx && SFX.ctx.state === 'suspended') SFX.ctx.resume();
  });

  /* ---------- atalhos do ícone ---------- */
  const at = par.get('atalho');
  if (['arcade', 'new', 'deck'].includes(at) && SAVE.fac) {
    const b = document.querySelector(`#menu [data-go="${at}"]`); if (b) b.click();
    history.replaceState(history.state, '', location.pathname);
  }

  /* ---------- sem internet e versão nova ---------- */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.addEventListener('message', e => {
      if (e.data !== 'castelos-versao-nova' || document.getElementById('cel-nova')) return;
      const b = document.createElement('button');
      b.id = 'cel-nova'; b.type = 'button'; b.textContent = 'Versão nova pronta. Tocar para atualizar';
      b.onclick = () => location.reload();
      const mostra = () => { if (SCR === 'game') setTimeout(mostra, 3000); else document.body.append(b); };
      mostra();
    });
    navigator.serviceWorker.startMessages();
    addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {}));
    if (instalado && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
})();
