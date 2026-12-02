// Remplace l'ancien service worker de Revisio (avant son déménagement vers /revisio/ à la racine du domaine) :
// vide uniquement les caches de Revisio, se désinscrit et recharge les onglets, qui suivent la redirection.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.includes('/M-n-lik-BIBLE/revisio/')).map((k) => caches.delete(k)));
      await self.registration.unregister();
      const tabs = await self.clients.matchAll({ type: 'window' });
      tabs.forEach((c) => c.navigate(c.url));
    })(),
  );
});
