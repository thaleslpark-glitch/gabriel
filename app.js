'use strict';
const $ = s => document.querySelector(s);
const DONO = 'https://github.com/thaleslpark-glitch/';
const SITE = new URL('.', location.href.split('#')[0]).href;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const limpo = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const REGRAS = '\n\nRegras: explique em português simples o que vai fazer antes de cada passo. Não peça permissão de administrador sem me dizer por quê. Não apague nada que já era meu. Se der erro, leia a mensagem e tente resolver antes de me perguntar. No fim, diga o que foi instalado, em que pasta, e como desfazer.';

/* ---------- pedidos para o Antigravity ---------- */
const COMO_RODA = {
  abrir: 'Abra o index.html no meu navegador. Se a tela ficar vazia, suba um servidor local com "python -m http.server 8000" dentro da pasta e abra http://localhost:8000',
  servidor: 'Confira se tenho Python 3; se não tiver, instale com winget (Python.Python.3.12). Dentro da pasta, rode "python -m http.server 8000", abra http://localhost:8000 no meu navegador e me diga como parar o servidor depois.'
};
function pedidoRepo(p, versao) {
  const pasta = `C:\\Projetos\\${p.repo}${versao ? '-' + versao : ''}`;
  return `Instale no meu Windows o projeto "${p.nome}"${versao ? ', na versão antiga ' + versao : ''}.\n\n1. Confira se o Git está instalado. Se não estiver, instale com winget (Git.Git).\n2. Baixe com git clone o repositório ${DONO}${p.repo} para ${pasta}. Se essa pasta já existir, pare e me pergunte.\n` +
    (versao ? `3. Dentro dela, vá para a versão com git checkout ${versao}.\n4. ` : '3. ') + COMO_RODA[p.roda] + REGRAS;
}
function pedidoPacote(p) {
  const url = p.baixar || SITE + 'baixar/' + p.zip;
  const depois = p.skill
    ? `É uma skill: uma pasta com um arquivo SKILL.md. Leia o conteúdo e me diga em duas frases o que ela ensina. Copie a pasta ${p.skill} para %USERPROFILE%\\.gemini\\config\\skills\\ e confira se o SKILL.md ficou em ${p.skill}\\SKILL.md.`
    : p.pedido;
  return `Instale no meu Windows o projeto "${p.nome}".\n\n1. Baixe ${url}\n2. Extraia para uma pasta só dele dentro de C:\\Projetos (se o zip já trouxer a pasta, não crie outra por cima). Se já existir uma pasta com o mesmo nome, pare e me pergunte.\n3. ${depois}` + REGRAS;
}
const pedidos = new Map();
function botaoPedido(chave, texto, rotulo) {
  pedidos.set(chave, texto);
  return `<button type="button" class="copiar" data-pedido="${esc(chave)}">${rotulo}</button>`;
}
function caixaPedido(chave, texto) {
  return `<div class="pedido"><pre tabindex="0">${esc(texto)}</pre>${botaoPedido(chave, texto, 'Copiar pedido')}</div>`;
}

/* ---------- ficha de cada projeto ---------- */
// Código que mora no repositório deste site. Os outros têm repositório próprio (p.repo).
// Se o site mudar de repositório, troque só aqui.
const DAQUI = 'https://github.com/thaleslpark-glitch/gabriel/';
const github = (p, d) => p.repo ? DONO + p.repo : d.git ? (/^https/.test(d.git) ? d.git : DAQUI + (d.soPacote ? 'blob' : 'tree') + '/main/' + d.git) : '';
const tecla = k => k.split(' ').map(x => /^(ou|a|e)$/.test(x) ? x : `<kbd>${esc(x.replace(/_/g, ' '))}</kbd>`).join(' ');
const lista = (l, tag = 'ol') => `<${tag}>${l.map(x => `<li>${esc(x)}</li>`).join('')}</${tag}>`;
const dataBr = d => d.split('-').reverse().join('/');
const detalhe = p => (window.DETALHES || {})[p.id] || {};
const fora = u => /^https/.test(u) ? ' target="_blank" rel="noopener"' : '';

