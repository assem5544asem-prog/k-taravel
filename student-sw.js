const CACHE='ak-student-v3';
const QR='https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
const FILES=['student.html','student.webmanifest','student-192.png','student-512.png',QR];
self.addEventListener('install',e=>e.waitUntil(
 caches.open(CACHE).then(c=>Promise.all(FILES.map(f=>c.add(new Request(f,{cache:'reload'}))))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.delete('ak-student-v2').then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const q=e.request,u=new URL(q.url);
 const asset=u.origin===location.origin||q.url===QR||u.hostname.startsWith('fonts.');
 if(q.method!=='GET'||!asset)return;
 // النسخة المحفوظة تفتح فورًا، والجديدة تتنزل في الخلفية للمرة الجاية
 const net=fetch(q).then(async r=>{if(r.ok||r.type==='opaque'){const copy=r.clone();await (await caches.open(CACHE)).put(q,copy)}return r});
 e.waitUntil(net.catch(()=>{}));
 e.respondWith(caches.open(CACHE).then(c=>c.match(q,{ignoreSearch:q.mode==='navigate',ignoreVary:true})).then(hit=>hit||net));
});
