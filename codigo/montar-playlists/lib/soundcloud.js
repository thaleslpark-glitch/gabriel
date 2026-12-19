// SoundCloud: a API pública está fechada para apps novos, então usamos a API interna (api-v2)
// de dentro de uma aba soundcloud.com, com o login que já está no Chrome.
import { siteTab, run } from './tabs.js';

const PATTERN = 'https://soundcloud.com/*';
const HOME = 'https://soundcloud.com/discover';

function pageReady() { return document.readyState === 'complete' && [...document.querySelectorAll('script[src]')].some((s) => /sndcdn\.com\/assets\//.test(s.src)); }

async function pageCall(kind, payload, token) {
  try {
    const API = 'https://api-v2.soundcloud.com';
    if (!token) {
      const p = document.cookie.split('; ').find((c) => c.startsWith('oauth_token='));
      token = p ? decodeURIComponent(p.slice(12)) : null;
    }
    const cid = payload.cid;
    const headers = { Accept: 'application/json' };
    if (token) headers.Authorization = 'OAuth ' + token;
    const call = async (path, opt = {}) => {
      const url = `${API}${path}${path.includes('?') ? '&' : '?'}client_id=${cid}&app_locale=pt_BR`;
      const r = await fetch(url, Object.assign({ headers: Object.assign({}, headers, opt.headers || {}) }, opt));
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        throw new Error(`SoundCloud ${r.status}: ${(j.errors && j.errors[0] && j.errors[0].error_message) || r.statusText}`);
      }
      return j;
    };
    const fmt = (t) => ({
      id: t.id,
      title: t.title || '',
      artist: (t.publisher_metadata && t.publisher_metadata.artist) || (t.user && t.user.username) || '',
      duration: t.duration ? `${Math.floor(t.duration / 60000)}:${String(Math.floor(t.duration / 1000) % 60).padStart(2, '0')}` : '',
      url: t.permalink_url,
    });

    if (kind === 'status') {
      if (!token) return { loggedIn: false };
      const me = await call('/me').catch(() => null);
      return { loggedIn: !!me, user: me && me.username };
    }
    if (kind === 'search') {
      const j = await call(`/search/tracks?q=${encodeURIComponent(payload.query)}&limit=8`);
      return (j.collection || []).map(fmt);
    }
    if (kind === 'create') {
      if (!token) throw new Error('Você não está logado no SoundCloud neste Chrome. Entre em soundcloud.com e tente de novo.');
      const j = await call('/playlists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playlist: { title: payload.title, sharing: payload.sharing, tracks: payload.ids.slice(0, 500), _resource_type: 'playlist' } }),
      });
      return { id: j.id, url: j.permalink_url };
    }
    if (kind === 'import') {
      const j = await call(`/resolve?url=${encodeURIComponent(payload.url)}`);
      let tracks = [];
      if (j.kind === 'playlist' || j.kind === 'system-playlist') tracks = j.tracks || [];
      else if (j.kind === 'track') tracks = [j];
      else throw new Error('Esse link do SoundCloud não é uma playlist, álbum ou faixa.');
      const missing = tracks.filter((t) => !t.title).map((t) => t.id);
      const full = {};
      for (let i = 0; i < missing.length; i += 50) {
        const arr = await call(`/tracks?ids=${missing.slice(i, i + 50).join(',')}`);
        for (const t of arr) full[t.id] = t;
      }
      return { title: j.title, items: tracks.map((t) => fmt(t.title ? t : (full[t.id] || t))).filter((t) => t.title) };
    }
    throw new Error('ação desconhecida');
  } catch (e) {
    return { __error: String(e && e.message || e) };
  }
}

function pageScripts() {
  return [...document.querySelectorAll('script[src]')].map((s) => s.src).filter((s) => /sndcdn\.com\/assets\/.*\.js/.test(s));
}

// O client_id fica dentro dos scripts do site; buscamos pela extensão (sem bloqueio de CORS).
async function clientId(tabId) {
  const c = (await chrome.storage.session.get('scCid')).scCid;
  if (c && Date.now() - c.at < 6 * 3600 * 1000) return c.id;
  const srcs = (await run(tabId, pageScripts)) || [];
  for (const s of srcs.reverse()) {
    try {
      const js = await (await fetch(s)).text();
      const m = js.match(/client_id\s*[:=]\s*["']([A-Za-z0-9]{32})["']/) || js.match(/client_id=([A-Za-z0-9]{32})/);
      if (m) { await chrome.storage.session.set({ scCid: { id: m[1], at: Date.now() } }); return m[1]; }
    } catch (e) {}
  }
  throw new Error('Não achei o client_id do SoundCloud. Recarregue soundcloud.com e tente de novo.');
}

async function call(kind, payload) {
  const t = await tab();
  payload.cid = await clientId(t);
  try { return await run(t, pageCall, kind, payload, await token()); }
  catch (e) {
    if (/SoundCloud 401|SoundCloud 403/.test(e.message) && !payload.retried) {
      await chrome.storage.session.remove('scCid'); payload.retried = true; return call(kind, payload);
    }
    if (/SoundCloud 401/.test(e.message)) throw new Error('SoundCloud pediu login. Entre em soundcloud.com neste Chrome e tente de novo.');
    throw e;
  }
}

async function token() {
  const c = await chrome.cookies.get({ url: 'https://soundcloud.com', name: 'oauth_token' }).catch(() => null);
  return c ? c.value : null;
}
async function tab() { return siteTab(PATTERN, HOME, pageReady); }

export const soundcloud = {
  name: 'SoundCloud',
  async status() {
    const s = await call('status', {});
    return s.loggedIn ? { ok: true, text: `Usando sua conta do SoundCloud${s.user ? ' (' + s.user + ')' : ''}.` }
      : { ok: false, text: 'Entre na sua conta em soundcloud.com neste Chrome (a busca funciona, mas criar playlist precisa de login).' };
  },
  async search(item) { return call('search', { query: item.query }); },
  async create(name, privacy, tracks) {
    return call('create', { title: name, sharing: privacy === 'public' ? 'public' : 'private', ids: tracks.map((t) => t.id) });
  },
  matches(url) { return /^https?:\/\/(?:www\.|m\.|on\.)?soundcloud\.com\//.test(url); },
  async importUrl(url) {
    const r = await call('import', { url });
    return { title: r.title, lines: r.items.map((t) => (/\s[-–—]\s/.test(t.title) ? t.title : `${t.artist} - ${t.title}`)) };
  },
};
