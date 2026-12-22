// Interface no estilo Age of Empires: barra de recursos, painel de comandos com atalhos,
// operário ocioso, construção com operários, muralha arrastando, som e laço principal.
'use strict';

const $ = (id) => document.getElementById(id);
const UI = {
  selecao: [], construindo: null, caixa: null, mouseMundo: null, mouseTela: null, modo: null, inicioMuralha: null,
  grupos: {}, pausado: false, somLigado: true, assinatura: '', assCmd: '', design: { chassis: 'leve', arma: 'metralhadora', modulo: 'nenhum' },
  velocidade: 1, idxOcioso: 0,
};
let J, R, BOT;

// ---------- menu ----------
const escolha = { faccao: 'humanos', dificuldade: 'normal', inimigo: 'aleatorio' };
for (const [id, campo] of [['escFac', 'faccao'], ['escDif', 'dificuldade'], ['escIni', 'inimigo']]) {
  $(id).addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    [...$(id).children].forEach(c => c.classList.toggle('sel', c === b)); escolha[campo] = b.dataset.v;
  });
}
// fundo vivo do menu: partida bot contra bot passando devagar atrás da caixa
let DEMO = null;
function fundoMenu() {
  const cvF = $('fundo'); if (!cvF || new URLSearchParams(location.search).get('auto')) return;
  try {
    const j = new Jogo({ faccao: 'humanos', dificuldade: 'dificil', semente: 1 + (Date.now() % 997) });
    j.som = null; j.times[0].ia = true; j.revelarTudo = true;
    const bots = [new IA(j, 0), new IA(j, 1)]; bots.forEach(b => b.proxAtaque = 240);
    const r = new Render(j, cvF, document.createElement('canvas'));
    const vazio = { selecao: [], construindo: null, caixa: null, mouseMundo: null };
    DEMO = { parar: false };
    const d = DEMO; let ult = performance.now(), ang = 0;
    const quadro = (agora) => {
      if (d.parar) return;
      const dt = Math.min(0.1, (agora - ult) / 1000); ult = agora;
      if (cvF.width !== cvF.clientWidth) { cvF.width = cvF.clientWidth; cvF.height = cvF.clientHeight; }
      const n = j.t < 150 ? 8 : Math.max(1, Math.round(dt * 30)); // começo acelerado para a base aparecer logo
      for (let k = 0; k < n; k++) { j.passo(1 / 30); bots[0].passo(1 / 30); bots[1].passo(1 / 30); }
      ang += dt * 0.03;
      // vai e volta entre as duas bases, passando pelo meio do mapa onde acontecem as batalhas
      const b0 = j.mapa.bases[0], b1 = j.mapa.bases[1], k = 0.5 - 0.5 * Math.cos(ang * 2), lado = Math.sin(ang * 3) * 6;
      r.cam.z = 0.9; r.centrar(b0.x + (b1.x - b0.x) * k + lado, b0.y + (b1.y - b0.y) * k - lado);
      r.desenhar(vazio);
      if (j.fim) { d.parar = true; DEMO = null; setTimeout(fundoMenu, 500); return; }
      requestAnimationFrame(quadro);
    };
    requestAnimationFrame(quadro);
  } catch (e) { console.warn('fundo do menu', e); }
}
fundoMenu();
$('jogar').onclick = () => iniciar(escolha);
$('bSair').onclick = () => location.reload();
$('bPausa').onclick = () => alternarPausa();
$('bSom').onclick = () => { UI.somLigado = !UI.somLigado; $('bSom').textContent = UI.somLigado ? '🔊' : '🔇'; };
$('bOcioso').onclick = () => proximoOcioso();

function iniciar(op) {
  if (DEMO) { DEMO.parar = true; DEMO = null; }
  $('menu').style.display = 'none'; $('tela').style.display = 'flex';
  const q = new URLSearchParams(location.search);
  J = new Jogo({ faccao: op.faccao, inimigo: op.inimigo, dificuldade: op.dificuldade, semente: +q.get('semente') || (Date.now() % 100000) });
  R = new Render(J, $('cv'), $('mini'));
  BOT = new IA(J, 1);
  J.som = tocarSom;
  window.jogo = J; window.bot = BOT; window.ui = UI; window.render = R;
  redimensionar();
  const hq = J.hqDe(0); R.centrar(hq.x, hq.y + 1);
  // câmera de apresentação: abre de longe e aproxima da base em ~2,5 s, com o nome da facção
  UI.intro = { t: 0, x: hq.x, y: hq.y + 1 };
  const ap = document.createElement('div'); ap.id = 'apresenta';
  ap.innerHTML = `<b style="color:${FACCOES[op.faccao].cor}">${FACCOES[op.faccao].nome}</b><span>Titã, 2045</span>`;
  $('meio').appendChild(ap);
  UI.selecao = [];
  requestAnimationFrame(laco);
}
window.addEventListener('resize', () => J && redimensionar());
function redimensionar() { const c = $('cv'), r = c.getBoundingClientRect(); c.width = r.width; c.height = r.height; R.limitar(); }

// ---------- laço ----------
let ultimo = performance.now(), acum = 0;
const PASSO = 1 / 30;
function laco(agora) {
  const dt = Math.min(0.25, (agora - ultimo) / 1000); ultimo = agora;
  if (!UI.pausado && !J.fim) {
    acum += dt * UI.velocidade;
    let n = 0;
    while (acum >= PASSO && n++ < 20) { J.passo(PASSO); BOT.passo(PASSO); acum -= PASSO; }
    // histórico para o gráfico do fim (a cada 20 s de jogo)
    if (!UI.hist) UI.hist = [];
    if (!UI.hist.length || J.t - UI.hist[UI.hist.length - 1].t >= 20) UI.hist.push({ t: J.t,
      mil: [0, 1].map(t => J.unidades.filter(u => u.time === t && u.chave !== 'operario').length),
      col: [0, 1].map(t => LISTA_REC.reduce((s, r) => s + J.times[t].coletado[r], 0)) });
  }
  if (UI.intro) {
    const it = UI.intro; it.t += dt; const k = Math.min(1, it.t / 2.5), e = 1 - Math.pow(1 - k, 3);
    R.cam.z = 0.55 + 0.45 * e; R.centrar(it.x, it.y);
    const ap = $('apresenta'); if (ap) ap.style.opacity = it.t < 2.5 ? 1 : Math.max(0, 1 - (it.t - 2.5) / 1.2);
    if (it.t > 3.7) { UI.intro = null; if (ap) ap.remove(); }
  } else rolarCamera(dt);
  UI.selecao = UI.selecao.filter(e => e.hp > 0 && J.ents.has(e.id) && (e.time === 0 || J.visivelPara(0, e)));
  R.desenhar(UI);
  atualizarHud();
  tutorial();
  requestAnimationFrame(laco);
}

