// Offline-Cache für die App unter /play/: startet ohne Internet, Updates werden im Hintergrund geladen.
const CACHE = 'dartvader-play-v648';
const ASSETS = [
  '/play/', '/play/index.html', '/play/manifest.webmanifest',
  '/dartvader-180.png', '/dartvader-512.png', '/dartvader.svg', '/favicon.ico',
  '/css/tokens.css', '/css/base.css', '/css/screens.css',
  '/fonts/league-gothic.woff2', '/fonts/cinzel.woff2', '/fonts/fell.woff2', '/fonts/fell-i.woff2',
  '/fonts/bodoni-moda.woff2', '/fonts/playfair.woff2',
  '/shared/bots.js', '/shared/checkout.js', '/shared/dartspec.js', '/shared/legal-data.js', '/shared/limits.js', '/shared/site-i18n.js', '/shared/stats.js',
  '/js/api.js', '/js/board-geometry.js', '/js/bot-ctrl.js', '/js/botsim.js', '/js/bruch.js', '/js/bulloff.js',
  '/js/calib-refine.js', '/js/calibration.js', '/js/caller-worklet.js', '/js/caller.js', '/js/cam-lazy.js', '/js/camera-link.js', '/js/camera.js', '/js/camfuse.js',
  '/js/cricket.js', '/js/dartscan.js', '/js/demo.js', '/js/demofriends.js',
  '/js/detect-core.js', '/js/detector-worker.js', '/js/detector.js', '/js/engines.js', '/js/errlog.js', '/js/filehint.js',
  '/js/football.js', '/js/games.js', '/js/gestures.js', '/js/history.js', '/js/homography.js', '/js/i18n.js',
  '/js/insights.js', '/js/intro-config.js', '/js/intro.js', '/js/killer.js', '/js/legal-data.js',
  '/js/main.js', '/js/match.js', '/js/matchdb.js', '/js/morph.js', '/js/online.js', '/js/party.js', '/js/partygames.js', '/js/scram.js',
  '/js/shutbox.js', '/js/situations.js', '/js/store.js', '/js/sync.js',
  '/js/tictactoe.js', '/js/tour.js', '/js/tourney.js', '/js/voice.js', '/js/x01.js',
  '/js/ui/aimboard.js', '/js/ui/animpause.js', '/js/ui/auth.js', '/js/ui/avatar.js', '/js/ui/board.js',
  '/js/ui/bruch.js', '/js/ui/bulloff-view.js', '/js/ui/caller.js', '/js/ui/camsetup.js', '/js/ui/camstation.js', '/js/ui/camview.js',
  '/js/ui/charts.js', '/js/ui/common.js', '/js/ui/dartart.js', '/js/ui/dblspot.js', '/js/ui/friends.js',
  '/js/ui/game.js', '/js/ui/history.js', '/js/ui/html.js',
  '/js/ui/legal.js', '/js/ui/legdetail.js', '/js/ui/matchview.js', '/js/ui/metal501.js', '/js/ui/partybrowse.js',
  '/js/ui/play.js', '/js/ui/result.js', '/js/ui/reveal.js', '/js/ui/setup.js', '/js/ui/sharecard.js', '/js/ui/sheets.js',
  '/js/ui/stats-extra.js', '/js/ui/stats-view.js', '/js/ui/svg.js', '/js/ui/titanart.js', '/js/ui/tourney.js', '/js/ui/versus.js', '/js/ui/wheel.js',
  '/bots/bilder.json',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k !== CACHE && (k.startsWith('dartvader-play-') || k.startsWith('dartscorer-')))
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // Server-Daten (Konto, Freunde, Sync) und Website-Pfade nie aus dem App-Cache bedienen
  if (url.pathname.includes('/api/') || url.pathname.endsWith('/healthz')) return;
  if (url.pathname === '/' || url.pathname === '/index.html' || url.pathname.startsWith('/site/')) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(e.request, { ignoreSearch: true });
      const network = fetch(e.request)
        .then((res) => { if (res.ok) cache.put(e.request, res.clone()); return res; })
        .catch(() => cached || (e.request.mode === 'navigate' ? cache.match('/play/', { ignoreSearch: true }) : undefined));
      return cached || network;
    })
  );
});