function versoes(p) {
  const v = (window.VERSOES || {})[p.repo];
  if (!v) return '';
  return `<details class="versoes"><summary>Versões antigas (${v.length})</summary>
    <p>A primeira é a mais nova desta lista. Para instalar outra, copie o pedido dela e cole no Antigravity.</p>
    <ol>${v.map(([sha, data, msg]) => `<li><span class="msg">${esc(msg)}</span>
      <span class="quando"><time datetime="${data}">${dataBr(data)}</time> <code>${sha}</code></span>
      <span class="acoes-v">${botaoPedido(p.id + '@' + sha, pedidoRepo(p, sha), 'Copiar pedido')}
      <a href="${DONO}${p.repo}/commit/${sha}" target="_blank" rel="noopener">O que mudou</a>
      <a href="${DONO}${p.repo}/archive/${sha}.zip">Baixar zip</a></span></li>`).join('')}</ol></details>`;
}
function botoes(p) {
  const down = p.zip && 'baixar/' + p.zip;
  return [
    p.abrir && `<a class="forte" href="${p.abrir}"${fora(p.abrir)}>${p.rotuloAbrir || (p.cat === 'jogos' ? 'Jogar' : 'Abrir')}</a>`,
    p.instalar && `<a class="forte" href="${p.instalar}" target="_blank" rel="noopener">Instalar</a>`,
    down && `<a class="${p.abrir ? '' : 'forte'}" href="${down}" download>${p.rotulo || 'Baixar'}</a>`,
    p.extensao && `<a href="${p.extensao.baixar}">Baixar extensão</a>`
  ].filter(Boolean).join('');
}
function instalacao(p) {
  const manual = p.skill ? ['Baixe o zip e extraia.', `No Antigravity: copie a pasta ${p.skill} para %USERPROFILE%\\.gemini\\config\\skills.`, 'No Claude Code: copie para %USERPROFILE%\\.claude\\skills.'] : p.manual;
  if (!manual && !p.partes) return '';
  const pedidoTxt = p.extensao ? pedidoPacote(p.extensao) : p.pedido || p.skill ? pedidoPacote(p) : '';
  return `<h3>${p.zip || p.instalar ? 'Instalar' : 'Abrir'}</h3>
    ${p.precisa ? `<p><b>Precisa de:</b> ${esc(p.precisa)}</p>` : ''}
    ${p.atencao ? `<p class="atencao"><b>Atenção:</b> ${esc(p.atencao)}</p>` : ''}
    ${p.partes ? `<div class="partes">${p.partes.map(([t, l]) => `<div><h4>${esc(t)}</h4>${lista(l)}</div>`).join('')}</div>` : lista(manual)}
    ${pedidoTxt ? `<details><summary>${p.extensao ? 'Instalar a extensão' : 'Instalar'} pelo Antigravity</summary>${caixaPedido(p.id, pedidoTxt)}</details>` : ''}
    ${p.repo ? `<details><summary>Baixar o código pelo Antigravity</summary>${caixaPedido(p.id + '-codigo', pedidoRepo(p))}</details>` : ''}`;
}
function ficha(p) {
  const d = detalhe(p), g = github(p, d);
  return `<div class="ficha-topo"><h2 id="ficha-nome">${esc(p.nome)}</h2><button type="button" data-fechar aria-label="Fechar">✕</button></div>
  <div class="ficha-capa">${window.CAPA(p).replace(' loading="lazy"', '')}</div>
  <div class="ficha-corpo"><p class="resumo">${esc(p.resumo)}</p><div class="acoes">${botoes(p)}</div>
    ${d.passos ? `<h3>${p.cat === 'jogos' ? 'Como jogar' : 'Como usar'}</h3>${lista(d.passos)}` : ''}
    ${(d.teclas || []).map(([titulo, linhas]) => `<details class="atalhos"${d.teclas.length < 2 ? ' open' : ''}><summary>${d.teclas.length > 1 || titulo !== 'Atalhos' ? 'Teclas: ' + esc(titulo.toLowerCase()) : 'Teclas'}</summary><dl class="teclas">${linhas.map(([k, f]) => `<div><dt>${tecla(k)}</dt><dd>${esc(f)}</dd></div>`).join('')}</dl></details>`).join('')}
    ${instalacao(p)}
    ${d.dicas ? `<h3>Bom saber</h3>${lista(d.dicas, 'ul')}` : ''}
    ${d.funciona || d.feito || g ? '<h3>Por dentro</h3>' : ''}${d.funciona ? `<p>${esc(d.funciona[0])}</p>` : ''}<p>${d.feito ? esc(d.feito[0]) : ''} ${g ? `<a href="${g}" target="_blank" rel="noopener">Ver no GitHub</a>` : esc(d.semGit || '')}</p>
    ${versoes(p)}</div>`;
}
function abrirFicha(id) {
  const p = window.PROJETOS.find(x => x.id === id), f = $('#ficha');
  if (!p) return;
  f.dataset.clima = climaDe(id);
  f.innerHTML = ficha(p);
  if (!f.open) f.showModal();
  f.scrollTop = 0;
}

