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
  <div class="ficha-corpo"><p class="resumo">${esc(p.resumo)}</p><div class="acoes">${botoes(p)}</div>
    ${d.passos ? `<h3>${p.cat === 'jogos' ? 'Como jogar' : 'Como usar'}</h3>${lista(d.passos)}` : ''}
    ${(d.teclas || []).map(([titulo, linhas]) => `<details class="atalhos"${d.teclas.length < 2 ? ' open' : ''}><summary>${d.teclas.length > 1 || titulo !== 'Atalhos' ? 'Teclas: ' + esc(titulo.toLowerCase()) : 'Teclas'}</summary><dl class="teclas">${linhas.map(([k, f]) => `<div><dt>${tecla(k)}</dt><dd>${esc(f)}</dd></div>`).join('')}</dl></details>`).join('')}
    ${instalacao(p)}
    ${d.dicas ? `<h3>Bom saber</h3>${lista(d.dicas, 'ul')}` : ''}
    <h3>Por dentro</h3><p>${esc(d.funciona[0])}</p><p>${esc(d.feito[0])} ${g ? `<a href="${g}" target="_blank" rel="noopener">Ver no GitHub</a>` : esc(d.semGit || '')}</p>
    ${versoes(p)}</div>`;
}
function abrirFicha(id) {
  const p = window.PROJETOS.find(x => x.id === id), f = $('#ficha');
  if (!p) return;
  f.innerHTML = ficha(p);
  if (!f.open) f.showModal();
  f.scrollTop = 0;
}

/* ---------- projetos ---------- */
// Desenho da capa de quem não tem foto de tela.
const ICONES = {
  'contato-hostil': '<path d="M8 28q16-9 32 0-4 8-16 8T8 28z"/><path d="M15 25q1-11 9-11t9 11"/><path d="M16 31h.1M24 33h.1M32 31h.1"/>',
  'pc-saude': '<path d="M24 40S7 30 7 18q0-8 8-8 6 0 9 6 3-6 9-6 8 0 8 8 0 12-17 22z"/><path d="M9 24h8l4-8 5 14 4-6h9"/>',
  'barra-thales': '<rect x="6" y="10" width="36" height="28" rx="3"/><path d="M6 18h36M11 14h3M18 14h3M25 14h3M24 34V24M20 28l4-4 4 4"/>',
  'limpeza': '<path d="M34 6L24 22M16 22h16l4 18H10z"/><path d="M18 40l2-9M25 40v-9M31 40l-2-9"/>',
  'comparar-playlist': '<path d="M18 34V12l20-4v22"/><circle cx="13" cy="34" r="5"/><circle cx="33" cy="30" r="5"/>',
  'foco-arranjo': '<path d="M6 14V6h8M34 6h8v8M42 34v8h-8M14 42H6v-8"/><path d="M13 18h14M19 24h16M13 30h10"/>',
  'tudo-em-um': '<path d="M24 5l17 9v20l-17 9-17-9V14z"/><path d="M7 14l17 9 17-9M24 23v20"/>',
  'montar-playlists': '<path d="M6 12h24M6 22h24M6 32h14"/><path d="M30 38V24l11-3v13"/><circle cx="26" cy="38" r="4"/><circle cx="37" cy="34" r="4"/>',
  'turbo-chrome': '<path d="M27 4L10 27h12l-3 17 19-24H25z"/>',
  'calccorrida': '<path d="M6 34v-9l5-3 5-10h16l5 10 5 3v9z"/><circle cx="14" cy="35" r="4"/><circle cx="34" cy="35" r="4"/><path d="M13 22h22"/>',
  'crazy-agent': '<rect x="10" y="14" width="28" height="22" rx="5"/><path d="M24 14V8M20 6h8M17 24h.1M31 24h.1M19 31h10M6 22v8M42 22v8"/>',
  'skill-conferir': '<rect x="9" y="6" width="30" height="36" rx="3"/><path d="M15 16l3 3 5-6M27 16h7M15 29l3 3 5-6M27 30h7"/>',
  'skill-dsp': '<path d="M4 24q5-20 10 0t10 0 10 0 10 0"/><path d="M8 40h32M14 37v6M30 37v6"/>',
  'skill-espectro': '<path d="M7 40V28M14 40V16M21 40V8M28 40V20M35 40V12M42 40V30"/>'
};
function projeto(p) {
  return `<article id="p-${p.id}">
    ${p.capa ? `<img src="capas/${p.id}.webp" width="640" height="360" alt="" loading="lazy">` : `<div class="semcapa" aria-hidden="true"><svg viewBox="0 0 48 48">${ICONES[p.id] || ''}</svg></div>`}
    <div class="corpo"><h3>${esc(p.nome)}</h3>${p.estado === 'Pronto' ? '' : `<span class="estado">${p.estado}</span>`}
    <p>${esc(p.resumo)}</p><div class="acoes">${botoes(p)}<button type="button" data-ficha="${p.id}" aria-label="${p.cat === 'jogos' ? 'Como jogar' : 'Como usar'}: ${esc(p.nome)}">${p.cat === 'jogos' ? 'Como jogar' : 'Como usar'}</button></div></div></article>`;
}

/* ---------- novidades por frente ---------- */
const NOVAS = 3; // quantas aparecem antes de "ver mais"
function novidades() {
  const F = (window.NOVIDADES || []).filter(f => f.itens.length).map(f => ({ ...f, itens: [...f.itens].sort((a, b) => b[0].localeCompare(a[0])) }));
  if (!F.length) return;
  F.sort((a, b) => b.itens[0][0].localeCompare(a.itens[0][0]));
  const item = ([data, id, texto, sem]) => `<li><time datetime="${data}">${dataBr(data).slice(0, 5)}</time><span>${window.PROJETOS.some(p => p.id === id) ? `<button type="button" data-ficha="${esc(id)}">${esc(texto)}</button>` : esc(texto)}${sem ? ' <small>Ainda sem download aqui</small>' : ''}</span></li>`;
  $('#novidades').innerHTML = `<h2 id="nov-t"><span>Novidades</span></h2><p class="sobre">O que saiu de novo em cada frente. Última: ${dataBr(F[0].itens[0][0])}.</p>
    <div class="frentes">${F.map(f => `<div class="frente"><h3>${esc(f.nome)}</h3><ul>${f.itens.slice(0, NOVAS).map(item).join('')}</ul>${f.itens.length > NOVAS ? `<details><summary>Ver mais ${f.itens.length - NOVAS}</summary><ul>${f.itens.slice(NOVAS).map(item).join('')}</ul></details>` : ''}</div>`).join('')}</div>`;
}

let cat = 'tudo';
const ESTRELAS = [0, [[50, 50]], [[36, 42], [64, 58]], [[50, 33], [34, 61], [66, 61]], [[36, 36], [64, 36], [36, 64], [64, 64]], [[50, 27], [27, 44], [73, 44], [36, 70], [64, 70]], [[50, 25], [28, 38], [72, 38], [28, 63], [72, 63], [50, 76]], [[50, 50], [50, 24], [27, 37], [73, 37], [27, 64], [73, 64], [50, 77]]];
const estrela = ([x, y], n) => `<path transform="translate(${x} ${y}) scale(${n < 3 ? 1.25 : 1})" d="M0-10 2.700-3.400 9.500-3.100 4.200 1.400 5.900 8.100 0 4.300-5.900 8.100-4.200 1.400-9.500-3.100-2.700-3.400z"/>`;
function pintas() {
  const total = id => window.PROJETOS.filter(p => id === 'tudo' || p.cat === id).length;
  $('#pintas').innerHTML = [...window.CATEGORIAS, { id: 'tudo', nome: 'Todas' }]
    .map((c, i) => `<button type="button" data-cat="${c.id}" aria-pressed="${c.id === cat}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="bola" cx="50" cy="50" r="46"/><path class="sombra" d="M92 32A46 46 0 0 1 12 73 52 52 0 0 0 92 32z"/><g class="estrelas">${ESTRELAS[i + 1].map(e => estrela(e, i + 1)).join('')}</g><path class="brilho" d="M17 36Q24 17 44 13q-4 12-14 17-8 4-13 6z"/></svg><b>${c.curto || c.nome}</b><span>${total(c.id)}</span></button>`).join('');
}
function filtrar() {
  const termos = limpo($('#busca').value).split(/\s+/).filter(Boolean);
  let n = 0;
  for (const c of window.CATEGORIAS) {
    let nesta = 0;
    for (const p of window.PROJETOS.filter(p => p.cat === c.id)) {
      const texto = limpo([p.nome, p.resumo, c.nome, p.estado, p.busca || ''].join(' '));
      const ok = (cat === 'tudo' || cat === c.id) && termos.every(t => texto.includes(t));
      $('#p-' + p.id).hidden = !ok;
      if (ok) nesta++;
    }
    $('#c-' + c.id).hidden = !nesta;
    n += nesta;
  }
  $('#novidades').hidden = cat !== 'tudo' || termos.length > 0;
  $('#conta').innerHTML = n ? `${n} ${n === 1 ? 'projeto' : 'projetos'}` : 'Nada encontrado. <button type="button" id="limpar">Ver tudo</button>';
}
function montar() {
  $('#lista').innerHTML = window.CATEGORIAS.map(c => `<section id="c-${c.id}"><h2><span>${c.nome}</span></h2><p class="sobre">${c.texto}</p>
    <div class="grade">${window.PROJETOS.filter(p => p.cat === c.id).map(projeto).join('')}</div></section>`).join('');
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

/* ---------- navegação e cliques ---------- */
function aba() {
  const h = location.hash.slice(1), ap = h === 'aprender' || h.startsWith('g-');
  $('#projetos').hidden = $('#topo-projetos').hidden = ap;
  $('#aprender').hidden = $('#topo-aprender').hidden = !ap;
  document.querySelectorAll('[data-aba]').forEach(a => (a.dataset.aba === 'aprender') === ap ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.title = ap ? 'Aprender do zero | Projetos do Thales' : 'Projetos do Thales';
  if (h.startsWith('p-')) abrirFicha(h.slice(2));
  if (h.startsWith('g-') || h.startsWith('p-')) { const alvo = document.getElementById(h); if (alvo) alvo.scrollIntoView(); } else requestAnimationFrame(() => scrollTo({ top: 0, behavior: 'instant' }));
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
  const c = e.target.closest('[data-cat]'), b = e.target.closest('[data-pedido]');
  if (c) { cat = c.dataset.cat; document.querySelectorAll('[data-cat]').forEach(x => x.setAttribute('aria-pressed', x === c)); filtrar(); }
  else if (b) copiar(b);
  else if (e.target.closest('[data-ficha]')) abrirFicha(e.target.closest('[data-ficha]').dataset.ficha);
  else if (e.target.closest('[data-fechar]') || e.target.id === 'ficha') $('#ficha').close();
  else if (e.target.id === 'limpar') { cat = 'tudo'; $('#busca').value = ''; pintas(); filtrar(); $('#busca').focus(); }
});
document.addEventListener('change', e => {
  if (!e.target.dataset.k) return;
  feito[e.target.dataset.k] = e.target.checked;
  try { localStorage.setItem(CHAVE, JSON.stringify(feito)); } catch (x) { }
  progresso();
});
$('#busca').addEventListener('input', filtrar);
addEventListener('hashchange', aba);
novidades(); montar(); montarAprender(); aba();
