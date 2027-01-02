// L'app s'ouvre toujours depuis la copie du téléphone. Une nouvelle version est téléchargée en entier avant de remplacer l'ancienne.
const VERSION = 'f3f7ba04b64e'; // remplacé par outils/publier.mjs
const CACHE = `brevet-app-${VERSION}`;
const BASE = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'data/programme.json',
  'js/app.js', 'js/stockage.js', 'js/correction.js', 'js/generateurs.js', 'js/figures.js', 'js/voix.js', 'js/coffre.js', 'js/recompenses.js',
  'icons/icone-192.png', 'icons/icone-512.png'];

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const telecharger = async (u, essais = 4) => {
    try {
      const r = await fetch(`${u}?v=${VERSION}`, { cache: 'no-cache' });
      if (!r.ok) throw new Error(u);
      return [u, new Response(await r.blob(), { headers: r.headers })];
    } catch (err) {
      if (essais <= 1) throw err;
      await new Promise((ok) => setTimeout(ok, 1500));
      return telecharger(u, essais - 1);
    }
  };
  const fichiers = await Promise.all(BASE.map((u) => telecharger(u)));
  const c = await caches.open(CACHE);
  await Promise.all(fichiers.map(([u, r]) => c.put(u, r)));
})()));
self.addEventListener('message', (e) => { if (e.data === 'activer') self.skipWaiting(); });
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('brevet-app-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
