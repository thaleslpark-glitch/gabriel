/* Titã 2045: jogo sem internet.
   Abre sempre da cópia guardada. Depois de carregada, a página pede para conferir: se algum arquivo mudou,
   todos os que mudaram são trocados juntos e a página avisa. Assim uma versão nunca se mistura com a outra. */
const PREFIXO = 'tita-', CACHE = PREFIXO + 'v1';
const PAGINA = new URL('./', self.registration.scope).href;
const ARQUIVOS = ['./', 'partida.js', 'celular.js', 'celular.css', 'manifest.webmanifest', 'js/dados.js', 'js/mapa.js', 'js/jogo.js', 'js/ia.js', 'js/render.js', 'js/ui.js',
  'sprites/atlas.js', 'sprites/atlas.png', 'icones/tita-192.png', 'icones/tita-512.png'].map(a => new URL(a, PAGINA).href);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // só os caches deste jogo: o domínio github.io é dividido com os outros apps
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIXO) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const marca = r => r && (r.headers.get('etag') || r.headers.get('last-modified'));

async function confere(aba) {
  const c = await caches.open(CACHE);
  const novas = await Promise.all(ARQUIVOS.map(async a => {
    const r = await fetch(a, { cache: 'no-cache' });
    if (!r.ok) throw new Error(a);
    return marca(r) === marca(await c.match(a)) ? null : [a, r, await r.clone().arrayBuffer()];   // baixa inteiro antes de trocar qualquer um
  }));
  const mudou = novas.filter(Boolean);
  if (!mudou.length) return;
  await Promise.all(mudou.map(([a, r]) => c.put(a, r)));
  aba.postMessage('tita-versao-nova');
}

self.addEventListener('message', e => {
  if (e.data === 'tita-confere' && e.source) e.waitUntil(confere(e.source).catch(() => {}));   // sem internet: fica com a cópia
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || !u.href.startsWith(PAGINA)) return;
  const chave = r.mode === 'navigate' ? PAGINA : u.origin + u.pathname;
  e.respondWith(caches.open(CACHE).then(c => c.match(chave)).then(g => g || fetch(r)));
});
