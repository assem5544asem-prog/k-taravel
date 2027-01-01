const CACHE='ak-student-v4';
const QR='https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
const FILES=['student.html','student.webmanifest','student-192.png','student-512.png',QR];
self.addEventListener('install',e=>e.waitUntil(
 caches.open(CACHE).then(c=>Promise.all(FILES.map(f=>c.add(new Request(f,{cache:'reload'}))))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys()
 .then(keys=>Promise.all(keys.filter(k=>k.startsWith('ak-student-')&&k!==CACHE||k==='student-v2').map(k=>caches.delete(k))))
 .then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const q=e.request,u=new URL(q.url);
 const asset=u.origin===location.origin||q.url===QR||u.hostname.startsWith('fonts.');
 if(q.method!=='GET'||!asset)return;
 // الصفحة نفسها: الجديدة من النت الأول، ولو مفيش نت أو بطيء (4 ثواني) المحفوظة
 if(q.mode==='navigate'){
  const net=fetch(q.url,{cache:'no-store'}).then(async r=>{
   if(r.ok&&!r.redirected){const copy=r.clone();await (await caches.open(CACHE)).put(q.url.split('?')[0],copy)}
   return r;
  });
  e.waitUntil(net.catch(()=>{}));
  e.respondWith(caches.open(CACHE).then(c=>c.match(q,{ignoreSearch:true,ignoreVary:true})).then(hit=>{
   if(!hit)return net;
   const slow=new Promise(res=>setTimeout(()=>res(hit),4000));
   return Promise.race([net.then(r=>r.ok?r:hit,()=>hit),slow]);
  }));
  return;
 }
 // الصور والخطوط والمكتبة: المحفوظ يفتح فورًا، والجديد يتنزل في الخلفية للمرة الجاية
 const net=fetch(q).then(async r=>{if(r.ok||r.type==='opaque'){const copy=r.clone();await (await caches.open(CACHE)).put(q,copy)}return r});
 e.waitUntil(net.catch(()=>{}));
 e.respondWith(caches.open(CACHE).then(c=>c.match(q,{ignoreVary:true})).then(hit=>hit||net));
});
