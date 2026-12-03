/* AK TRAVEL — Service Worker
   بيخلّي الصفحة تفتح حتى لو النت فاصل (ريفريش) عشان تظهر الشاشة الترفيهية
   وعشان التسجيلات تتحفظ وتتبعت لما النت يرجع. */
const VERSION = 'ak-v6';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const CDN_HOSTS = ['cdn.tailwindcss.com', 'cdn.jsdelivr.net', 'unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const CDN_PRECACHE = [
  { url: 'https://cdn.tailwindcss.com', mode: 'no-cors' },
  { url: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm', mode: 'cors' },
  { url: 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap', mode: 'no-cors' }
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await Promise.all(SHELL.map((u) => cache.add(u).catch(() => {})));
    await Promise.all(CDN_PRECACHE.map(async (c) => {
      try { await cache.put(c.url, await fetch(new Request(c.url, { mode: c.mode }))); } catch (e) {}
    }));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

// الصفحة نفسها: الشبكة الأول (لو ردّت في 4 ثواني) وإلا من الكاش
async function navigate(req) {
  const cache = await caches.open(VERSION);
  try {
    const res = await withTimeout(fetch(req), 4000);
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  } catch (e) {
    return (await cache.match(req, { ignoreSearch: true })) ||
           (await cache.match('index.html')) ||
           (await cache.match('./')) ||
           new Response('offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}

// باقي الملفات: من الكاش فورًا وتتحدّث في الخلفية
async function staleWhileRevalidate(req) {
  const cache = await caches.open(VERSION);
  const cached = await cache.match(req);
  const refresh = fetch(req).then((res) => {
    if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
    return res;
  }).catch(() => null);
  return cached || (await refresh) || new Response('', { status: 504 });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('supabase.co')) return;   // البيانات واللحظي: دايمًا على الشبكة مباشرة
  if (req.mode === 'navigate') { event.respondWith(navigate(req)); return; }
  if (url.origin === self.location.origin || CDN_HOSTS.includes(url.hostname)) {
    event.respondWith(staleWhileRevalidate(req));
  }
});
