const API = 'https://script.google.com/macros/s/AKfycbw9D9MOlBRiq8hov4oxbmunpx-zOzKCYr6vl9T1QxPNtICgbTCkSB7a-RckVus7lC4Chw/exec';
const CACHE = 'franks-lab-1';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png'];

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await clients.claim();
})()));

// The newest page when online, the saved one when offline. Lab data is never stored here.
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith((async () => {
    try {
      const res = await fetch(e.request);
      if (res.ok) (await caches.open(CACHE)).put('./', res.clone());
      return res;
    } catch (err) { return (await caches.match('./')) || Response.error(); }
  })());
});

self.addEventListener('push', e => e.waitUntil((async () => {
  let n = { title: 'Franks lab', body: 'There is something new in the app.', tab: 'feed' };
  try {
    const sub = await self.registration.pushManager.getSubscription();
    const res = await fetch(API, { method: 'POST', credentials: 'omit', signal: AbortSignal.timeout(12000),
      body: JSON.stringify({ action: 'notice', payload: { endpoint: sub.endpoint } }) });
    const r = await res.json();
    if (r.ok && r.notice) n = r.notice;
  } catch (err) {}
  await self.registration.showNotification(n.title, { body: n.body, icon: 'icon-192.png', badge: 'badge.png', data: { tab: n.tab } });
})()));

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const tab = e.notification.data.tab;
  e.waitUntil((async () => {
    const open = (await clients.matchAll({ type: 'window' }))[0];
    if (open) { await open.focus(); open.postMessage({ tab }); } else await clients.openWindow('./#' + tab);
  })());
});