function rolarCamera(dt) {
  const v = 750 * dt / R.cam.z; let dx = 0, dy = 0;
  if (teclas.ArrowLeft) dx -= v; if (teclas.ArrowRight) dx += v; if (teclas.ArrowUp) dy -= v; if (teclas.ArrowDown) dy += v;
  const m = UI.mouseTela, c = $('cv');
  if (m && m.dentro && !UI.caixa) {
    if (m.x < 8) dx -= v; if (m.x > c.width - 8) dx += v; if (m.y < 8) dy -= v; if (m.y > c.height - 8) dy += v;
  }
  if (dx || dy) { R.cam.x += dx; R.cam.y += dy; R.limitar(); }
}
function alternarPausa() { UI.pausado = !UI.pausado; $('bPausa').textContent = UI.pausado ? '▶ Continuar' : '⏸ Pausa'; }

// ---------- seleção utilitária ----------
const minhasUnidades = () => UI.selecao.filter(s => s.tipo === 'u' && s.time === 0);
const meusOperarios = () => minhasUnidades().filter(u => u.chave === 'operario');
function ociosos() { return J.unidades.filter(u => u.time === 0 && u.chave === 'operario' && !u.ordens.length); }
function proximoOcioso() {
  const l = ociosos(); if (!l.length) return;
  UI.idxOcioso = (UI.idxOcioso + 1) % l.length;
  const u = l[UI.idxOcioso]; UI.selecao = [u]; R.centrar(u.x, u.y); somSelecao(u);
}

// ---------- entrada ----------
const teclas = {};
const cv = $('cv');
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('mousemove', (e) => {
  UI.mouseTela = { x: e.offsetX, y: e.offsetY, dentro: true };
  UI.mouseMundo = R.telaParaMundo(e.offsetX, e.offsetY);
  if (UI.caixa) { UI.caixa.x1 = e.offsetX; UI.caixa.y1 = e.offsetY; }
  cv.style.cursor = cursorPara(UI.mouseMundo);
});
cv.addEventListener('mouseleave', () => { if (UI.mouseTela) UI.mouseTela.dentro = false; });
cv.addEventListener('mousedown', (e) => {
  const w = R.telaParaMundo(e.offsetX, e.offsetY);
  if (e.button === 0) {
    if (UI.construindo === 'muralha') { UI.inicioMuralha = { x: Math.round(w.x), y: Math.round(w.y) }; return; }
    if (UI.construindo) { colocarPredio(w, e.shiftKey); return; }
    if (UI.modo) { comandoModo(w, e.shiftKey); return; }
    UI.caixa = { x0: e.offsetX, y0: e.offsetY, x1: e.offsetX, y1: e.offsetY };
  } else if (e.button === 2) {
    if (UI.construindo || UI.modo) { cancelarModo(); return; }
    comandoDireito(w, e.shiftKey);
  }
});
window.addEventListener('mouseup', (e) => {
  if (e.button !== 0) return;
  if (UI.construindo === 'muralha' && UI.inicioMuralha) {
    const pts = UI.linhaMuralha(); UI.inicioMuralha = null;
    const ops = meusOperarios();
    const feitos = J.construirLinha(0, 'muralha', pts, ops);
    if (feitos.length) somUi('construir'); else { evento('Não dá para construir aí (ou falta silício)', true); somUi('erro'); }
    if (!e.shiftKey) cancelarModo();
    return;
  }
  if (!UI.caixa) return;
  const b = UI.caixa; UI.caixa = null;
  if (Math.abs(b.x1 - b.x0) < 5 && Math.abs(b.y1 - b.y0) < 5) cliqueSelecao(R.telaParaMundo(b.x0, b.y0), e.shiftKey, e.detail >= 2);
  else selecionarCaixa(b, e.shiftKey);
});
UI.linhaMuralha = () => {
  const a = UI.inicioMuralha, w = UI.mouseMundo; if (!w) return [];
  const b = { x: Math.round(w.x), y: Math.round(w.y) };
  if (!a) return [b];
  const pts = [], n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
  for (let i = 0; i <= n; i++) { const t = n ? i / n : 0; const p = { x: Math.round(a.x + (b.x - a.x) * t), y: Math.round(a.y + (b.y - a.y) * t) }; if (!pts.some(q => q.x === p.x && q.y === p.y)) pts.push(p); }
  return pts.slice(0, 40);
};
cv.addEventListener('wheel', (e) => {
  e.preventDefault();
  const antes = R.telaParaMundo(e.offsetX, e.offsetY);
  R.cam.z = Math.max(0.5, Math.min(1.6, R.cam.z * (e.deltaY < 0 ? 1.1 : 0.9)));
  R.cam.x = P(antes.x) - e.offsetX / R.cam.z; R.cam.y = P(antes.y) - e.offsetY / R.cam.z; R.limitar();
}, { passive: false });

const mini = $('mini');
function miniPonto(e) { const s = mini.width / J.mapa.L; return { x: e.offsetX / s - 0.5, y: e.offsetY / s - 0.5 }; }
mini.addEventListener('mousedown', (e) => {
  if (e.button === 2) { comandoDireito(miniPonto(e), e.shiftKey, true); return; }
  UI.arrastoMini = true; const p = miniPonto(e); R.centrar(p.x, p.y);
});
mini.addEventListener('mousemove', (e) => { if (UI.arrastoMini) { const p = miniPonto(e); R.centrar(p.x, p.y); } });
window.addEventListener('mouseup', () => UI.arrastoMini = false);
mini.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('keydown', (e) => {
  if (!J) return;
  teclas[e.key] = true;
  const k = e.key.toLowerCase();
  if (/^[1-9]$/.test(e.key)) {
    const minhas = minhasUnidades();
    if (e.ctrlKey) { UI.grupos[e.key] = minhas.slice(); e.preventDefault(); evento(`Grupo ${e.key} criado (${minhas.length})`); }
    else if (UI.grupos[e.key]) {
      const g = UI.grupos[e.key].filter(u => u.hp > 0);
      if (g.length) { if (UI.ultimoGrupo === e.key && performance.now() - UI.ultimoGrupoT < 400) R.centrar(g[0].x, g[0].y); UI.selecao = g; }
      UI.ultimoGrupo = e.key; UI.ultimoGrupoT = performance.now();
    }
    return;
  }
  if (k === 'escape') { cancelarModo(); UI.selecao = []; return; }
  if (e.key === 'F2') { alternarPausa(); e.preventDefault(); return; }
  if (k === '.') { proximoOcioso(); return; }
  if (k === 'delete') { excluirSelecao(); return; }
  if (k === ' ') { const ev = [...J.eventos].reverse().find(v => v.x != null); if (ev) R.centrar(ev.x, ev.y); e.preventDefault(); return; }
  if (e.key === '+' || e.key === '=') { UI.velocidade = Math.min(4, UI.velocidade + 0.5); return; }
  if (e.key === '-') { UI.velocidade = Math.max(0.5, UI.velocidade - 0.5); return; }
  // atalhos dos botões do painel de comandos
  const bt = [...$('comandos').querySelectorAll('[data-tecla]')].find(b => b.dataset.tecla === k.toUpperCase());
  if (bt && !e.ctrlKey) { if (!bt.disabled) bt.click(); else somUi('erro'); return; }
  if (k === 'h') { const hq = J.hqDe(0); if (hq) { UI.selecao = [hq]; R.centrar(hq.x, hq.y); } return; }
  if (k === 'm') $('bSom').click();
});
window.addEventListener('keyup', (e) => { teclas[e.key] = false; });

