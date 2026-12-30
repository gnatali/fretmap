// Service worker (spec §7, « Installation ») : l'application s'ouvre sans réseau. `plugin.ts` remplace les deux
// constantes au build et écrit le résultat dans `dist/sw.js`.
const VERSION = '__VERSION__';
const FICHIERS = ['__FICHIERS__'];

// Les caches sont communs à tout le domaine : ne toucher qu'à ceux de l'application.
const PREFIXE = 'fretmap-app-';
const CACHE = PREFIXE + VERSION;
const ATTENTE_RESEAU_MS = 3000;

const PAGE = self.registration.scope;
const ADRESSES = new Set(FICHIERS.map((f) => new URL(f, PAGE).href));

self.addEventListener('install', (e) => {
  // `reload` : sans passer par le cache HTTP, qui peut encore tenir la version précédente.
  const requetes = [PAGE, ...ADRESSES].map((url) => new Request(url, { cache: 'reload' }));
  e.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(requetes)));
});

// Une nouvelle version ne s'active que lorsque plus aucune page n'utilise l'ancienne : pas de skipWaiting, une
// partie en cours garde ses fichiers.
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((noms) =>
        Promise.all(noms.filter((n) => n.startsWith(PREFIXE) && n !== CACHE).map((n) => caches.delete(n))),
      ),
  );
});

async function enCache(url) {
  return (await caches.open(CACHE)).match(url, { ignoreVary: true });
}

/** Page : le réseau d'abord, pour avoir la dernière version ; le cache s'il échoue ou tarde. */
async function page(requete) {
  const reseau = fetch(requete);
  const attente = new Promise((_, rejeter) =>
    setTimeout(() => rejeter(new Error('réseau trop lent')), ATTENTE_RESEAU_MS),
  );
  try {
    const reponse = await Promise.race([reseau, attente]);
    return reponse.ok ? reponse : ((await enCache(PAGE)) ?? reponse);
  } catch {
    return (await enCache(PAGE)) ?? reseau;
  }
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  url.search = '';
  url.hash = '';
  // Le reste (les POC publiés sous l'application, /poc/ par exemple) passe par le réseau comme sans service worker.
  if (e.request.mode === 'navigate') {
    if (url.href === PAGE || url.href === `${PAGE}index.html`) e.respondWith(page(e.request));
  } else if (ADRESSES.has(url.href)) {
    e.respondWith(enCache(url.href).then((reponse) => reponse ?? fetch(e.request)));
  }
});
