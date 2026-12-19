import { parseText, linksIn, dedupe, rank } from './lib/parse.js';
import { spotify, connectOwn, disconnectOwn, redirectUri } from './lib/spotify.js';
import { youtube } from './lib/youtube.js';
import { soundcloud } from './lib/soundcloud.js';

const SERVICES = { spotify, youtube, soundcloud };
const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); for (const k of kids) e.append(k); return e; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let rows = [];      // { item, cands, pick, on }
let stopFlag = false;
let busy = false;

// ---------- utilidades ----------
function toast(msg, err) {
  const t = $('#toast');
  t.textContent = msg; t.className = err ? 'err' : ''; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), err ? 8000 : 3500);
}
const svcName = () => document.querySelector('input[name=svc]:checked').value;
const svc = () => SERVICES[svcName()];
const today = () => new Date().toLocaleDateString('pt-BR');

async function save() {
  await chrome.storage.local.set({ ui: { input: $('#input').value, svc: svcName(), name: $('#plName').value, privacy: $('#privacy').value, dedupe: $('#dedupe').checked, auto: $('#auto').checked } });
}
function updateCount() {
  const n = currentItems().length;
  $('#count').textContent = n ? `${n} música${n > 1 ? 's' : ''}` : '';
}
function currentItems() {
  const items = parseText($('#input').value);
  return $('#dedupe').checked ? dedupe(items) : items;
}
function appendLines(lines) {
  const ta = $('#input');
  const cur = ta.value.replace(/\s+$/, '');
  ta.value = (cur ? cur + '\n' : '') + lines.join('\n') + '\n';
  updateCount(); save();
}