/* ---------- projetos ---------- */
const climaDe = id => (window.HUMORES.find(h => h.ids.includes(id)) || window.HUMORES[2]).id;
function projeto(p) {
  return `<article id="p-${p.id}">
    <div class="moldura">${window.CAPA(p)}</div>
    <div class="corpo"><h3>${esc(p.nome)}</h3>${barraPoder(p)}
    <p>${esc(p.resumo)}</p><div class="acoes">${botoes(p)}<button type="button" data-ficha="${p.id}" aria-label="${p.cat === 'jogos' ? 'Como jogar' : 'Como usar'}: ${esc(p.nome)}">${p.cat === 'jogos' ? 'Como jogar' : 'Como usar'}</button></div></div></article>`;
}

/* ---------- novidades por frente ---------- */
const NOVAS = 1; // quantas aparecem antes de "ver mais"
// O que vem antes dos dois pontos vira o título da nota.
function destacar(t) {
  const i = t.indexOf(': ');
  return i > 0 && i < 60 ? `<b>${esc(t.slice(0, i))}<i>:</i></b> <span class="resto">${esc(t.slice(i + 2))}</span>` : `<span class="resto">${esc(t)}</span>`;
}
function novidades() {
  const F = (window.NOVIDADES || []).filter(f => f.itens.length).map(f => ({ ...f, itens: [...f.itens].sort((a, b) => b[0].localeCompare(a[0])) }));
  if (!F.length) return;
  F.sort((a, b) => b.itens[0][0].localeCompare(a.itens[0][0]));
  const item = ([data, id, texto, sem]) => `<li><time datetime="${data}">${dataBr(data).slice(0, 5)}</time><span>${window.PROJETOS.some(p => p.id === id) ? `<button type="button" data-ficha="${esc(id)}">${destacar(texto)}</button>` : destacar(texto)}${sem ? ' <small>Ainda sem download aqui</small>' : ''}</span></li>`;
  $('#novidades').innerHTML = `<h2 id="nov-t">Novidades</h2><p class="sobre">O que saiu de novo em cada frente. Última: ${dataBr(F[0].itens[0][0])}.</p>
    <div class="frentes">${F.map(f => `<div class="frente"><h3>${esc(f.nome)}</h3><ul>${f.itens.slice(0, NOVAS).map(item).join('')}</ul>${f.itens.length > NOVAS ? `<details><summary>Ver mais ${f.itens.length - NOVAS}</summary><ul>${f.itens.slice(NOVAS).map(item).join('')}</ul></details>` : ''}</div>`).join('')}</div>`;
}

