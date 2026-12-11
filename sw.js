/* 9raSmart admin PWA service worker */
const CACHE='9ra-admin-v2';
const SHELL=['./6-admin.html','./6-admin-i18n.js','./6-admin-icon-180.png','./6-admin-icon-192.png','./6-admin-icon-512.png','./3-owl192.png','./admin.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin!==self.location.origin)return;
  if(r.mode==='navigate'){
    e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));return res})
      .catch(()=>caches.match('./6-admin.html')));
    return;
  }
  e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));return res}).catch(()=>hit)));
});
self.addEventListener('message',e=>{if(e.data==='skipWaiting')self.skipWaiting()});
