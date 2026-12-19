// Spotify: Web API oficial. Duas formas de login:
//  A) automática: usa a sessão do player web (abra open.spotify.com logado uma vez);
//  B) app próprio: Client ID do developer.spotify.com (login oficial com PKCE).
// Se a A for recusada, a extensão tenta a B.

const API = 'https://api.spotify.com/v1';
const SCOPES = 'playlist-modify-private playlist-modify-public playlist-read-private playlist-read-collaborative';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const redirectUri = () => chrome.identity.getRedirectURL('spotify');

function b64url(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function own() { return (await chrome.storage.local.get('spOwn')).spOwn || {}; }
async function saveOwn(v) { await chrome.storage.local.set({ spOwn: v }); }

export async function connectOwn(clientId) {
  clientId = String(clientId || '').trim();
  if (!/^[0-9a-f]{32}$/i.test(clientId)) throw new Error('Client ID inválido (são 32 letras e números).');
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  const url = 'https://accounts.spotify.com/authorize?' + new URLSearchParams({
    response_type: 'code', client_id: clientId, scope: SCOPES, redirect_uri: redirectUri(),
    code_challenge_method: 'S256', code_challenge: challenge, show_dialog: 'false',
  });
  const back = await chrome.identity.launchWebAuthFlow({ url, interactive: true });
  const q = new URL(back).searchParams;
  if (q.get('error')) throw new Error('Spotify recusou o login: ' + q.get('error'));
  const r = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: redirectUri(), client_id: clientId, code_verifier: verifier }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error('Falha no login do Spotify: ' + (j.error_description || j.error));
  await saveOwn({ clientId, access: j.access_token, refresh: j.refresh_token, expires: Date.now() + (j.expires_in - 60) * 1000 });
}

export async function disconnectOwn() { const o = await own(); await saveOwn({ clientId: o.clientId }); }

async function ownToken() {
  const o = await own();
  if (!o.refresh) return null;
  if (o.access && Date.now() < o.expires) return o.access;
  const r = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: o.refresh, client_id: o.clientId }),
  });
  const j = await r.json();
  if (!r.ok) { await saveOwn({ clientId: o.clientId }); return null; }
  await saveOwn({ ...o, access: j.access_token, refresh: j.refresh_token || o.refresh, expires: Date.now() + (j.expires_in - 60) * 1000 });
  return j.access_token;
}

async function webToken(allowOpen) {
  const fresh = async () => {
    const w = (await chrome.storage.session.get('spWeb')).spWeb;
    return w && Date.now() - w.at < 40 * 60 * 1000 ? w.token : null;
  };
  let t = await fresh();
  if (t || !allowOpen) return t;
  // abre o player web em segundo plano para pegar a sessão
  const [existing] = await chrome.tabs.query({ url: 'https://open.spotify.com/*' });
  let created = null;
  if (existing) await chrome.tabs.reload(existing.id);
  else created = await chrome.tabs.create({ url: 'https://open.spotify.com/', active: false });
  for (let i = 0; i < 40 && !t; i++) { await sleep(500); t = await fresh(); }
  if (created && t) chrome.tabs.remove(created.id).catch(() => {});
  return t;
}

let mode = null; // 'web' | 'own'
let webRefused = false;

async function token() {
  const o = await ownToken();
  if (o && (mode === 'own' || webRefused)) { mode = 'own'; return o; }
  if (!webRefused) {
    if (!webToken.p) webToken.p = webToken(true).finally(() => { webToken.p = null; });
    const w = await webToken.p;
    if (w) { mode = 'web'; return w; }
  }
  if (o) { mode = 'own'; return o; }
  if (webRefused) throw new Error('O Spotify recusou a sessão do site para essa ação. Configure seu Client ID em ⚙ Configurações (passo a passo lá) e tente de novo.');
  throw new Error('Não consegui entrar no Spotify. Abra open.spotify.com logado neste Chrome, ou configure o Client ID em ⚙ Configurações.');
}