let cat = 'tudo', humor = null;
// As 7 esferas de vidro são o filtro de categorias (desenho original: vidro com o símbolo da categoria dentro).
const ICON_CAT = {
  apostas: '<rect x="8" y="8" width="32" height="32" rx="6"/><circle cx="17" cy="17" r="2.5"/><circle cx="31" cy="31" r="2.5"/><circle cx="24" cy="24" r="2.5"/>',
  jogos: '<path d="M10 18h28a6 6 0 0 1 6 7l-2 9a5 5 0 0 1-9 2l-3-4H18l-3 4a5 5 0 0 1-9-2l-2-9a6 6 0 0 1 6-7z"/><path d="M15 22v8M11 26h8M31 24h.1M35 28h.1"/>',
  pc: '<rect x="6" y="8" width="36" height="24" rx="3"/><path d="M18 40h12M24 32v8"/>',
  web: '<circle cx="24" cy="24" r="18"/><path d="M6 24h36M24 6q-16 18 0 36M24 6q16 18 0 36"/>',
  kits: '<path d="M10 10h10a4 4 0 0 1 8 0h10v10a4 4 0 0 1 0 8v10H28a4 4 0 0 0-8 0H10V28a4 4 0 0 0 0-8z"/>',
  celular: '<rect x="14" y="4" width="20" height="40" rx="4"/><path d="M22 38h4"/>',
  skills: '<path d="M12 6h20l6 6v30H12z"/><path d="M17 18h14M17 25h14M17 32h9"/>',
  tudo: '<path d="M24 4l5 13 14 1-11 9 4 14-12-8-12 8 4-14-11-9 14-1z"/>'
};
function pintas() {
  const total = id => window.PROJETOS.filter(p => (id === 'tudo' || p.cat === id) && (!humor || climaDe(p.id) === humor)).length;
  $('#pintas').innerHTML = [{ id: 'tudo', nome: 'Todas' }, ...window.CATEGORIAS]
    .map(c => `<button type="button" data-cat="${c.id}" aria-pressed="${c.id === cat}"${total(c.id) ? '' : ' disabled'}><span class="vidro" aria-hidden="true"><svg viewBox="0 0 48 48">${ICON_CAT[c.id] || ICON_CAT.tudo}</svg></span><b>${c.curto || c.nome}</b><small>${total(c.id)}<span class="so-leitor"> ${total(c.id) === 1 ? 'projeto' : 'projetos'}</span></small></button>`).join('');
}
// Placar de "poder" do site, calculado dos próprios dados.
function placar() {
  const P = window.PROJETOS, V = window.VERSOES || {};
  const nv = Object.values(V).reduce((a, v) => a + v.length, 0);
  const datas = (window.NOVIDADES || []).flatMap(f => f.itens.map(i => i[0])).sort();
  const itens = [['Projetos', P.length], ['Jogos', P.filter(p => p.cat === 'jogos').length], ['Versões salvas', nv], ['Última novidade', datas.length ? dataBr(datas.at(-1)).slice(0, 5) : '—']];
  $('#placar').innerHTML = itens.map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('');
}
// Nível de poder de cada projeto: pelo estado.
const PODER = { 'Pronto': 5, 'Em teste': 4, 'Em obra': 3, 'Protótipo': 2, 'Parado': 1 };
const barraPoder = p => { const n = PODER[p.estado] || 3; return `<span class="poder" title="${esc(p.estado)}"><span class="ki-barra" style="--n:${n}"></span><span class="estado e${n}">${esc(p.estado)}</span></span>`; };

