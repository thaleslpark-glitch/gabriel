/* Frente de Batalha no celular: instalar, jogar sem internet e continuar a partida de onde parou.
   As regras e o desenho ficam no index.html; daqui só se usa window.__jogo (S, newGame) e os botões da tela. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id), J = window.__jogo, CHAVE = 'frente_partida', VERSAO = 1;
  const NOMES = ['Fácil', 'Normal', 'Difícil'];
  const toque = matchMedia('(pointer:coarse)').matches;
  const instalado = matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches || navigator.standalone;
  const viva = () => J.S && !J.S.over;

  const css = document.createElement('style');
  css.textContent = `
html,body{overscroll-behavior:none;-webkit-touch-callout:none}
html.cel .ib{min-width:48px;height:44px}html.cel #treas{height:44px}
#cel-continua{width:min(320px,100%);margin-top:14px;min-height:52px}
#cel-nova{position:fixed;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);z-index:9;min-height:48px;padding:10px 18px;border:2px solid var(--gold);border-radius:12px;background:#0e1b20f5;font-weight:800}`;
  document.head.append(css);
  if (toque) document.documentElement.classList.add('cel');

  /* ---------- partida salva ---------- */
  // tiros e efeitos duram menos de um segundo e apontam para outros objetos: ficam de fora
  function salva() {
    const S = J.S; if (!viva()) return;
    try {
      localStorage.setItem(CHAVE, JSON.stringify({
        v: VERSAO, diff: S.diff, t: S.t, speed: S.speed, aiT: S.aiT, kills: S.kills, units: S.units, builds: S.builds,
        teams: S.teams.map(T => ({ gold: T.gold, treas: T.treas, hp: T.base.hp }))
      }));
    } catch (e) { /* sem espaço ou navegação privada: joga sem salvar */ }
  }
  const apaga = () => { try { localStorage.removeItem(CHAVE); } catch (e) { /* idem */ } };
  function guardada() {
    try {
      const g = JSON.parse(localStorage.getItem(CHAVE));
      const ok = g && g.v === VERSAO && NOMES[g.diff] && g.t >= 0 && g.teams.length === 2 && Array.isArray(g.units) &&
        g.units.every(u => u.D && u.hp > 0) && g.builds.every(b => b.def && b.hp > 0 && b.r >= 0 && b.r < 3 && b.c >= 0 && b.c < 8);
      return ok ? g : null;
    } catch (e) { return null; }
  }
  function continua() {
    const g = guardada(); if (!g) return false;
    document.querySelector(`#start [data-d="${g.diff}"]`).click();      // abre a partida pelo caminho normal do jogo
    const S = J.S;
    S.t = g.t; S.aiT = g.aiT; S.kills = g.kills; S.units = g.units; S.builds = g.builds;
    S.speed = [1, 2, 3].includes(g.speed) ? g.speed : 1; $('spd').textContent = S.speed + 'x';
    g.teams.forEach((T, i) => { S.teams[i].gold = T.gold; S.teams[i].treas = T.treas; S.teams[i].base.hp = T.hp; });
    for (const b of S.builds) S.teams[b.team].grid[b.r][b.c] = b;
    $('pau').click();                                                    // volta pausada: dá tempo de olhar o campo
    $('tip').textContent = 'Partida recuperada. Toque em ▶ para continuar';
    return true;
  }

  const bt = document.createElement('button');
  bt.id = 'cel-continua'; bt.type = 'button'; bt.className = 'btn go'; bt.onclick = continua;
  document.querySelector('#start ul').after(bt);
  function mostraContinua() {
    const g = guardada(); bt.classList.toggle('hidden', !g);
    if (g) bt.textContent = `Continuar partida · ${NOMES[g.diff]} · ${Math.floor(g.t / 60)}:${String(Math.floor(g.t % 60)).padStart(2, '0')}`;
  }
  mostraContinua();
  new MutationObserver(mostraContinua).observe($('start'), { attributes: true, attributeFilter: ['class'] });

  addEventListener('pagehide', salva);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    salva();
    if (viva()) $('tip').textContent = 'Pausado. Toque em ▶ para continuar';
  });

  /* ---------- botão voltar do Android: fecha a janela, depois pausa, depois volta ao menu ---------- */
  const guarda = () => { if (viva() && !(history.state && history.state.frente)) history.pushState({ frente: 1 }, ''); };
  if (toque || instalado) {
    addEventListener('click', guarda);
    addEventListener('popstate', () => {
      if (!J.S) return;
      if (viva() && J.S.popup) { $('popX').click(); guarda(); }
      else if (viva() && !J.S.paused) { $('pau').click(); $('tip').textContent = 'Pausado. Voltar de novo abre o menu'; guarda(); }
      else { salva(); $('again').click(); }
    });
  }

  /* ---------- a cada segundo: salva a cada 5 s, tela acesa, partida acabada ---------- */
  let trava = null, pedindo = false, n = 0;
  async function acesa() {
    if (!navigator.wakeLock || pedindo) return;
    const quer = viva() && !J.S.paused && !document.hidden;
    if (quer && !trava) {
      pedindo = true;
      try { trava = await navigator.wakeLock.request('screen'); trava.addEventListener('release', () => { trava = null; }); } catch (e) { /* bateria fraca */ }
      pedindo = false;
    } else if (!quer && trava) trava.release();
  }
  setInterval(() => {
    if (J.S && J.S.over) apaga(); else if (++n % 5 === 0 && viva() && !J.S.paused) salva();
    if (toque) acesa();
  }, 1000);

  /* ---------- atalhos do ícone ---------- */
  const at = new URLSearchParams(location.search).get('atalho');
  if (at) {
    history.replaceState(history.state, '', location.pathname);
    if (at === 'continuar') continua();
    else if (at === 'normal' && !guardada()) document.querySelector('#start [data-d="1"]').click();   // com partida salva, deixa escolher
  }

  /* ---------- sem internet e versão nova ---------- */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.addEventListener('message', e => {
      if (e.data !== 'frente-versao-nova' || $('cel-nova')) return;
      const b = document.createElement('button');
      b.id = 'cel-nova'; b.type = 'button'; b.textContent = 'Versão nova pronta. Tocar para atualizar';
      b.onclick = () => location.reload();
      const mostra = () => { if (viva()) setTimeout(mostra, 3000); else document.body.append(b); };
      mostra();
    });
    navigator.serviceWorker.startMessages();
    addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {}));
    if (instalado && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
})();
