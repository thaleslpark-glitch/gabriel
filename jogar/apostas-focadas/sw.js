/* Apostas Focadas: abre sem internet.
   Com internet, vale sempre o que está no site; a cópia guardada só entra se a rede falhar ou demorar mais de 3 s.
   A chamada para a The Odds API (que leva a chave) é de outro endereço: não passa por aqui e nunca é guardada. */
const PREFIXO = 'focadas-', CACHE = PREFIXO + 'v1', FONTES = PREFIXO + 'fontes', ESPERA = 3000;
const PAGINA = new URL('./', self.registration.scope).href;
const ARQUIVOS = [PAGINA, 'estilo.css', 'celular.css', 'motor.js', 'app.js', 'celular.js', 'manifest.webmanifest', 'icones/focadas-192.png', 'icones/focadas-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // só os caches deste app: o domínio github.io é dividido com os outros
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIXO) && k !== CACHE && k !== FONTES).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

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
  const chave = r.mode === 'navigate' ? PAGINA : u.origin + u.pathname;   // sem o ?v= e sem o ?aba=
  const rede = fetch(r, { cache: 'no-cache' }).then(async n => {
    if (n.ok) await (await caches.open(CACHE)).put(chave, n.clone());
    return n;
  });
  e.waitUntil(rede.catch(() => {}));
  e.respondWith((async () => {
    const demora = new Promise(ok => setTimeout(ok, ESPERA));
    const n = await Promise.race([rede.catch(() => null), demora]);
    if (n && n.ok) return n;
    return (await (await caches.open(CACHE)).match(chave)) || n || rede;
  })());
});