async function api(path, opt = {}, retry = 0) {
  const t = await token();
  const r = await fetch(path.startsWith('http') ? path : API + path, {
    ...opt, headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', ...(opt.headers || {}) },
  });
  if (r.status === 429 && retry < 5) { await sleep((+r.headers.get('Retry-After') || 2) * 1000); return api(path, opt, retry + 1); }
  if ((r.status === 401 || r.status === 403) && mode === 'web' && retry < 2) {
    if (r.status === 401) await chrome.storage.session.remove('spWeb');
    else webRefused = true;
    return api(path, opt, retry + 1);
  }
  if (r.status === 204) return {};
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(`Spotify ${r.status}: ${(j.error && j.error.message) || r.statusText}`);
    e.status = r.status;
    throw e;
  }
  return j;
}

const fmt = (t) => ({
  id: t.uri, title: t.name, artist: (t.artists || []).map((a) => a.name).join(', '),
  duration: t.duration_ms ? `${Math.floor(t.duration_ms / 60000)}:${String(Math.floor(t.duration_ms / 1000) % 60).padStart(2, '0')}` : '',
  url: t.external_urls && t.external_urls.spotify,
});

export const spotify = {
  name: 'Spotify',
  async status() {
    const me = await api('/me');
    return { ok: true, text: `Usando sua conta do Spotify (${me.display_name || me.id})${mode === 'own' ? ' pelo seu Client ID' : ''}.` };
  },
  async search(item) {
    const q = item.artist ? `${item.title} ${item.artist}` : item.query;
    const j = await api(`/search?type=track&limit=10&q=${encodeURIComponent(q)}`);
    return ((j.tracks && j.tracks.items) || []).filter(Boolean).map(fmt);
  },
  async create(name, privacy, tracks) {
    const body = JSON.stringify({ name, public: privacy === 'public', description: 'Criada pela extensão Montar Playlists' });
    let pl;
    try { pl = await api('/me/playlists', { method: 'POST', body }); }
    catch (e) {
      if (e.status !== 404 && e.status !== 405) throw e;
      const me = await api('/me');
      pl = await api(`/users/${encodeURIComponent(me.id)}/playlists`, { method: 'POST', body });
    }
    const uris = tracks.map((t) => t.id);
    let path = 'items';
    for (let i = 0; i < uris.length; i += 100) {
      const b = JSON.stringify({ uris: uris.slice(i, i + 100) });
      try { await api(`/playlists/${pl.id}/${path}`, { method: 'POST', body: b }); }
      catch (e) {
        if (path === 'items' && (e.status === 404 || e.status === 405)) { path = 'tracks'; await api(`/playlists/${pl.id}/tracks`, { method: 'POST', body: b }); }
        else throw e;
      }
    }
    return { id: pl.id, url: pl.external_urls ? pl.external_urls.spotify : `https://open.spotify.com/playlist/${pl.id}` };
  },
  matches(url) { return /open\.spotify\.com\/(?:intl-[a-z-]+\/)?(playlist|album)\/[A-Za-z0-9]+/.test(url); },
  async importUrl(url) {
    const [, kind, id] = url.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(playlist|album)\/([A-Za-z0-9]+)/);
    const lines = [];
    let title = '';
    if (kind === 'album') {
      const a = await api(`/albums/${id}`);
      title = a.name;
      let page = a.tracks;
      while (page) {
        for (const t of page.items || []) lines.push(`${(t.artists || []).map((x) => x.name).join(', ')} - ${t.name}`);
        page = page.next ? await api(page.next) : null;
      }
    } else {
      const p = await api(`/playlists/${id}?fields=name`);
      title = p.name;
      let next = `/playlists/${id}/items?limit=50`;
      let triedOld = false;
      while (next) {
        let page;
        try { page = await api(next); }
        catch (e) {
          if (triedOld) throw e;
          triedOld = true; next = `/playlists/${id}/tracks?limit=50`; continue;
        }
        for (const it of page.items || []) {
          const t = it.item || it.track;
          if (t && t.name) lines.push(`${(t.artists || []).map((x) => x.name).join(', ')} - ${t.name}`);
        }
        next = page.next;
        if (!page.items && !triedOld) { triedOld = true; next = `/playlists/${id}/tracks?limit=50`; }
      }
      if (!lines.length) throw new Error('O Spotify não liberou as músicas dessa playlist (ele só libera playlists suas ou colaborativas). Dica: abra a playlist no Spotify, selecione as músicas (Ctrl+A), copie (Ctrl+C) e cole aqui.');
    }
    return { title, lines };
  },
};
