// Migrations-Service-Worker für bestehende Nutzer auf Scope /:
// Löscht alte 'dartscorer-*'-Caches (lässt 'dartvader-play-*' unberührt) und meldet sich danach ab.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k.startsWith('dartscorer-'))
          .map((k) => caches.delete(k))
      ))
      .then(() => self.registration.unregister())
  );
});