// ---------- links de músicas soltas colados na lista ----------
async function resolveTrackLinks() {
  const ta = $('#input');
  const links = linksIn(ta.value).filter((u) => !/[?&]list=/.test(u) && !/\/(playlist|album|sets)\//.test(u));
  if (!links.length) return;
  $('#progressText').textContent = `Lendo ${links.length} link(s) de música…`;
  let text = ta.value;
  for (const u of links) {
    let line = null;
    try {
      const sp = u.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/([A-Za-z0-9]+)/);
      if (sp) {
        const r = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(u)}`);
        const j = await r.json();
        // oEmbed do Spotify só traz o nome; tenta a API para pegar o artista
        line = j.title;
        try {
          const page = await (await fetch(`https://open.spotify.com/track/${sp[1]}`)).text();
          const m = page.match(/<meta property="og:description" content="([^"]+)"/);
          if (m) { const artist = m[1].split(' · ')[0]; if (artist && !/spotify/i.test(artist)) line = `${artist.replace(/&amp;/g, '&')} - ${j.title}`; }
        } catch (e) {}
      } else if (/youtu\.?be/.test(u)) {
        const j = await (await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(u)}`)).json();
        line = /\s[-–—]\s/.test(j.title) ? j.title : `${j.author_name.replace(/\s*-\s*topic$/i, '').replace(/vevo$/i, '')} - ${j.title}`;
      } else if (/soundcloud\.com/.test(u)) {
        const j = await (await fetch(`https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(u)}`)).json();
        const m = j.title.match(/^(.*) by (.*)$/);
        line = m ? `${m[2]} - ${m[1]}` : j.title;
      }
    } catch (e) { line = null; }
    if (line) text = text.replace(u, line);
  }
  ta.value = text;
  updateCount(); save();
}

// ---------- puxar de playlist existente ----------
async function importUrl(url) {
  url = String(url || '').trim();
  if (!url) return toast('Cole o link de uma playlist ou álbum.', true);
  const s = Object.values(SERVICES).find((x) => x.matches(url));
  if (!s) return toast('Link não reconhecido. Use uma playlist/álbum do Spotify, YouTube ou SoundCloud.', true);
  const b = $('#btnImport'); b.disabled = true; b.textContent = 'Puxando…';
  try {
    const r = await s.importUrl(url);
    if (!r.lines.length) throw new Error('Não encontrei músicas nesse link.');
    appendLines(r.lines);
    if (r.title && (!$('#plName').value || /^Playlist \d/.test($('#plName').value))) $('#plName').value = r.title;
    $('#importUrl').value = '';
    toast(`${r.lines.length} músicas puxadas de ${s.name}${r.title ? ': ' + r.title : ''}.`);
  } catch (e) { toast(e.message, true); }
  finally { b.disabled = false; b.textContent = 'Puxar músicas'; save(); }
}

// ---------- arrastar e soltar ----------
const TEXT_EXT = /\.(txt|csv|m3u8?|pls|tsv)$/i;
const MEDIA_EXT = /\.(mp3|m4a|aac|flac|wav|ogg|opus|wma|aiff?|mp4|mkv|webm|mov)$/i;

async function readEntries(entry, out) {
  if (entry.isFile) {
    const f = await new Promise((res, rej) => entry.file(res, rej)).catch(() => null);
    if (f) out.push(f);
  } else if (entry.isDirectory) {
    const reader = entry.createReader();
    let batch;
    do {
      batch = await new Promise((res) => reader.readEntries(res, () => res([])));
      for (const e of batch) await readEntries(e, out);
    } while (batch.length);
  }
}

async function handleFiles(files) {
  files = [...files].sort((a, b) => (a.webkitRelativePath || a.name).localeCompare(b.webkitRelativePath || b.name, 'pt', { numeric: true }));
  const lines = [];
  for (const f of files) {
    if (TEXT_EXT.test(f.name)) lines.push(...(await f.text()).split(/\r?\n/));
    else if (MEDIA_EXT.test(f.name) || /^(audio|video)\//.test(f.type)) lines.push(f.name);
  }
  const clean = lines.filter((l) => l.trim());
  if (!clean.length) return toast('Nenhuma música nos arquivos soltos (aceito .txt, .csv, .m3u e arquivos de áudio/vídeo).', true);
  appendLines(clean);
  toast(`${files.length} arquivo(s) lidos.`);
}

function setupDrop() {
  let depth = 0;
  window.addEventListener('dragenter', (e) => { e.preventDefault(); depth++; document.body.classList.add('dragging'); });
  window.addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; document.body.classList.remove('dragging'); } });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', async (e) => {
    e.preventDefault(); depth = 0; document.body.classList.remove('dragging');
    const dt = e.dataTransfer;
    const entries = [...(dt.items || [])].filter((i) => i.kind === 'file').map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
    if (entries.length) {
      const files = [];
      for (const en of entries) await readEntries(en, files);
      return handleFiles(files);
    }
    if (dt.files && dt.files.length) return handleFiles(dt.files);
    const text = dt.getData('text/uri-list') || dt.getData('text/plain');
    if (!text) return;
    const urls = linksIn(text);
    if (urls.length === 1 && Object.values(SERVICES).some((s) => s.matches(urls[0])) && text.trim() === urls[0]) return importUrl(urls[0]);
    appendLines(text.split(/\r?\n/));
    if (urls.length) resolveTrackLinks();
  });
}

// ---------- serviço / status ----------
async function checkService() {
  const st = $('#svcStatus');
  st.className = 'muted'; st.textContent = `Verificando ${svc().name}…`;
  try {
    const r = await svc().status();
    st.className = r.ok ? 'ok' : 'bad'; st.textContent = (r.ok ? '✓ ' : '⚠ ') + r.text;
  } catch (e) {
    st.className = 'bad'; st.textContent = '⚠ ' + e.message;
  }
}

// ---------- busca ----------
function label(c) { return `${c.artist ? c.artist + ' — ' : ''}${c.title}${c.duration ? ' (' + c.duration + ')' : ''}`; }

function renderRow(r, i) {
  const tr = el('tr');
  const cb = el('input', { type: 'checkbox', checked: r.on, disabled: !r.cands || !r.cands.length });
  cb.onchange = () => { r.on = cb.checked; tr.classList.toggle('off', !r.on); summary(); };
  const q = el('td', { className: 'q', textContent: r.item.artist ? `${r.item.artist} - ${r.item.title}` : r.item.title, title: r.item.raw });
  const sel = el('td', { className: 'sel' });
  const lnk = el('td', { className: 'lnk' });
  if (!r.cands) sel.append(el('span', { className: 'muted', textContent: 'procurando…' }));
  else if (r.error) sel.append(el('span', { className: 'none', textContent: '⚠ ' + r.error }));
  else if (!r.cands.length) sel.append(el('span', { className: 'none', textContent: 'não encontrada' }));
  else {
    const s = el('select');
    r.cands.forEach((c, k) => s.append(el('option', { value: k, textContent: label(c), selected: k === r.pick })));
    s.onchange = () => { r.pick = +s.value; tr.classList.remove('low'); r.on = true; cb.checked = true; tr.classList.remove('off'); a.href = r.cands[r.pick].url; summary(); };
    sel.append(s);
    const a = el('a', { href: r.cands[r.pick].url, target: '_blank', textContent: 'ouvir ↗' });
    lnk.append(a);
    if (r.cands[r.pick].score < 0.5) { tr.classList.add('low'); q.append(el('span', { className: 'tag low', textContent: 'conferir' })); }
  }
  tr.classList.toggle('off', !r.on);
  tr.append(el('td', { className: 'c' }, cb), q, sel, lnk);
  return tr;
}

function renderTable() {
  const tb = $('#results tbody');
  tb.replaceChildren(...rows.map(renderRow));
  summary();
}
function updateRow(i) {
  const tb = $('#results tbody');
  tb.children[i].replaceWith(renderRow(rows[i], i));
}
function summary() {
  const ok = rows.filter((r) => r.on && r.cands && r.cands.length).length;
  const nf = rows.filter((r) => r.cands && !r.cands.length).length;
  const low = rows.filter((r) => r.on && r.cands && r.cands.length && r.cands[r.pick].score < 0.5).length;
  $('#summary').textContent = `${ok} de ${rows.length} vão para a playlist` + (nf ? ` · ${nf} não encontrada(s)` : '') + (low ? ` · ${low} para conferir` : '');
  $('#btnCreate').disabled = busy || !ok;
}

async function doSearch() {
  if (busy) return;
  await resolveTrackLinks();
  const items = currentItems();
  if (!items.length) return toast('A lista está vazia. Cole músicas, arraste arquivos ou puxe de um link.', true);
  if (items.length > 1000) return toast('Máximo de 1000 músicas por vez.', true);
  if (!$('#plName').value.trim()) $('#plName').value = `Playlist ${today()}`;
  save();
  const s = svc();
  checkService();
  busy = true; stopFlag = false;
  $('#step3').hidden = false; $('#done').hidden = true; $('#btnStop').hidden = false; $('#btnSearch').disabled = true;
  rows = items.map((item) => ({ item, cands: null, pick: 0, on: true }));
  renderTable();
  $('#step3').scrollIntoView({ behavior: 'smooth' });
  let done = 0;
  const total = rows.length;
  const prog = () => { $('#bar').style.width = `${(done / total) * 100}%`; $('#progressText').textContent = `Procurando no ${s.name}: ${done} de ${total}`; };
  prog();
  const worker = async (start, step) => {
    for (let i = start; i < rows.length && !stopFlag; i += step) {
      const r = rows[i];
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const c = await s.search(r.item);
          r.cands = rank(r.item, c || []).slice(0, 6);
          r.error = null;
          break;
        } catch (e) {
          r.error = e.message; r.cands = [];
          if (/login|logado|Client ID|não consegui entrar/i.test(e.message)) { stopFlag = true; toast(e.message, true); break; }
          await sleep(1500 * (attempt + 1));
        }
      }
      r.on = !!(r.cands && r.cands.length);
      done++; prog(); updateRow(i); summary();
      await sleep(150);
    }
  };
  try {
    await Promise.all([worker(0, 3), worker(1, 3), worker(2, 3)]);
  } finally {
    busy = false;
    $('#btnStop').hidden = true; $('#btnSearch').disabled = false;
    rows.forEach((r) => { if (!r.cands) { r.cands = []; r.on = false; } });
    renderTable();
    $('#progressText').textContent = stopFlag ? `Busca parada (${done} de ${total}).` : `Busca concluída no ${s.name}.`;
  }
  if ($('#auto').checked && !stopFlag) doCreate();
}

async function doCreate() {
  const s = svc();
  const chosen = rows.filter((r) => r.on && r.cands && r.cands.length).map((r) => r.cands[r.pick]);
  const seen = new Set();
  const tracks = chosen.filter((t) => (seen.has(t.id) ? false : seen.add(t.id)));
  if (!tracks.length) return;
  const name = $('#plName').value.trim() || `Playlist ${today()}`;
  busy = true; summary();
  const b = $('#btnCreate'); b.textContent = 'Criando…';
  const d = $('#done'); d.hidden = true; d.className = '';
  try {
    if (s === soundcloud && tracks.length > 500) toast('O SoundCloud aceita até 500 faixas por playlist; vou usar as 500 primeiras.');
    const r = await s.create(name, $('#privacy').value, tracks);
    d.replaceChildren('🎉 Playlist "', el('b', { textContent: name }), `" criada no ${s.name} com ${Math.min(tracks.length, s === soundcloud ? 500 : 1e9)} músicas. `, el('a', { href: r.url, target: '_blank', textContent: 'Abrir playlist ↗' }));
    d.hidden = false;
    chrome.tabs.create({ url: r.url, active: false });
  } catch (e) {
    d.className = 'err'; d.textContent = '⚠ Não consegui criar a playlist: ' + e.message; d.hidden = false;
  } finally {
    busy = false; b.textContent = '✅ Criar playlist'; summary();
  }
}

