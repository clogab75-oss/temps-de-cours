// Service worker : l'appli s'ouvre aussi sans réseau (cache mis à jour à chaque visite).
const V="edt-v1",FILES=["./","index.html","extras.css","extras.js","extras2.css","extras2.js","manifest.webmanifest","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>Promise.all(FILES.map(u=>c.add(u).catch(()=>0)))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener("fetch",e=>{
 if(e.request.method!=="GET")return;
 e.respondWith(caches.open(V).then(async c=>{
  const hit=await c.match(e.request);
  const net=fetch(e.request).then(r=>{if(r.ok||r.type==="opaque")c.put(e.request,r.clone());return r}).catch(()=>hit||Response.error());
  return hit||net;
 }));
});