function cancelarModo() { UI.construindo = null; UI.modo = null; UI.inicioMuralha = null; dica(''); }
function excluirSelecao() {
  for (const s of UI.selecao) if (s.time === 0) { if (s.tipo === 'p' && !s.pronto) J.devolver(0, PREDIOS[s.chave].custo); J.morrer(s); }
  UI.selecao = [];
}

function cursorPara(w) {
  if (UI.construindo) return 'copy';
  if (UI.modo) return 'crosshair';
  const ent = entidadeEm(w), minhas = minhasUnidades();
  if (ent && ent.time !== 0 && minhas.some(u => u.arma)) return 'crosshair';
  if (minhas.some(u => u.chave === 'operario') && (recursoEm(w) || (ent && ent.time === 0 && ent.tipo === 'p' && (!ent.pronto || ent.hp < ent.hpMax || ent.chave === 'fazenda')))) return 'cell';
  return ent ? 'pointer' : 'default';
}

function entidadeEm(w) {
  let melhor = null, md = 1e9;
  for (const u of J.unidades) {
    if (u.time !== 0 && !J.visivelPara(0, u)) continue;
    const d = Math.hypot(u.x - w.x, u.y - w.y);
    if (d < Math.max(0.45, u.raio + 0.1) && d < md) { md = d; melhor = u; }
  }
  if (melhor) return melhor;
  for (const p of J.predios) {
    if (p.time !== 0 && !R.explorado(p)) continue;
    if (w.x > p.tx - 0.5 && w.x < p.tx + p.tam - 0.5 && w.y > p.ty - 0.5 && w.y < p.ty + p.tam - 0.5) return p;
  }
  return null;
}
function recursoEm(w) { const m = J.mapa, x = Math.round(w.x), y = Math.round(w.y); return m.dentro(x, y) && m.recTipo[m.i(x, y)] && J.times[0].expl[m.i(x, y)] ? { x, y, rec: TIPO_REC[m.recTipo[m.i(x, y)]] } : null; }

function cliqueSelecao(w, shift, duplo) {
  const e = entidadeEm(w);
  if (!e) { if (!shift) UI.selecao = []; return; }
  if (duplo && e.time === 0) {
    const c = R.cam, tela = (u) => P(u.x) > c.x && P(u.x) < c.x + cv.width / c.z && P(u.y) > c.y && P(u.y) < c.y + cv.height / c.z;
    const lista = e.tipo === 'u' ? J.unidades : J.predios;
    UI.selecao = lista.filter(u => u.time === 0 && u.chave === e.chave && (u.chave !== 'veiculo' || u.design.chassis === e.design.chassis) && tela(u));
    return;
  }
  if (shift && e.tipo === 'u' && e.time === 0) {
    UI.selecao = UI.selecao.includes(e) ? UI.selecao.filter(s => s !== e) : UI.selecao.filter(s => s.tipo === 'u' && s.time === 0).concat(e);
  } else UI.selecao = [e];
  if (e.time === 0) somSelecao(e);
}
function selecionarCaixa(b, shift) {
  const a = R.telaParaMundo(Math.min(b.x0, b.x1), Math.min(b.y0, b.y1)), z = R.telaParaMundo(Math.max(b.x0, b.x1), Math.max(b.y0, b.y1));
  let us = J.unidades.filter(u => u.time === 0 && u.x >= a.x - 0.3 && u.x <= z.x + 0.3 && u.y >= a.y - 0.3 && u.y <= z.y + 0.3);
  if (us.some(u => u.chave !== 'operario')) us = us.filter(u => u.chave !== 'operario'); // tropas têm prioridade, como no AoE
  UI.selecao = shift ? [...new Set(UI.selecao.filter(s => s.tipo === 'u').concat(us))] : us;
  if (us.length) somSelecao(us[0]);
}

function marcarOrdem(w, cor) { J.efeitos.push({ tipo: 'ordem', x: w.x, y: w.y, cor, t: 0, max: 0.5 }); }

