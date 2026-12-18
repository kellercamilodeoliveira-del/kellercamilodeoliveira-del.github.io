const VERSAO='agenda-v1';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(VERSAO).then(c=>c.addAll(['./','index.html','manifest.json','icone-192.png'])).catch(()=>{}))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('agenda-')&&n!==VERSAO).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(VERSAO).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)))});
