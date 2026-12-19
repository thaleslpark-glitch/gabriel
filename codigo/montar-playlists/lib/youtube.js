// YouTube: usa a API interna do site (a mesma que a página usa) dentro de uma aba youtube.com logada.
import { siteTab, run } from './tabs.js';

const PATTERN = 'https://www.youtube.com/*';
const HOME = 'https://www.youtube.com/';

// ---- funções que rodam DENTRO da página (precisam ser autocontidas) ----
function pageReady() { return !!(window.ytcfg && window.ytcfg.get && window.ytcfg.get('INNERTUBE_CONTEXT')); }

async function pageCall(kind, payload) {
  try {
    const cfg = window.ytcfg;
    const context = JSON.parse(JSON.stringify(cfg.get('INNERTUBE_CONTEXT')));
    const key = cfg.get('INNERTUBE_API_KEY');
    const delegated = cfg.get('DELEGATED_SESSION_ID');
    if (delegated) context.user = Object.assign({}, context.user, { onBehalfOfUser: delegated });
    const origin = location.origin;
    const getCookie = (n) => {
      const p = document.cookie.split('; ').find((c) => c.startsWith(n + '='));
      return p ? decodeURIComponent(p.slice(n.length + 1)) : null;
    };
    const sha1 = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s)))]
      .map((b) => b.toString(16).padStart(2, '0')).join('');
    const headers = {
      'Content-Type': 'application/json',
      'X-Origin': origin,
      'X-Goog-AuthUser': String(cfg.get('SESSION_INDEX') || 0),
      'X-Youtube-Client-Name': String(cfg.get('INNERTUBE_CONTEXT_CLIENT_NAME') || 1),
      'X-Youtube-Client-Version': String(cfg.get('INNERTUBE_CLIENT_VERSION') || context.client.clientVersion),
    };
    if (context.client && context.client.visitorData) headers['X-Goog-Visitor-Id'] = context.client.visitorData;
    const ts = Math.floor(Date.now() / 1000);
    const parts = [];
    const sap = getCookie('SAPISID') || getCookie('__Secure-3PAPISID');
    if (sap) parts.push(`SAPISIDHASH ${ts}_${await sha1(`${ts} ${sap} ${origin}`)}`);
    const p1 = getCookie('__Secure-1PAPISID');
    if (p1) parts.push(`SAPISID1PHASH ${ts}_${await sha1(`${ts} ${p1} ${origin}`)}`);
    const p3 = getCookie('__Secure-3PAPISID');
    if (p3) parts.push(`SAPISID3PHASH ${ts}_${await sha1(`${ts} ${p3} ${origin}`)}`);
    if (parts.length) headers.Authorization = parts.join(' ');

    const post = async (path, body) => {
      const r = await fetch(`/youtubei/v1/${path}?prettyPrint=false${key ? '&key=' + key : ''}`, {
        method: 'POST', credentials: 'include', headers, body: JSON.stringify(Object.assign({ context }, body)),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(`YouTube ${r.status}: ${(j.error && j.error.message) || r.statusText}`);
      return j;
    };
    const text = (t) => !t ? '' : t.simpleText || (t.runs ? t.runs.map((x) => x.text).join('') : (t.content || ''));
    const walk = (o, fn) => {
      const stack = [o];
      while (stack.length) {
        const x = stack.pop();
        if (!x || typeof x !== 'object') continue;
        fn(x);
        for (const k in x) if (x[k] && typeof x[k] === 'object') stack.push(x[k]);
      }
    };
    const collect = (j, kinds) => {
      const out = [];
      const seen = new Set();
      // ordem original: percorre em profundidade preservando ordem
      const visit = (x) => {
        if (!x || typeof x !== 'object') return;
        if (Array.isArray(x)) { for (const y of x) visit(y); return; }
        for (const k of kinds) {
          const v = x[k];
          if (v && v.videoId && !seen.has(v.videoId)) {
            seen.add(v.videoId);
            out.push({
              id: v.videoId,
              title: text(v.title),
              artist: text(v.ownerText) || text(v.shortBylineText) || text(v.longBylineText),
              duration: text(v.lengthText),
              url: `https://www.youtube.com/watch?v=${v.videoId}`,
            });
          }
        }
        const lv = x.lockupViewModel;
        if (lv && lv.contentId && lv.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO' && !seen.has(lv.contentId)) {
          seen.add(lv.contentId);
          const md = lv.metadata && lv.metadata.lockupMetadataViewModel;
          let artist = '';
          try { artist = md.metadata.contentMetadataViewModel.metadataRows[0].metadataParts[0].text.content; } catch (e) {}
          out.push({ id: lv.contentId, title: md && md.title ? md.title.content : '', artist, url: `https://www.youtube.com/watch?v=${lv.contentId}` });
        }
        for (const k in x) if (x[k] && typeof x[k] === 'object') visit(x[k]);
      };
      visit(j);
      return out;
    };

    if (kind === 'status') {
      return { loggedIn: !!cfg.get('LOGGED_IN') };
    }
    if (kind === 'search') {
      const j = await post('search', { query: payload.query, params: 'EgIQAQ%3D%3D' });
      return collect(j, ['videoRenderer']).slice(0, 8);
    }
    if (kind === 'create') {
      if (!cfg.get('LOGGED_IN')) throw new Error('Você não está logado no YouTube neste Chrome. Entre em youtube.com e tente de novo.');
      const ids = payload.ids;
      const first = ids.slice(0, 50);
      const j = await post('playlist/create', { title: payload.title, privacyStatus: payload.privacy, videoIds: first });
      const playlistId = j.playlistId;
      if (!playlistId) throw new Error('O YouTube não devolveu a playlist criada.');
      for (let i = 50; i < ids.length; i += 50) {
        await post('browse/edit_playlist', {
          playlistId,
          actions: ids.slice(i, i + 50).map((id) => ({ action: 'ACTION_ADD_VIDEO', addedVideoId: id })),
        });
      }
      return { id: playlistId, url: `https://www.youtube.com/playlist?list=${playlistId}` };
    }
    if (kind === 'import') {
      let j = await post('browse', { browseId: 'VL' + payload.listId });
      let title = '';
      walk(j, (x) => { if (!title && x.playlistHeaderRenderer) title = text(x.playlistHeaderRenderer.title); });
      if (!title && j.metadata && j.metadata.playlistMetadataRenderer) title = j.metadata.playlistMetadataRenderer.title;
      if (!title) walk(j, (x) => { if (!title && x.pageHeaderViewModel && x.pageHeaderViewModel.title) title = (x.pageHeaderViewModel.title.dynamicTextViewModel || {}).text?.content || ''; });
      let items = collect(j, ['playlistVideoRenderer', 'playlistPanelVideoRenderer']);
      for (let page = 0; page < 60; page++) {
        let token = null;
        walk(j, (x) => { if (!token && x.continuationCommand && x.continuationCommand.token) token = x.continuationCommand.token; });
        if (!token) break;
        j = await post('browse', { continuation: token });
        const more = collect(j, ['playlistVideoRenderer', 'playlistPanelVideoRenderer']);
        if (!more.length) break;
        items = items.concat(more);
      }
      return { title, items };
    }
    throw new Error('ação desconhecida');
  } catch (e) {
    return { __error: String(e && e.message || e) };
  }
}