function comandoDireito(w, shift, doMini) {
  const minhas = minhasUnidades();
  const preds = UI.selecao.filter(s => s.tipo === 'p' && s.time === 0 && PREDIOS[s.chave].produz);
  if (!minhas.length) { if (preds.length) { preds.forEach(p => p.rally = { x: w.x, y: w.y }); marcarOrdem(w, '#fff'); } return; }
  const alvo = doMini ? null : entidadeEm(w);
  if (alvo && alvo.time !== 0) {
    J.ordenar(minhas.filter(u => u.arma), { tipo: 'atacar', alvo }, shift);
    J.ordenar(minhas.filter(u => !u.arma), { tipo: 'mover', x: alvo.x, y: alvo.y }, shift);
    marcarOrdem(alvo, '#ff5a4a'); somUi('ok'); return;
  }
  const ops = minhas.filter(u => u.chave === 'operario'), resto = minhas.filter(u => u.chave !== 'operario');
  const rec = doMini ? null : recursoEm(w);
  if (ops.length) {
    if (alvo && alvo.tipo === 'p' && alvo.time === 0 && !alvo.pronto) J.ordenar(ops, { tipo: 'construir', predio: alvo }, shift);
    else if (alvo && alvo.chave === 'fazenda' && alvo.pronto) {
      const livre = !alvo.fazendeiro || ops.includes(alvo.fazendeiro);
      J.ordenar(ops.slice(0, 1), livre ? { tipo: 'coletar', fazenda: alvo, rec: 'bio' } : { tipo: 'mover', x: alvo.x, y: alvo.y }, shift);
      if (ops.length > 1) J.ordenar(ops.slice(1), { tipo: 'mover', x: alvo.x, y: alvo.y + 1.5 }, shift);
    } else if (alvo && alvo.tipo === 'p' && alvo.time === 0 && alvo.hp < alvo.hpMax) J.ordenar(ops, { tipo: 'reparar', predio: alvo }, shift);
    else if (alvo && alvo.tipo === 'p' && alvo.time === 0 && PREDIOS[alvo.chave].deposito) {
      ops.forEach(u => {
        if (u.carga > 0 && PREDIOS[alvo.chave].deposito.includes(u.cargaRec)) {
          const ult = u.ultimaColeta || {}; J.ordenar([u], ult.fazenda ? { tipo: 'coletar', fazenda: ult.fazenda, rec: 'bio' } : { tipo: 'coletar', rec: u.cargaRec, x: ult.x, y: ult.y });
          u.col = { estado: 'voltar' };
        } else J.ordenar([u], { tipo: 'mover', x: w.x, y: w.y });
      });
    } else if (rec) J.ordenar(ops, { tipo: 'coletar', rec: rec.rec, x: rec.x, y: rec.y }, shift);
    else J.ordenar(ops, { tipo: 'mover', x: w.x, y: w.y }, shift);
  }
  if (resto.length) J.ordenar(resto, { tipo: 'mover', x: w.x, y: w.y, formacao: true }, shift);
  marcarOrdem(w, '#7dff8a'); somUi('ok');
}

function comandoModo(w, shift) {
  const minhas = minhasUnidades();
  if (UI.modo === 'atacar') J.ordenar(minhas, { tipo: 'atacarMover', x: w.x, y: w.y, formacao: true }, shift);
  if (UI.modo === 'patrulha') J.ordenar(minhas, { tipo: 'patrulha', x: w.x, y: w.y, formacao: true }, shift);
  marcarOrdem(w, UI.modo === 'atacar' ? '#ff5a4a' : '#5ac8ff'); somUi('ok');
  if (!shift) cancelarModo();
}

function colocarPredio(w, shift) {
  const c = UI.construindo, tam = PREDIOS[c].tam;
  const tx = Math.round(w.x - tam / 2 + 0.5), ty = Math.round(w.y - tam / 2 + 0.5);
  if (J.construir(0, c, tx, ty, meusOperarios(), shift)) { somUi('construir'); if (!shift || !J.pode(0, PREDIOS[c].custo)) cancelarModo(); }
  else { evento(!J.pode(0, PREDIOS[c].custo) ? 'Recursos insuficientes' : 'Não dá para construir aí', true); somUi('erro'); }
}

// ---------- painéis ----------
function dica(t) { const d = $('dica'); d.textContent = t; d.style.display = t ? 'block' : 'none'; }
function evento(txt, alerta) { J.eventos.push({ txt, t: J.t, alerta }); if (J.eventos.length > 6) J.eventos.shift(); }

