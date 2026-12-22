/* Frente de Batalha: jogo sem internet.
   Abre da cópia guardada e confere no fundo se mudou; se mudou, guarda a nova e avisa a página. */
const PREFIXO = 'frente-', CACHE = PREFIXO + 'v1', FONTES = PREFIXO + 'fontes';
const PAGINA = new URL('./', self.registration.scope).href;
const ARQUIVOS = [PAGINA, 'celular.js', 'manifest.webmanifest', 'icones/frente-192.png', 'icones/frente-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // só os caches deste jogo: o domínio github.io é dividido com os outros apps
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIXO) && k !== CACHE && k !== FONTES).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const marca = r => r && (r.headers.get('etag') || r.headers.get('last-modified'));

async function atualiza(chave, velha, aba) {
  const nova = await fetch(chave, { cache: 'no-cache' });
  if (!nova.ok) return;
  const mudou = velha && marca(nova) !== marca(velha);
  if (velha && !mudou) return;
  await (await caches.open(CACHE)).put(chave, nova);
  if (!mudou) return;
  // o jogo é pequeno: a versão nova pode chegar antes de a página existir, e o aviso se perderia
  for (let i = 0; aba && i < 20 && !(await self.clients.get(aba)); i++) await new Promise(ok => setTimeout(ok, 500));
  for (const c of await self.clients.matchAll({ includeUncontrolled: true })) if (c.url.startsWith(PAGINA)) c.postMessage('frente-versao-nova');
}

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTES).then(async c => {
      const g = await c.match(r); if (g) return g;
      const n = await fetch(r); if (n.ok || n.type === 'opaque') e.waitUntil(c.put(r, n.clone())); return n;
    }));
    return;
  }
  if (!u.href.startsWith(PAGINA)) return;
  const chave = r.mode === 'navigate' ? PAGINA : u.origin + u.pathname;
  e.respondWith((async () => {
    const g = await (await caches.open(CACHE)).match(chave);
    if (!g) return fetch(r);
    e.waitUntil(atualiza(chave, g.clone(), e.resultingClientId).catch(() => {}));
    return g;
  })());
});
