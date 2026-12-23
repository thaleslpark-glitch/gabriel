/* Apostas Focadas no celular: instalar, abrir sem internet, botão voltar e lista em dia ao reabrir.
   As contas e as telas ficam no motor.js e no app.js; daqui só se usa o que o app.js já tem (A, demo, montar, desenhar, estado). */
(() => {
  'use strict';
  const instalado = matchMedia('(display-mode:standalone)').matches || navigator.standalone;
  const estreita = matchMedia('(max-width:620px)');
  const RELER = 5 * 60e3;

  /* ---------- atalhos do ícone ---------- */
  const url = new URL(location.href), pedida = url.searchParams.get('aba');
  if (pedida) {
    url.searchParams.delete('aba');
    history.replaceState(history.state, '', url);
    if (Object.hasOwn(TELAS, pedida)) { A.aba = pedida; desenhar(); }
  }

  /* ---------- trocar de aba: começo da tela e botão voltar do Android ---------- */
  let ultima = A.aba;
  const topo = () => { if (estreita.matches) $('tela').scrollIntoView(); };
  addEventListener('click', () => {                       // window: roda depois do clique do app.js, que é no document
    const fora = A.aba !== 'combos', marcado = !!(history.state && history.state.focadas);
    if (fora && !marcado) history.pushState({ focadas: 1 }, '');
    else if (!fora && marcado) history.back();            // voltou pela aba: gasta a marca, para o voltar seguinte sair do app
    if (A.aba !== ultima) { ultima = A.aba; topo(); }
  });
  addEventListener('popstate', () => {
    if (A.aba === 'combos' || (history.state && history.state.focadas)) return;
    A.aba = ultima = 'combos'; gravar(); desenhar(); topo();
  });

  /* ---------- reabrir horas depois: tira os jogos que já começaram e pega as odds salvas pelo Apostas Inteligentes ---------- */
  const salvas = () => { try { return localStorage.getItem('ai_raw'); } catch (e) { return null; } };
  let lidaEm = Date.now(), lida = salvas();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { lida = salvas(); return; }
    if ($('buscar').disabled) return;                     // busca em andamento: ela mesma refaz a tela
    if (Date.now() - lidaEm < RELER && salvas() === lida) return;
    lidaEm = Date.now();
    if (document.activeElement) document.activeElement.blur();   // guarda o número que estava sendo digitado
    const pag = A.pag;
    if (demo) demo = exemplo();
    estado(''); montar();
    A.pag = pag; desenhar();
  });

  /* ---------- sem internet: avisa antes de tentar cada campeonato ---------- */
  document.addEventListener('click', e => {
    if (navigator.onLine || !e.target.closest('#buscar')) return;
    e.stopPropagation();
    estado('Sem internet. As odds já salvas continuam aqui; busque de novo quando a conexão voltar.', true);
    $('estado').scrollIntoView({ block: 'center' });
  }, true);

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {}));
    if (instalado && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
})();