function atualizarHud() {
  const T = J.times[0];
  $('rBio').textContent = Math.floor(T.rec.bio); $('rFerro').textContent = Math.floor(T.rec.ferro);
  $('rUranio').textContent = Math.floor(T.rec.uranio); $('rSilicio').textContent = Math.floor(T.rec.silicio);
  const pop = $('rPop'); pop.textContent = `${T.pop}/${T.popMax}`; pop.className = T.pop >= T.popMax ? 'cheio' : '';
  const n = ociosos().length; $('nOcioso').textContent = n; $('bOcioso').classList.toggle('tem', n > 0);
  // ocioso há mais de 6 s ou população travada com fila esperando: pisca para chamar atenção (estilo AoE)
  UI.tOcioso = n > 0 ? (UI.tOcioso || 0) + 1 / 60 : 0;
  $('bOcioso').classList.toggle('alarme', UI.tOcioso > 6); $('bOcioso').classList.toggle('pisca', UI.tOcioso > 6);
  const travado = J.predios.some(p => p.time === 0 && p.esperandoCasa);
  pop.classList.toggle('pisca', travado); pop.title = travado ? 'População cheia: construa Habitações' : '';
  atualizarObjetivo(T);
  const av = J.predios.find(p => p.time === 0 && p.fila[0] && p.fila[0].era);
  $('hEra').textContent = FACCOES[T.faccao].nome + ' · tecnologia ' + T.era + '/4';
  const s = Math.floor(J.t); $('hTempo').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}${UI.velocidade !== 1 ? ` ×${UI.velocidade}` : ''}`;
  $('eventos').innerHTML = J.eventos.filter(e => J.t - e.t < 8).map(e => `<div class="${e.alerta ? 'alerta' : ''}" style="opacity:${Math.min(1, 8 - (J.t - e.t))}">${e.txt}</div>`).join('');
  painelInfo();
  painelComandos();
  if (J.fim && $('fim').style.display !== 'flex') {
    $('fim').style.display = 'flex';
    const venceu = J.fim.vencedor === 0;
    $('fimTit').textContent = venceu ? 'Vitória!' : 'Derrota';
    $('fimTit').style.color = venceu ? '#6dff7a' : '#ff5a4a';
    desenharGraficoFim();
    $('fimTxt').textContent = `Tempo ${$('hTempo').textContent} · coletado: ${LISTA_REC.map(r => RECURSOS[r].icone + Math.round(T.coletado[r])).join(' ')}`;
  }
}

// objetivo na barra de cima: o que falta para a próxima era
function atualizarObjetivo(T) {
  // sem eras: o objetivo aponta o próximo prédio-chave que libera tropas novas
  const el = $('hObj'), F = FACCOES[T.faccao], n = T.era + 1;
  const txt = PREDIO_NIVEL[n] ? `Libere mais tropas: construa ${F.predios[PREDIO_NIVEL[n]]}` : 'Arsenal completo: destrua a base inimiga';
  if (el.dataset.t !== txt) { el.dataset.t = txt; el.innerHTML = txt; }
}

// gráfico da tela de fim, como o do AoE: exército e total coletado dos dois lados ao longo da partida
function desenharGraficoFim() {
  const cv2 = $('fimGraf'), g = cv2.getContext('2d'), H = UI.hist || [];
  if (H.length < 2) { cv2.style.display = 'none'; return; }
  const W = cv2.width, A = cv2.height, cores = J.times.map(T => FACCOES[T.faccao].cor), tMax = H[H.length - 1].t;
  g.clearRect(0, 0, W, A); g.font = '11px Arial';
  const painel = (y0, h, titulo, val) => {
    const max = Math.max(1, ...H.flatMap(val));
    g.strokeStyle = '#3a2e24'; g.strokeRect(30, y0, W - 40, h);
    g.fillStyle = '#c9b8a0'; g.fillText(titulo + ' (máx. ' + Math.round(max) + ')', 34, y0 + 12);
    for (const t of [0, 1]) {
      g.strokeStyle = cores[t]; g.lineWidth = 2; g.beginPath();
      H.forEach((p, i) => { const x = 30 + (W - 40) * p.t / tMax, y = y0 + h - (h - 16) * val(p)[t] / max; i ? g.lineTo(x, y) : g.moveTo(x, y); });
      g.stroke();
    }
  };
  painel(4, 100, 'Exército', p => p.mil);
  painel(112, 100, 'Total coletado', p => p.col);
  g.fillStyle = '#c9b8a0'; for (let m = 0; m <= tMax / 60; m += 5) g.fillText(m + 'm', 30 + (W - 40) * m * 60 / tMax - 6, A - 4);
  J.times.forEach((T, i) => { g.fillStyle = cores[i]; g.fillText((i === 0 ? 'Você: ' : 'Bot: ') + FACCOES[T.faccao].nome, W - 120, 22 + i * 14); });
}

// ----- painel de comandos (direita) -----
// miniatura do sprite 3D no botão (se o atlas existir): unidade de frente (direção 2), prédio na vista única
function icone(fac, chave, tam = 24, classe = 'ico') {
  const a = window.ATLAS && (ATLAS[fac + '/' + chave] || (UNIDADES[chave] && UNIDADES[chave].faccao && ATLAS[UNIDADES[chave].faccao + '/' + chave]));
  if (!a) return '';
  const q = a.q[2] || a.q[0], s = Math.min(tam / q[2], tam * 0.92 / q[3]);
  return `<span class="${classe}" style="width:${(q[2] * s).toFixed(1)}px;height:${(q[3] * s).toFixed(1)}px;background-size:${(2048 * s).toFixed(1)}px auto;background-position:-${(q[0] * s).toFixed(1)}px -${(q[1] * s).toFixed(1)}px"></span>`;
}
function botao(tecla, titulo, custo, extra, dica, desab, travado) {
  return `<button class="bt${travado ? ' travado' : ''}" data-tecla="${tecla || ''}" ${extra} ${desab ? 'disabled' : ''} title="${dica || ''}">${titulo}${tecla ? `<span class="tec">${tecla}</span>` : ''}<small>${custo || ''}</small></button>`;
}

function painelComandos() {
  const T = J.times[0], F = FACCOES[T.faccao], sel = UI.selecao, el = $('comandos');
  const ops = meusOperarios(), tropas = minhasUnidades().filter(u => u.chave !== 'operario');
  const p = sel.length === 1 && sel[0].tipo === 'p' && sel[0].time === 0 ? sel[0] : null;
  const recs = LISTA_REC.map(r => Math.floor(T.rec[r] / 5)).join(',');
  const ass = sel.map(s => s.id).join(',') + '|' + recs + '|' + T.era + '|' + Object.keys(T.pesq).length + '|' + (p ? p.pronto + ':' + p.fila.length : '') + '|' + UI.construindo + '|' + J.predios.filter(x => x.time === 0 && x.pronto).length + '|' + J.avancando(0);
  if (ass === UI.assCmd) return;
  UI.assCmd = ass;
  let h = '';
  if (ops.length && !tropas.length) {
    h = '<h4>Construir</h4>';
    for (const c of ORDEM_PREDIOS) {
      const d = PREDIOS[c], era = J.eraPredio(c), okEra = T.era >= era, okReq = (d.req || []).every(r => J.temPredio(0, r));
      const motivo = !okEra ? J.requerNivel(0, era) : !okReq ? 'Requer ' + d.req.map(r => F.predios[r]).join(', ') : '';
      h += botao(ATALHO_PREDIO[c], icone(T.faccao, c) + F.predios[c], textoCusto(d.custo), `data-construir="${c}"`, motivo || (d.pop ? `+${d.pop} de população` : ''), !okEra || !okReq || !J.pode(0, d.custo), !okEra);
    }
    h += botao('', 'Parar', '', 'data-acao="parar"');
  } else if (tropas.length || ops.length) {
    h = '<h4>Ordens</h4>' + botao('A', 'Atacar andando', '', 'data-acao="atacar"') + botao('S', 'Parar', '', 'data-acao="parar"') + botao('P', 'Patrulhar', '', 'data-acao="patrulha"') + botao('X', 'Excluir', 'Del', 'data-acao="excluir"');
  } else if (p && p.pronto) {
    const d = PREDIOS[p.chave], teclas = 'QWERTASDFGZXCV'; let i = 0;
    h = `<h4>${J.nomePredio(p)}</h4>`;
    if (d.produz) for (const c of d.produz) {
      if (c === 'veiculo' || (UNIDADES[c].faccao && UNIDADES[c].faccao !== T.faccao)) continue;
      const u = UNIDADES[c], okEra = T.era >= u.era, okPq = c !== 'espiao' || T.pesq.espionagem;
      h += botao(teclas[i++], icone(T.faccao, c) + F.unidades[c], textoCusto(u.custo), `data-prod="${c}"`, !okEra ? J.requerNivel(0, u.era) : !okPq ? 'Requer pesquisa: Camuflagem óptica' : (PAPEIS[c] || ''), !okEra || !okPq || !J.pode(0, u.custo), !okEra);
    }
    if (p.chave === 'fabrica') h += botao(teclas[i++], 'Produzir veículo', textoCusto(J.statsUnidade(0, 'veiculo', UI.design).custo), 'data-acao="veiculo"', 'Monte o veículo no painel do meio', !J.pode(0, J.statsUnidade(0, 'veiculo', UI.design).custo));
    if (false) { // sem avanço de eras
      const r = J.requisitoEra(0), prox = ERAS[T.era];
      const falta = r.tem < r.precisa ? `Precisa de ${r.precisa} destes prédios prontos: ${r.tipos.map(c => F.predios[c]).join(', ')}` : '';
      h += botao(teclas[i++], `Avançar: ${prox.nome}`, textoCusto(prox.custo), 'data-era="1"', falta || `${prox.tempo}s`, !!falta || J.avancando(0) || !J.pode(0, prox.custo));
    }
    for (const [k, pq] of Object.entries(PESQUISAS)) {
      if (pq.predio !== p.chave || T.pesq[k] || J.pesquisando(0, k)) continue;
      const okEra = T.era >= pq.era, okReq = !pq.req || T.pesq[pq.req];
      h += botao(teclas[i++], pq.nome, textoCusto(pq.custo), `data-pesq="${k}"`, pq.desc + (!okEra ? ' · ' + J.requerNivel(0, pq.era) : '') + (!okReq ? ` · Requer ${PESQUISAS[pq.req].nome}` : ''), !okEra || !okReq || !J.pode(0, pq.custo), !okEra);
    }
    h += botao('', 'Excluir', 'Del', 'data-acao="excluir"');
  } else h = '<h4>Comandos</h4><div class="mu" style="grid-column:1/-1">Selecione operários para construir. Aperte <kbd>.</kbd> para achar um operário ocioso e <kbd>H</kbd> para o Centro de Comando.</div>';
  el.innerHTML = h;
  el.querySelectorAll('[data-construir]').forEach(b => b.onclick = () => { UI.construindo = b.dataset.construir; UI.modo = null; dica(`${F.predios[UI.construindo]}: clique no mapa${UI.construindo === 'muralha' ? ' e arraste' : ''} (Shift coloca vários, botão direito cancela)`); });
  el.querySelectorAll('[data-prod]').forEach(b => b.onclick = () => { if (J.enfileirar(p, { chave: b.dataset.prod })) somUi('ok'); else somUi('erro'); });
  el.querySelectorAll('[data-pesq]').forEach(b => b.onclick = () => { if (J.enfileirar(p, { pesquisa: b.dataset.pesq })) somUi('ok'); });
  el.querySelectorAll('[data-era]').forEach(b => b.onclick = () => { if (J.enfileirar(p, { era: T.era + 1 })) somUi('ok'); });
  el.querySelectorAll('[data-acao]').forEach(b => b.onclick = () => {
    const a = b.dataset.acao, minhas = minhasUnidades();
    if (a === 'parar') minhas.forEach(u => { J.largarFazenda(u); u.ordens = []; u.caminho = []; u.alvo = null; u.col = null; u.guarda = { x: u.x, y: u.y }; });
    if (a === 'atacar') { UI.modo = 'atacar'; dica('Atacar andando: clique no destino'); }
    if (a === 'patrulha') { UI.modo = 'patrulha'; dica('Patrulhar: clique no destino'); }
    if (a === 'excluir') excluirSelecao();
    if (a === 'veiculo') { if (J.enfileirar(p, { chave: 'veiculo', design: { ...UI.design } })) somUi('ok'); }
  });
}

// ----- painel de informação (meio) -----
function painelInfo() {
  const sel = UI.selecao, T = J.times[0], el = $('info');
  const p = sel.length === 1 && sel[0].tipo === 'p' ? sel[0] : null;
  const ass = sel.map(s => s.id + ':' + (s.ordens ? (s.ordens[0] || {}).tipo : '')).join(',') + '|' + (p ? p.fila.map(f => f.chave || f.pesquisa || f.era).join(',') + p.pronto + p.esperandoCasa : '') + '|' + Object.keys(T.pesq).join(',') + '|' + JSON.stringify(UI.design) + '|' + T.era;
  if (ass !== UI.assinatura) { UI.assinatura = ass; el.innerHTML = montarInfo(); ligarInfo(); }
  for (const s of sel) { const h = el.querySelector(`[data-hp="${s.id}"]`); if (h) h.textContent = `${Math.ceil(s.hp)}/${s.hpMax}`; }
  if (p && p.fila.length) { const pr = el.querySelector('.fila .it .prog'); if (pr) pr.style.width = (100 * (p.prod ? p.prod.t : 0) / p.fila[0].tempo) + '%'; }
  if (p && !p.pronto) { const g = el.querySelector('[data-obra]'); if (g) g.textContent = Math.floor(p.progresso * 100) + '%'; }
  if (p && p.chave === 'fazenda') { const g = el.querySelector('[data-comida]'); if (g) g.textContent = Math.floor(p.comida); }
  const c = el.querySelector('[data-carga]'); if (c && sel[0]) c.textContent = sel[0].carga > 0 ? `${Math.floor(sel[0].carga)} ${RECURSOS[sel[0].cargaRec].icone}` : 'vazio';
}

function nomeItem(f) {
  const F = FACCOES[J.times[0].faccao];
  if (f.era) return ERAS[f.era - 1].nome;
  if (f.pesquisa) return PESQUISAS[f.pesquisa].nome;
  if (f.chave === 'veiculo') return F.chassis[f.design.chassis];
  return F.unidades[f.chave];
}

function textoTarefa(u) {
  const o = u.ordens[0]; if (!o) return 'Ocioso';
  if (o.tipo === 'coletar') return `Coletando ${RECURSOS[o.rec || 'bio'].nome.toLowerCase()}${o.fazenda ? ' (fazenda)' : ''}`;
  return { construir: 'Construindo', reparar: 'Consertando', mover: 'Andando', atacar: 'Atacando', atacarMover: 'Atacando andando', patrulha: 'Patrulhando' }[o.tipo] || o.tipo;
}

function montarInfo() {
  const sel = UI.selecao, T = J.times[0], F = FACCOES[T.faccao];
  if (!sel.length) return `<div class="titulo">${F.nome}</div><div class="mu">
    Comece fazendo operários no ${F.predios.hq} (tecla H, depois Q), mande coletar biomassa 🍄 e ferro ⛓️,
    construa ${F.predios.casa}s antes de travar a população e levante um ${F.predios.quartel} para treinar tropas. Arraste para selecionar; clique direito dá as ordens.</div>`;
  if (sel.length > 1) {
    const cont = {};
    for (const s of sel) { const n = s.tipo === 'p' ? J.nomePredio(s) : J.nomeUnidade(s); cont[n] = (cont[n] || 0) + 1; }
    return `<div class="titulo">${sel.length} selecionados</div>` + Object.entries(cont).map(([n, c]) => `<span class="grupo">${c}× ${n}</span>`).join('');
  }
  const s = sel[0];
  const dono = s.time === 0 ? '' : ` <span style="color:${FACCOES[J.times[s.time].faccao].cor}">(inimigo)</span>`;
  const arm = (a) => `<span>Armadura <b>${a[0]}/${a[1]}</b></span>`;
  if (s.tipo === 'u') {
    let h = icone(J.times[s.time].faccao, s.chave === 'veiculo' ? 'chassi_' + s.design.chassis : s.chave, 84, 'retrato') + `<div class="titulo">${J.nomeUnidade(s)}${dono}</div><div class="stats"><span>Vida <b data-hp="${s.id}"></b></span>${arm(s.arm)}<span>Velocidade <b>${s.vel.toFixed(1)}</b></span><span>Visão <b>${s.visao}</b></span>`;
    if (s.arma) {
      const bon = Object.entries(s.arma.bonus || {}).map(([c, v]) => `+${v} vs ${c}`).join(', ');
      h += `<span>Ataque <b>${s.arma.dano}</b>${bon ? ` (${bon})` : ''}</span><span>Alcance <b>${s.arma.alcance}</b></span>`;
    }
    h += '</div>';
    if (PAPEIS[s.chave]) h += `<div class="mu" style="margin-top:4px">${PAPEIS[s.chave]}</div>`;
    if (s.chave === 'veiculo') h += `<div class="mu" style="margin-top:4px">Arma ${s.arma.nome} · módulo ${MODULOS[s.design.modulo].nome}</div>`;
    if (s.time === 0) h += `<div style="margin-top:6px">${textoTarefa(s)}${s.chave === 'operario' ? ` · carga: <b data-carga></b>` : ''}</div>`;
    if (s.invisivel) h += `<div class="mu" style="margin-top:4px">Invisível ao inimigo, a não ser bem de perto ou junto a torres.</div>`;
    return h;
  }
  const d = PREDIOS[s.chave];
  let h = icone(J.times[s.time].faccao, s.chave, 84, 'retrato') + `<div class="titulo">${J.nomePredio(s)}${dono}</div><div class="stats"><span>Vida <b data-hp="${s.id}"></b></span>${arm(s.arm)}`;
  if (d.pop) h += `<span>População <b>+${d.pop}</b></span>`;
  if (s.arma) h += `<span>Ataque <b>${s.arma.dano}</b></span><span>Alcance <b>${s.arma.alcance}</b></span>`;
  if (s.chave === 'fazenda' && s.pronto) h += `<span>Biomassa restante <b data-comida></b></span>`;
  h += '</div>';
  if (s.time !== 0) return h;
  if (!s.pronto) return h + `<div style="margin-top:6px">Em construção: <b data-obra></b> · mande operários com clique direito para acelerar.</div>`;
  if (d.deposito) h += `<div class="mu" style="margin-top:4px">Recebe: ${d.deposito.map(r => RECURSOS[r].icone + ' ' + RECURSOS[r].nome).join(', ')}</div>`;
  if (s.chave === 'fazenda') h += `<div class="mu" style="margin-top:4px">${s.fazendeiro ? 'Um operário cultiva esta fazenda.' : 'Sem fazendeiro: clique direito com um operário.'}</div>`;
  if (s.chave === 'fabrica') h += montarDesign();
  if (s.esperandoCasa) h += `<div style="color:var(--bad);margin-top:4px">População cheia: construa ${F.predios.casa}s.</div>`;
  if (s.fila.length) h += `<div class="fila">${s.fila.map((f, i) => `<span class="it" data-cancelar="${i}" title="Clique para cancelar">${nomeItem(f)}${i === 0 ? '<span class="prog"></span>' : ''}</span>`).join('')}</div>`;
  if (d.produz) h += `<div class="mu" style="margin-top:4px">Clique direito no mapa define o ponto de encontro${s.chave === 'hq' ? ' (num recurso, os operários novos já vão coletar)' : ''}.</div>`;
  return h;
}

function montarDesign() {
  const T = J.times[0], F = FACCOES[T.faccao], D = UI.design;
  const pode = (o) => !o.pesq || T.pesq[o.pesq];
  for (const [k, tab] of [['chassis', CHASSIS], ['arma', ARMAS], ['modulo', MODULOS]]) if (!pode(tab[D[k]])) D[k] = Object.keys(tab)[0];
  const op = (k, tab, nome) => `<div class="op">${Object.entries(tab).map(([c, o]) =>
    `<button data-d="${k}" data-v="${c}" class="${D[k] === c ? 'sel' : ''}" ${pode(o) ? '' : 'disabled'} title="${pode(o) ? textoCusto(o.custo) : 'Requer pesquisa: ' + PESQUISAS[o.pesq].nome}">${nome(c, o)}</button>`).join('')}</div>`;
  const s = J.statsUnidade(0, 'veiculo', D), a = ARMAS[D.arma];
  return `<div class="design" style="margin-top:6px">
    <span class="mu">Chassi</span>${op('chassis', CHASSIS, (c) => F.chassis[c])}
    <span class="mu">Arma</span>${op('arma', ARMAS, (c, o) => o.nome)}
    <span class="mu">Módulo</span>${op('modulo', MODULOS, (c, o) => o.nome)}
  </div>
  <div class="stats"><span>Vida <b>${s.hpMax}</b></span><span>Armadura <b>${s.arm.join('/')}</b></span><span>Vel. <b>${s.vel.toFixed(1)}</b></span><span>Ataque <b>${a.dano}</b></span><span>Alcance <b>${s.arma.alcance}</b></span><span>Custo <b>${textoCusto(s.custo)}</b></span></div>`;
}

function ligarInfo() {
  const el = $('info'), s = UI.selecao[0];
  el.querySelectorAll('[data-cancelar]').forEach(b => b.onclick = () => J.cancelar(s, +b.dataset.cancelar));
  el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { UI.design[b.dataset.d] = b.dataset.v; UI.assCmd = ''; });
}

// ---------- tutorial contextual dos primeiros minutos (some sozinho) ----------
const TUTO = [
  { txt: () => `Aperte <b>H</b> e depois <b>Q</b> para fazer um operário no ${FACCOES[J.times[0].faccao].predios.hq}.`, ok: () => J.unidades.filter(u => u.time === 0 && u.chave === 'operario').length > 3 || J.predios.some(p => p.time === 0 && p.chave === 'hq' && p.fila.length) },
  { txt: () => 'Arraste para selecionar os operários e dê <b>clique direito</b> nos fungos 🍄 para coletar biomassa.', ok: () => J.unidades.some(u => u.time === 0 && u.ordens[0] && u.ordens[0].tipo === 'coletar') },
  { txt: () => `Com operários selecionados, aperte <b>Q</b> para construir uma ${FACCOES[J.times[0].faccao].predios.casa} (+5 de população).`, ok: () => J.predios.some(p => p.time === 0 && p.chave === 'casa') },
  { txt: () => 'Mande alguns operários ao ferro ⛓️ (as agulhas marrons). Aperte <b>.</b> para achar quem está parado.', ok: () => J.unidades.some(u => u.time === 0 && u.ordens[0] && u.ordens[0].rec === 'ferro') },
  { txt: () => `Construa um Depósito (<b>W</b>) perto do ferro e uma Estufa (<b>E</b>). Depois um ${FACCOES[J.times[0].faccao].predios.quartel} (<b>T</b>) para treinar soldados.`, ok: () => J.times[0].era >= 2 },
];
function tutorial() {
  const el = $('tuto'), T = J.times[0];
  while (UI.tuto < TUTO.length && TUTO[UI.tuto].ok()) UI.tuto++;
  // dicas de momento, uma vez cada: população cheia e primeira onda inimiga
  if (!UI.vistas) UI.vistas = {};
  const extra = (k, cond, txt) => { if (!UI.vistas[k] && cond) { UI.vistas[k] = 1; UI.dicaExtra = { txt, ate: J.t + 10 }; } };
  extra('pop', J.predios.some(p => p.time === 0 && p.esperandoCasa), `População cheia! Selecione operários e aperte <b>Q</b> para construir ${FACCOES[T.faccao].predios.casa}s.`);
  extra('onda', J.eventos.some(e => e.txt.startsWith('Radar')), 'Ataque chegando! Aperte <b>Espaço</b> para ver onde, selecione suas tropas e dê clique direito nos inimigos.');
  if (UI.dicaExtra && J.t < UI.dicaExtra.ate) { if (el.dataset.i !== 'x' + UI.dicaExtra.ate) { el.dataset.i = 'x' + UI.dicaExtra.ate; el.innerHTML = '⚠️ ' + UI.dicaExtra.txt; } el.style.opacity = '1'; return; }
  const vis = !J.fim && J.t < 600 && UI.tuto < TUTO.length;
  if (!vis) { if (el.style.opacity !== '0') el.style.opacity = '0'; return; }
  if (el.dataset.i !== String(UI.tuto)) { el.dataset.i = UI.tuto; el.innerHTML = '💡 ' + TUTO[UI.tuto].txt(); }
  el.style.opacity = '1';
}
UI.tuto = 0;

// ---------- som (sintetizado, sem arquivos) ----------
let AC = null; const ultimoSom = {};
function ac() { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); return AC; }
function bip(freq, dur, tipo = 'square', vol = 0.05, desliza = 0) {
  if (!UI.somLigado) return;
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain();
    o.type = tipo; o.frequency.value = freq; if (desliza) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * desliza), a.currentTime + dur);
    g.gain.setValueAtTime(vol, a.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  } catch (e) {}
}
function ruido(dur, vol = 0.08, corte = 900) {
  if (!UI.somLigado) return;
  try {
    const a = ac(), n = a.sampleRate * dur, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    f.type = 'lowpass'; f.frequency.value = corte; g.gain.value = vol;
    s.buffer = buf; s.connect(f).connect(g).connect(a.destination); s.start();
  } catch (e) {}
}
function naTela(e) { const c = R.cam; return P(e.x) > c.x - 50 && P(e.x) < c.x + cv.width / c.z + 50 && P(e.y) > c.y - 50 && P(e.y) < c.y + cv.height / c.z + 50; }
function tocarSom(tipo, e, sempre) {
  if (!UI.somLigado || !e) return;
  if (!sempre && (!naTela(e) || (e.time !== 0 && !J.visivelPara(0, e)))) return;
  const agora = performance.now(); if (agora - (ultimoSom[tipo] || 0) < 80) return; ultimoSom[tipo] = agora;
  if (tipo === 'corpo') ruido(0.05, 0.035, 2500);
  else if (tipo === 'perf') ruido(0.07, 0.04, 3500);
  else if (tipo === 'expl') bip(260, 0.25, 'sawtooth', 0.03, 0.4);
  else if (tipo === 'laser') bip(1400, 0.15, 'sine', 0.04, 0.4);
  else if (tipo === 'morte') ruido(0.3, 0.07, 500);
  else if (tipo === 'predio') ruido(1.2, 0.16, 250);
  else if (tipo === 'pronto' && e.time === 0) bip(520, 0.12, 'triangle', 0.05, 1.5);
  else if (tipo === 'era' && e.time === 0) { bip(392, 0.25, 'triangle', 0.06); setTimeout(() => bip(523, 0.25, 'triangle', 0.06), 220); setTimeout(() => bip(659, 0.4, 'triangle', 0.06), 440); }
  else if (tipo === 'pesquisa' && e.time === 0) { bip(523, 0.1, 'sine', 0.05); setTimeout(() => bip(784, 0.1, 'sine', 0.05), 100); setTimeout(() => bip(1047, 0.25, 'sine', 0.05), 200); }
  else if (tipo === 'nova' && e.time === 0) { if (e.chave === 'operario') { bip(660, 0.07, 'triangle', 0.05, 1.2); setTimeout(() => bip(880, 0.09, 'triangle', 0.05, 1.2), 90); } else { bip(196, 0.18, 'sawtooth', 0.04, 1.1); setTimeout(() => bip(294, 0.22, 'sawtooth', 0.04), 150); } }
  else if (tipo === 'alerta') { bip(700, 0.15, 'square', 0.04); setTimeout(() => bip(700, 0.15, 'square', 0.04), 220); }
}
// "voz" curta sintetizada ao selecionar, como a resposta das unidades no AoE: operário agudo, tropa grave; robôs com timbre quadrado
function somSelecao(e) {
  if (!UI.somLigado || !e) return;
  const robo = J.times[e.time].faccao === 'robos', onda = robo ? 'square' : 'triangle', vol = robo ? 0.025 : 0.045;
  const base = e.tipo === 'p' ? 330 : e.chave === 'operario' ? 520 : e.classe === 'veiculo' || e.chave === 'veiculo' ? 150 : 240;
  const notas = e.tipo === 'p' ? [1] : [1, 1.26, 0.94].slice(0, 2 + (Math.random() < 0.5 ? 1 : 0));
  notas.forEach((n, i) => setTimeout(() => bip(base * n * (0.97 + Math.random() * 0.06), 0.06 + Math.random() * 0.03, onda, vol, 1.08), i * 75));
}
function somUi(t) {
  if (t === 'sel') bip(880, 0.05, 'sine', 0.03);
  if (t === 'ok') bip(660, 0.06, 'sine', 0.03, 1.3);
  if (t === 'erro') bip(160, 0.15, 'square', 0.03);
  if (t === 'construir') bip(440, 0.12, 'triangle', 0.05, 1.5);
}

// atalho para testes: ?auto=humanos&dif=normal começa direto
(() => { const q = new URLSearchParams(location.search); if (q.get('auto')) iniciar({ faccao: q.get('auto'), dificuldade: q.get('dif') || 'normal' }); })();