// ---------- configurações (Spotify) ----------
async function refreshOwn() {
  const o = (await chrome.storage.local.get('spOwn')).spOwn || {};
  $('#clientId').value = o.clientId || '';
  $('#spOwnStatus').textContent = o.refresh ? '✓ Conectado com seu Client ID.' : (o.clientId ? 'Client ID salvo, mas não conectado.' : 'Usando só a sessão do open.spotify.com.');
}

// ---------- entrada vinda do menu do botão direito ----------
async function takePending() {
  const p = (await chrome.storage.session.get('pendingInput')).pendingInput;
  if (!p) return;
  await chrome.storage.session.remove('pendingInput');
  if (p.text) { appendLines(p.text.split(/\r?\n/)); resolveTrackLinks(); }
  if (p.url) {
    if (Object.values(SERVICES).some((s) => s.matches(p.url))) importUrl(p.url);
    else { appendLines([p.url]); resolveTrackLinks(); }
  }
}

// ---------- início ----------
async function init() {
  const { ui = {} } = await chrome.storage.local.get('ui');
  $('#input').value = ui.input || '';
  if (ui.svc) document.querySelector(`input[name=svc][value=${ui.svc}]`).checked = true;
  $('#plName').value = ui.name || `Playlist ${today()}`;
  $('#privacy').value = ui.privacy || 'private';
  $('#dedupe').checked = ui.dedupe !== false;
  $('#auto').checked = !!ui.auto;
  $('#redir').textContent = redirectUri();
  updateCount();

  $('#input').addEventListener('input', () => { updateCount(); save(); });
  $('#input').addEventListener('paste', () => setTimeout(() => { if (linksIn($('#input').value).length) resolveTrackLinks(); }, 50));
  for (const id of ['#plName', '#privacy', '#dedupe', '#auto']) $(id).addEventListener('change', () => { updateCount(); save(); });
  document.querySelectorAll('input[name=svc]').forEach((r) => r.addEventListener('change', () => { save(); checkService(); }));
  $('#file').onchange = (e) => { handleFiles(e.target.files); e.target.value = ''; };
  $('#folder').onchange = (e) => { handleFiles(e.target.files); e.target.value = ''; };
  $('#btnClear').onclick = () => { $('#input').value = ''; updateCount(); save(); };
  $('#btnImport').onclick = () => importUrl($('#importUrl').value);
  $('#importUrl').addEventListener('keydown', (e) => { if (e.key === 'Enter') importUrl($('#importUrl').value); });
  $('#btnSearch').onclick = doSearch;
  $('#btnStop').onclick = () => { stopFlag = true; };
  $('#btnCreate').onclick = doCreate;
  $('#btnSettings').onclick = () => { $('#settings').hidden = !$('#settings').hidden; refreshOwn(); };
  $('#copyRedir').onclick = () => { navigator.clipboard.writeText(redirectUri()); toast('Redirect URI copiado.'); };
  $('#btnConnect').onclick = async () => {
    try { await connectOwn($('#clientId').value); toast('Spotify conectado!'); refreshOwn(); if (svcName() === 'spotify') checkService(); }
    catch (e) { toast(e.message, true); }
  };
  $('#btnDisconnect').onclick = async () => { await disconnectOwn(); refreshOwn(); };
  chrome.runtime.onMessage.addListener((m) => { if (m && m.type === 'pendingInput') takePending(); });

  setupDrop();
  takePending();
  $('#svcStatus').textContent = 'A conta é verificada quando você escolher o serviço ou procurar as músicas.';
}

init();
