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

/* ---------- como usar, como funciona, como foi feito ---------- */
// Código que mora no repositório deste site. Os outros têm repositório próprio (p.repo).
// Se o site mudar de repositório, troque só aqui.
const DAQUI = 'https://github.com/thaleslpark-glitch/gabriel/';
const github = (p, d) => p.repo ? DONO + p.repo : d.git ? (/^https/.test(d.git) ? d.git : DAQUI + (d.soPacote ? 'blob' : 'tree') + '/main/' + d.git) : '';
const tecla = k => k.split(' ').map(x => /^(ou|a|e)$/.test(x) ? x : `<kbd>${esc(x.replace(/_/g, ' '))}</kbd>`).join(' ');
const paras = l => l.map(x => `<p>${esc(x)}</p>`).join('');
function detalhes(p) {
  const d = (window.DETALHES || {})[p.id];
  if (!d) return '';
  const g = github(p, d);
  return `<details class="usar"><summary>${p.cat === 'jogos' ? 'Como jogar' : 'Como usar'}</summary>
      ${d.objetivo ? `<p>${esc(d.objetivo)}</p>` : ''}
      ${d.passos ? `<ol>${d.passos.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
      ${(d.teclas || []).map(([titulo, linhas]) => `<h4>${esc(titulo)}</h4><dl class="teclas">${linhas.map(([k, f]) => `<div><dt>${tecla(k)}</dt><dd>${esc(f)}</dd></div>`).join('')}</dl>`).join('')}
      ${d.dicas ? `<h4>Bom saber</h4><ul>${d.dicas.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</details>
    <details class="dentro"><summary>Como funciona</summary>${paras(d.funciona)}</details>
    <details class="feito"><summary>Como foi feito</summary>${paras(d.feito)}${g ? `<p><a href="${g}" target="_blank" rel="noopener">${d.soPacote ? 'Ver o pacote no GitHub' : 'Ver o código no GitHub'}</a>${d.soPacote ? '. Só o programa pronto está lá; o código ainda não foi publicado.' : ''}</p>` : d.semGit ? `<p>${esc(d.semGit)}</p>` : ''}</details>`;
}

/* ---------- projetos ---------- */
const dataBr = d => d.split('-').reverse().join('/');
function versoes(p) {
  const v = (window.VERSOES || {})[p.repo];
  if (!v) return '';
  return `<details class="versoes"><summary>Versões no GitHub (${v.length})</summary>
    <p>Cada versão é um commit: uma foto do projeto naquele dia. A primeira da lista é a mais nova desta página. Copie o pedido da versão que quiser e cole no Antigravity. As antigas não foram testadas uma a uma.</p>
    <ol>${v.map(([sha, data, msg]) => `<li><span class="msg">${esc(msg)}</span>
      <span class="quando"><time datetime="${data}">${dataBr(data)}</time> <code>${sha}</code></span>
      <span class="acoes-v">${botaoPedido(p.id + '@' + sha, pedidoRepo(p, sha), 'Copiar pedido')}
      <a href="${DONO}${p.repo}/commit/${sha}" target="_blank" rel="noopener">O que mudou</a>
      <a href="${DONO}${p.repo}/archive/${sha}.zip">Baixar zip</a></span></li>`).join('')}</ol></details>`;
}
function projeto(p) {
  const fora = /^https/.test(p.abrir || '') ? ' target="_blank" rel="noopener"' : '';
  const down = p.baixar || (p.zip && 'baixar/' + p.zip);
  const manual = p.skill ? ['Baixe o zip e extraia.', `No Antigravity: copie a pasta ${p.skill} para %USERPROFILE%\\.gemini\\config\\skills.`, 'No Claude Code: copie para %USERPROFILE%\\.claude\\skills.', 'Abra uma conversa nova e peça algo do assunto.'] : p.manual;
  const git = github(p, (window.DETALHES || {})[p.id] || {});
  const temPedido = p.repo || p.pedido || p.skill;
  const acoes = [
    p.abrir && `<a class="abrir" href="${p.abrir}"${fora}>${p.rotuloAbrir || 'Abrir'}</a>`,
    p.abrir2 && `<a href="${p.abrir2[0]}">${p.abrir2[1]}</a>`,
    down && `<a href="${down}"${p.baixar ? '' : ' download'}>${p.rotulo || 'Baixar'}</a>`,
    git && `<a href="${git}" target="_blank" rel="noopener">Ver no GitHub</a>`
  ].filter(Boolean).join('');
  const guia = !manual ? '' : `<details class="guia"><summary>${down || p.repo ? 'Como instalar' : 'Como abrir'}</summary>
    ${p.precisa ? `<p><b>Precisa de:</b> ${esc(p.precisa)}</p>` : ''}
    ${temPedido ? `<h4>Pelo Antigravity</h4><p>Abra uma conversa nova, cole este pedido e envie. Leia cada comando antes de permitir.</p>${caixaPedido(p.id, p.repo ? pedidoRepo(p) : pedidoPacote(p))}` : ''}
    ${p.semPedido ? `<p>${esc(p.semPedido)}</p>` : ''}
    <h4>${temPedido ? (p.abrir ? 'Sem instalar nada, ou na mão' : 'Na mão') : 'Passo a passo'}</h4>
    <ol>${manual.map(m => `<li>${esc(m)}</li>`).join('')}</ol>
    ${p.atencao ? `<p class="atencao"><b>Atenção:</b> ${esc(p.atencao)}</p>` : ''}
    ${p.conferido ? `<p class="conferido"><b>O que foi conferido:</b> ${esc(p.conferido)}</p>` : ''}</details>`;
  return `<article id="p-${p.id}">
    ${p.capa ? `<img src="capas/${p.id}.webp" width="640" height="360" alt="Tela de ${esc(p.nome)}" loading="lazy">` : `<div class="semcapa" aria-hidden="true">${esc(p.nome)}</div>`}
    <div class="corpo"><h3>${esc(p.nome)}</h3><p class="estado" data-estado="${p.estado}">${p.estado}</p>
    <p>${esc(p.resumo)}</p>${acoes ? `<div class="acoes">${acoes}</div>` : ''}${detalhes(p)}${guia}${versoes(p)}</div></article>`;
}

let cat = 'tudo';
function pintas() {
  const total = id => window.PROJETOS.filter(p => id === 'tudo' || p.cat === id).length;
  $('#pintas').innerHTML = [{ id: 'tudo', nome: 'Tudo' }, ...window.CATEGORIAS]
    .map(c => `<button type="button" data-cat="${c.id}" aria-pressed="${c.id === cat}"><b>${c.nome}</b><span>${total(c.id)}</span></button>`).join('');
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
  $('#conta').innerHTML = n ? `${n} ${n === 1 ? 'projeto' : 'projetos'}` : 'Nada com essas palavras nesta categoria. <button type="button" id="limpar">Ver tudo</button>';
}
function montar() {
  $('#lista').innerHTML = window.CATEGORIAS.map(c => `<section id="c-${c.id}"><h2>${c.nome}</h2><p class="sobre">${c.texto}</p>
    ${window.PROJETOS.filter(p => p.cat === c.id).map(projeto).join('')}</section>`).join('');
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
  if (h.startsWith('g-') || h.startsWith('p-')) { const alvo = document.getElementById(h); if (alvo) alvo.scrollIntoView(); } else scrollTo(0, 0);
}
let relogio;
function avisar(t) { const a = $('#aviso'); a.textContent = t; a.className = 'on'; clearTimeout(relogio); relogio = setTimeout(() => a.className = '', 2600); }
async function copiar(b) {
  const t = pedidos.get(b.dataset.pedido);
  try { await navigator.clipboard.writeText(t); }
  catch (e) {
    const a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = 0; document.body.append(a); a.select();
    const ok = document.execCommand('copy'); a.remove(); b.focus();
    if (!ok) { avisar('Não consegui copiar. Selecione o texto e use Ctrl+C.'); return; }
  }
  avisar('Pedido copiado. Cole no Antigravity com Ctrl+V.');
}
document.addEventListener('click', e => {
  const c = e.target.closest('[data-cat]'), b = e.target.closest('[data-pedido]');
  if (c) { cat = c.dataset.cat; document.querySelectorAll('[data-cat]').forEach(x => x.setAttribute('aria-pressed', x === c)); filtrar(); }
  else if (b) copiar(b);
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
montar(); montarAprender(); aba();
