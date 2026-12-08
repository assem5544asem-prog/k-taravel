self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.includes('student'))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open('ak-student').then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request)));
});
