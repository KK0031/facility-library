// sw.js — Service Worker สำหรับ PWA
// Cache ไฟล์หลักไว้ offline ได้

const CACHE_NAME = 'facility-lib-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon192.png',
  '/icons/icon512.png',
];

// ติดตั้ง: cache assets หลัก
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// Activate: ลบ cache เก่า
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch: ใช้ network-first สำหรับ Sheets API, cache-first สำหรับ assets
self.addEventListener('fetch', e => {
  // Sheets API → network เสมอ
  if (e.request.url.includes('sheets.googleapis.com')) {
    e.respondWith(fetch(e.request).catch(() => new Response('[]')));
    return;
  }

  // Assets → cache first
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(res => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        }
        return res;
      });
    })
  );
});
