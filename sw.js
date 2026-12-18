/* Passe-passe — cache hors ligne (généré par tools/build.js) */
const V = 'pp-518bc096b9';
const FILES = ["./","css/app.css","data/mots.js","data/questions.js","data/savoir.js","fonts/bricolage-grotesque-latin-500-normal.woff2","fonts/bricolage-grotesque-latin-700-normal.woff2","fonts/bricolage-grotesque-latin-800-normal.woff2","fonts/dm-sans-latin-400-normal.woff2","fonts/dm-sans-latin-500-normal.woff2","fonts/dm-sans-latin-700-normal.woff2","img/apple-touch-icon.png","img/icon-192.png","img/icon-512.png","index.html","js/core.js","js/games/01-imposteur.js","js/games/02-devine.js","js/games/03-bombe.js","js/games/04-quidenous.js","js/games/05-actionverite.js","js/games/06-dessin.js","js/games/07-loupgarou.js","js/games/08-grin.js","js/games/09-motinterdit.js","js/games/10-mime.js","js/games/11-chacun.js","js/games/12-proverbe.js","js/games/13-juge.js","js/games/14-espions.js","js/games/15-reflexe.js","js/games/16-fauxtemoin.js","js/games/17-ludo.js","js/icons.js","manifest.webmanifest","sounds/bad.mp3","sounds/bell.mp3","sounds/bip.mp3","sounds/bombe.mp3","sounds/boom.mp3","sounds/day.mp3","sounds/end.mp3","sounds/good.mp3","sounds/loup.mp3","sounds/roll.mp3","sounds/skip.mp3","sounds/start.mp3","sounds/tap.mp3","sounds/tick.mp3","sounds/win.mp3"];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