/* ---------- medidor de ki (odds) ---------- */
function montarKi() {
  $('#ki').innerHTML = `<h2 id="ki-t">Medidor de ki</h2>
  <p class="sobre">Cole as odds de um jogo (casa, empate, fora). O medidor mostra a chance que cada odd representa e quanto a casa leva no meio. Só para estudo, maiores de 18.</p>
  <div class="ki-painel">
    <div class="ki-campos">${['Casa', 'Empate', 'Fora'].map((t, i) => `<label>${t}<input type="text" inputmode="decimal" data-odd="${i}" value="${['2,10', '3,30', '3,60'][i]}" autocomplete="off"></label>`).join('')}</div>
    <div id="ki-saida" aria-live="polite"></div>
  </div>`;
  ki();
}
function ki() {
  const odds = [...document.querySelectorAll('[data-odd]')].map(i => parseFloat(i.value.replace(',', '.')));
  const ok = odds.filter(o => o > 1);
  const nomes = ['Casa', 'Empate', 'Fora'];
  if (!ok.length) { $('#ki-saida').innerHTML = '<p>Digite odds maiores que 1, como 2,10.</p>'; return; }
  const soma = ok.reduce((a, o) => a + 1 / o, 0), margem = (soma - 1) * 100;
  const pct = x => x.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  $('#ki-saida').innerHTML = odds.map((o, i) => o > 1 ? `<div class="ki-linha"><span>${nomes[i]}</span><span class="ki-medidor"><span style="width:${Math.min(100, 100 / o)}%"></span></span><b>${pct(100 / o)}%</b><small>justo: ${pct(100 / o / soma)}%</small></div>` : '').join('') +
    (ok.length === 3 ? `<p class="ki-margem${margem > 6 ? ' alta' : ''}">A casa leva <b>${pct(margem)}%</b> de margem nesse jogo. ${margem > 6 ? 'Margem alta: o ki está do lado dela.' : margem > 0 ? 'Margem normal, mas é sempre dela.' : 'Margem negativa: confira se digitou certo.'}</p>` : '<p>Preencha as três odds para ver a margem da casa.</p>');
}

function filtrar() {
  const termos = limpo($('#busca').value).split(/\s+/).filter(Boolean);
  let n = 0;
  for (const h of window.HUMORES) {
    let nesta = 0; const vistos = [];
    for (const p of window.PROJETOS.filter(p => h.ids.includes(p.id))) {
      const c = window.CATEGORIAS.find(c => c.id === p.cat) || {};
      const texto = limpo([p.nome, p.resumo, c.nome, h.nome, p.estado, p.busca || ''].join(' '));
      const ok = (cat === 'tudo' || cat === p.cat) && (!humor || humor === h.id) && termos.every(t => texto.includes(t));
      const el = $('#p-' + p.id);
      el.hidden = !ok; el.className = '';
      if (ok) { nesta++; vistos.push(el); }
    }
    // O primeiro cartão cresce o bastante para a grade de 3 (ou 2) colunas fechar sem buraco.
    if (nesta > 2) vistos[0].className = 'destaque ' + ['alto', 'faixa', 'largo'][nesta % 3] + (nesta % 2 ? ' impar' : '');
    $('#h-' + h.id).hidden = !nesta;
    n += nesta;
  }
  document.querySelectorAll('[data-humor]').forEach(a => a.setAttribute('aria-current', a.dataset.humor === humor));
  if (humor) document.body.dataset.clima = humor; else delete document.body.dataset.clima;
  $('meta[name=theme-color]').content = getComputedStyle(document.body).getPropertyValue('--topo').trim();
  $('#ki').hidden = !!humor && humor !== 'apostar';
  $('#novidades').hidden = cat !== 'tudo' || termos.length > 0 || !!humor;
  const filtrado = cat !== 'tudo' || humor || termos.length;
  $('#conta').innerHTML = (n ? `${n} ${n === 1 ? 'projeto' : 'projetos'}` : 'Nada encontrado.') + (filtrado ? ' <button type="button" id="limpar">Ver tudo</button>' : '');
}
// Corte de anime: uma faixa na cor do humor atravessa a tela e a página troca por trás dela.
const parado = matchMedia('(prefers-reduced-motion: reduce)');
let pronto = false;
function corte(clima, fn) {
  if (!pronto || parado.matches) return fn();
  const d = document.createElement('div');
  d.className = 'corte'; if (clima) d.dataset.clima = clima;
  d.addEventListener('animationend', () => d.remove());
  document.body.append(d);
  setTimeout(fn, 230);
}
function painel() {
  document.querySelectorAll('.golpe').forEach(a => a.insertAdjacentHTML('afterbegin', window.ARTE.cena(a.dataset.humor)));
  document.querySelectorAll('[data-figuras]').forEach(d => { d.innerHTML = d.dataset.figuras.split(' ').map(f => `<div>${window.ARTE.cena(f)}</div>`).join(''); });
}
function montar() {
  const sem = window.PROJETOS.filter(p => !window.HUMORES.some(h => h.ids.includes(p.id)));
  if (sem.length) window.HUMORES[2].ids.push(...sem.map(p => p.id));
  $('#lista').innerHTML = window.HUMORES.map(h => `<section id="h-${h.id}" data-clima="${h.id}"><h2>${h.nome}</h2><p class="sobre">${h.texto}</p>
    <div class="grade">${window.PROJETOS.filter(p => h.ids.includes(p.id)).map(projeto).join('')}</div></section>`).join('');
  pintas(); filtrar();
}

