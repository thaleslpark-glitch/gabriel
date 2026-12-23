/* Titã 2045: partida guardada no aparelho (IndexedDB, que copia o jogo com todas as ligações entre unidades, ordens e prédios).
   Usa J, BOT, R e UI do js/ui.js. Aqui não há tela: os botões e os momentos de guardar ficam no celular.js. */
const Partida = (() => {
  'use strict';
  const DO_JOGADOR = ['hist', 'tuto', 'vistas', 'velocidade', 'design', 'grupos', 'selecao', 'somLigado'];
  let banco = null;

  const abre = () => banco || (banco = new Promise((ok, erro) => {
    const p = indexedDB.open('tita-2045', 1);
    p.onupgradeneeded = () => p.result.createObjectStore('partida');
    p.onsuccess = () => ok(p.result); p.onerror = () => erro(p.error);
  }));
  const pede = async (modo, faz) => {
    const db = await abre();
    return new Promise((ok, erro) => {
      const t = db.transaction('partida', modo), r = faz(t.objectStore('partida'));
      t.oncomplete = () => ok(r.result); t.onabort = t.onerror = () => erro(t.error || r.error);
    });
  };

  // Uma partida só volta no jogo em que cabe: se uma atualização criar ou tirar campos, prédios, tropas ou pesquisas, ela é descartada.
  // Mudar números de equilíbrio não descarta.
  let formato = null;
  function forma() {
    if (formato) return formato;
    const j = new Jogo({ semente: 1 }), ks = (o) => Object.keys(o).sort().join();
    return formato = [j, j.mapa, j.times[0], j.predios[0], j.unidades[0], new IA(j, 1), PREDIOS, UNIDADES, PESQUISAS, FACCOES, CHASSIS, ARMAS, MODULOS]
      .map(ks).join('|') + `|${j.mapa.L}x${j.mapa.A}`;
  }
  const semFuncoes = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v !== 'function'));

  function retrato() {
    const { mapa, ...jogo } = semFuncoes(J), { j, ...bot } = semFuncoes(BOT);
    return { forma: forma(), quando: Date.now(), jogo, mapa: semFuncoes(mapa), bot,
      ui: Object.fromEntries(DO_JOGADOR.map(k => [k, UI[k]])), cam: { ...R.cam } };
  }

  return {
    /* true só depois de gravado de verdade */
    async guarda() {
      if (!J || J.fim) return false;
      try { const r = retrato(); await pede('readwrite', s => s.put(r, 'atual')); return true; }
      catch (e) { console.warn('partida não guardada', e); return false; }
    },
    async apaga() { try { await pede('readwrite', s => s.delete('atual')); } catch (e) { /* sem IndexedDB não há o que apagar */ } },
    async le() {
      try {
        const g = await pede('readonly', s => s.get('atual'));
        if (!g) return null;
        if (g.forma !== forma()) { this.apaga(); return null; }
        return g;
      } catch (e) { return null; }
    },
    /* troca a partida que o iniciar() acabou de criar pela guardada */
    devolve(g) {
      Object.assign(J, g.jogo); Object.assign(J.mapa, g.mapa); Object.assign(BOT, g.bot); Object.assign(UI, g.ui);
      R = window.render = new Render(J, $('cv'), $('mini'));      // o chão é pintado uma vez só, a partir do mapa
      UI.intro = null; $('apresenta')?.remove();
      Object.assign(R.cam, g.cam); R.limitar();
      $('bSom').textContent = UI.somLigado ? '🔊' : '🔇';
    },
  };
})();