// ---- lado da extensão ----
async function tab() { return siteTab(PATTERN, HOME, pageReady); }

export const youtube = {
  name: 'YouTube',
  async status() {
    const t = await tab();
    const s = await run(t, pageCall, 'status', {});
    return s.loggedIn ? { ok: true, text: 'Usando sua conta logada no YouTube.' }
      : { ok: false, text: 'Entre na sua conta em youtube.com neste Chrome (a busca funciona, mas criar playlist precisa de login).' };
  },
  async search(item) {
    const t = await tab();
    return run(t, pageCall, 'search', { query: item.query });
  },
  async create(name, privacy, tracks) {
    const t = await tab();
    return run(t, pageCall, 'create', { title: name, privacy: privacy === 'public' ? 'PUBLIC' : privacy === 'unlisted' ? 'UNLISTED' : 'PRIVATE', ids: tracks.map((x) => x.id) });
  },
  matches(url) { return /(?:youtube\.com|youtu\.be).*[?&]list=([A-Za-z0-9_-]+)/.test(url); },
  async importUrl(url) {
    const listId = url.match(/[?&]list=([A-Za-z0-9_-]+)/)[1];
    const t = await tab();
    const r = await run(t, pageCall, 'import', { listId });
    const chan = (a) => String(a || '').replace(/\s*-\s*topic$/i, '').replace(/\s*(vevo|official|oficial)$/i, '').trim();
    return {
      title: r.title,
      lines: r.items.map((v) => (/\s[-–—]\s/.test(v.title) || !chan(v.artist) ? v.title : `${chan(v.artist)} - ${v.title}`)),
    };
  },
};