/* ---------- aprender ---------- */
const CHAVE = 'guia_gabriel_feito';
let feito = {};
try { feito = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { }
function montarAprender() {
  const A = window.APRENDER;
  $('#aprender').innerHTML = `<div class="andamento"><label for="prog">Seu andamento</label><progress id="prog" max="1" value="0"></progress><span id="progtxt"></span></div>
  <nav class="indice" aria-label="Partes do guia"><ol>${A.map(a => `<li><a href="#g-${a.id}">${a.titulo}</a></li>`).join('')}</ol></nav>
  <div class="guiao">${A.map((a, i) => `<section id="g-${a.id}"><h2>${i + 1}. ${a.titulo}</h2>${a.intro ? `<p>${a.intro}</p>` : ''}
    ${a.palavras ? `<dl>${a.palavras.map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join('')}</dl>` : ''}
    ${(a.passos || []).map((s, j) => {
    const k = a.id + '-' + j;
    return `<div class="passo"><label><input type="checkbox" data-k="${k}"${feito[k] ? ' checked' : ''}><span>${s.t}</span></label>${s.p ? caixaPedido('g-' + k, s.p.replaceAll('{SITE}', SITE)) : ''}${s.d ? `<p>${s.d}</p>` : ''}</div>`;
  }).join('')}${a.nota ? `<p class="atencao">${a.nota}</p>` : ''}</section>`).join('')}</div>`;
  progresso();
}
function progresso() {
  const t = document.querySelectorAll('#aprender [data-k]').length, f = document.querySelectorAll('#aprender [data-k]:checked').length;
  $('#prog').max = t; $('#prog').value = f; $('#progtxt').textContent = `${f} de ${t} passos`;
}

/* ---------- notas de atualização ---------- */
// Junta os commits (versoes.js) e as novidades (novidades.js) por programa.
function todasNotas() {
  const P = window.PROJETOS, V = window.VERSOES || {}, M = new Map();
  const add = (id, nome, data, txt, sha, repo) => { if (!M.has(id)) M.set(id, { id, nome, itens: [] }); const g = M.get(id); if (!g.itens.some(x => x.txt === txt)) g.itens.push({ data, txt, sha, repo }); };
  for (const p of P) for (const [sha, data, msg] of V[p.repo] || []) add(p.id, p.nome, data, msg, sha, p.repo);
  for (const f of window.NOVIDADES || []) for (const [data, pid, txt] of f.itens) { const p = P.find(x => x.id === pid) || P.find(x => limpo(txt).startsWith(limpo(x.nome))); const cab = txt.split(':')[0].replace(/\s+[\d.]+$/, ''); const nome = p ? p.nome : (cab.length < 28 && !/\s(no|na|para|de)\s/.test(cab) ? cab : f.nome); const q = p || P.find(x => limpo(x.nome) === limpo(nome)); add(q ? q.id : 'f-' + limpo(nome).replace(/\s+/g, '-'), nome, data, txt); }
  for (const g of M.values()) g.itens.sort((a, b) => b.data.localeCompare(a.data));
  return [...M.values()].sort((a, b) => (b.itens[0]?.data || '').localeCompare(a.itens[0]?.data || ''));
}
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
function montarNotas() {
  const G = todasNotas();
  const total = G.reduce((s, g) => s + g.itens.length, 0);
  $('#notas').innerHTML = `<div class="notas-lado"><div class="notas-topo"><label for="notaSel">Programa</label><select id="notaSel"><option value="tudo">Todos, do mais novo</option>${G.map(g => `<option value="${g.id}">${esc(g.nome)} (${g.itens.length})</option>`).join('')}</select></div>
    <div class="notas-chips" role="group" aria-label="Programas">${[{ id: 'tudo', nome: 'Todos', n: total }, ...G.map(g => ({ id: g.id, nome: g.nome, n: g.itens.length }))].map(g => `<button type="button" data-nota="${g.id}">${esc(g.nome)}<small>${g.n}</small></button>`).join('')}</div></div>
    <div id="notaLista" class="notas-lista" aria-live="polite"></div>`;
  notas();
}
function notas() {
  const G = todasNotas(), v = $('#notaSel').value, L = v === 'tudo' ? G.flatMap(g => g.itens.map(i => ({ ...i, nome: g.nome }))).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 80) : (G.find(g => g.id === v)?.itens || []).map(i => ({ ...i, nome: '' }));
  document.querySelectorAll('[data-nota]').forEach(b => b.setAttribute('aria-pressed', b.dataset.nota === v));
  const dias = new Map();
  for (const i of L) { if (!dias.has(i.data)) dias.set(i.data, new Map()); const d = dias.get(i.data); if (!d.has(i.nome)) d.set(i.nome, []); d.get(i.nome).push(i); }
  $('#notaLista').innerHTML = [...dias].map(([data, progs]) => `<section class="dia"><h2><time datetime="${data}"><b>${data.slice(8)}</b> ${MESES[data.slice(5, 7) - 1]} <span>${data.slice(0, 4)}</span></time></h2><div>${[...progs].map(([nome, itens]) => `<div class="prog">${nome ? `<h3>${esc(nome)}</h3>` : ''}<ul>${itens.map(i => `<li>${destacar(i.txt)}${i.sha ? ` <a href="${DONO}${i.repo}/commit/${i.sha}" target="_blank" rel="noopener">ver mudança</a>` : ''}</li>`).join('')}</ul></div>`).join('')}</div></section>`).join('') || '<p>Sem notas ainda.</p>';
}
document.addEventListener('change', e => { if (e.target.id === 'notaSel') notas(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-nota]'); if (b) { $('#notaSel').value = b.dataset.nota; notas(); if ($('#notaLista').getBoundingClientRect().top < 0) $('#notas').scrollIntoView(); } });

/* ---------- dicas de Antigravity ---------- */
function montarAntigravity() {
  const A = window.ANTIGRAVITY || [];
  $('#antigravity').innerHTML = `<nav class="trilha" aria-label="Partes das dicas"><ol>${A.map(a => `<li><a href="#ag-${a.id}"><small>${a.golpe}</small>${a.titulo}</a></li>`).join('')}</ol></nav>
  ${A.map((a, i) => `<section id="ag-${a.id}" class="ag-secao"><h2>${a.titulo}</h2>${a.intro ? `<p class="sobre">${a.intro}</p>` : ''}
    <div class="ag-cartas">${a.cartas.map((c, j) => `<article class="ag-carta"><h3>${c.t}</h3>${c.d ? `<p>${c.d}</p>` : ''}
      ${c.cod ? `<div class="arquivo"><p class="arq-nome">${esc(c.arq)}</p><pre tabindex="0">${esc(c.cod)}</pre>${botaoPedido('ag-' + a.id + '-' + j + '-cod', c.cod, 'Copiar arquivo')}</div>` : ''}
      ${c.p ? caixaPedido('ag-' + a.id + '-' + j, c.p) : ''}</article>`).join('')}</div>
    ${a.nota ? `<p class="atencao">${a.nota}</p>` : ''}</section>`).join('')}
  <p class="ag-fim">Quer começar do zero absoluto? Veja o <a href="#aprender">Aprender do zero</a>, com o passo a passo para instalar o Antigravity e publicar seu primeiro site.</p>`;
}

/* ---------- navegação e cliques ---------- */
const ABAS = ['projetos', 'antigravity', 'aprender', 'notas'];
function aba() {
  const h = location.hash.slice(1);
  const qual = h === 'notas' || h.startsWith('notas-') ? 'notas' : h === 'aprender' || h.startsWith('g-') ? 'aprender' : h === 'dicas' || h === 'antigravity' || h.startsWith('ag-') ? 'antigravity' : 'projetos';
  for (const x of ABAS) $('#' + x).hidden = $('#topo-' + x).hidden = x !== qual;
  document.querySelectorAll('[data-aba]').forEach(a => a.dataset.aba === qual ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.title = { projetos: 'Arena do Gabriel', antigravity: 'Dicas de Antigravity', aprender: 'Aprender do zero', notas: 'Notas de atualização' }[qual] + (qual === 'projetos' ? ' | Projetos do Thales' : ' | Arena do Gabriel');
  const c = window.CATEGORIAS.find(c => c.id === h), hu = h.startsWith('quero-') ? h.slice(6) : null;
  if (c) { cat = c.id; humor = null; $('#busca').value = ''; pintas(); filtrar(); }
  if (hu && window.HUMORES.some(x => x.id === hu)) {
    corte(hu, () => { humor = hu; cat = 'tudo'; $('#busca').value = ''; pintas(); filtrar(); $('#humor-t').scrollIntoView({ behavior: 'instant' }); });
    return;
  }
  if (h.startsWith('p-')) abrirFicha(h.slice(2));
  if (h.startsWith('notas-')) { $('#notaSel').value = h.slice(6); notas(); }
  const alvo = c ? document.getElementById('pintas') : /^(g-|p-|ag-|ki$)/.test(h) ? document.getElementById(h) : null;
  if (alvo) requestAnimationFrame(() => alvo.scrollIntoView({ behavior: 'smooth' }));
  else requestAnimationFrame(() => scrollTo({ top: 0, behavior: 'instant' }));
}
let relogio;
function avisar(t) { const a = $('#aviso'); a.textContent = t; if (a.showPopover) { if (a.matches(':popover-open')) a.hidePopover(); a.showPopover(); } clearTimeout(relogio); relogio = setTimeout(() => a.hidePopover && a.hidePopover(), 2600); }
async function copiar(b) {
  const t = pedidos.get(b.dataset.pedido);
  try { await navigator.clipboard.writeText(t); }
  catch (e) {
    const a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = 0; (b.closest('dialog') || document.body).append(a); a.select();
    const ok = document.execCommand('copy'); a.remove(); b.focus();
    if (!ok) { avisar('Não consegui copiar. Selecione o texto e use Ctrl+C.'); return; }
  }
  avisar('Pedido copiado. Cole no Antigravity com Ctrl+V.');
}
document.addEventListener('click', e => {
  const hb = e.target.closest('[data-humor]');
  if (hb && hb.dataset.humor === humor) { e.preventDefault(); history.replaceState(null, '', '#inicio'); corte(null, () => { humor = null; pintas(); filtrar(); }); return; }
  const c = e.target.closest('[data-cat]'), b = e.target.closest('[data-pedido]');
  if (c) { cat = c.dataset.cat; document.querySelectorAll('[data-cat]').forEach(x => x.setAttribute('aria-pressed', x === c)); filtrar(); }
  else if (b) copiar(b);
  else if (e.target.closest('[data-ficha]')) abrirFicha(e.target.closest('[data-ficha]').dataset.ficha);
  else if (e.target.closest('[data-fechar]') || e.target.id === 'ficha') $('#ficha').close();
  else if (e.target.id === 'limpar') { cat = 'tudo'; humor = null; $('#busca').value = ''; pintas(); filtrar(); $('#busca').focus(); }
});
document.addEventListener('input', e => { if (e.target.dataset.odd) ki(); });
document.addEventListener('change', e => {
  if (!e.target.dataset.k) return;
  feito[e.target.dataset.k] = e.target.checked;
  try { localStorage.setItem(CHAVE, JSON.stringify(feito)); } catch (x) { }
  progresso();
});
$('#busca').addEventListener('input', filtrar);
addEventListener('hashchange', aba);
painel(); novidades(); montar(); placar(); montarKi(); montarAprender(); montarAntigravity(); montarNotas(); aba(); pronto = true;
