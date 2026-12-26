// Minhas semijoias: abre sem internet depois de aberto uma vez. Subir a VERSAO a cada publicação.
const PREFIXO='semijoias-',VERSAO=PREFIXO+'v3',LEITOR=PREFIXO+'leitor-1';
const ARQUIVOS=['./','./index.html','./base.js','./manifest.json','./xlsx.full.min.js','./icone-180.png','./icone-192.png','./icone-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSAO).then(c=>c.addAll(ARQUIVOS.map(a=>new Request(a,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(PREFIXO)&&k!==VERSAO&&k!==LEITOR)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
  const req=e.request,u=new URL(req.url);if(req.method!=='GET'||u.origin!==location.origin)return;
  if(u.pathname.includes('/leitor/')){e.respondWith(caches.open(LEITOR).then(async c=>{const r=await c.match(req);if(r)return r;const n=await fetch(req);if(n.ok)c.put(req,n.clone());return n}));return}
  e.respondWith(fetch(req,{cache:'no-cache'}).then(r=>{if(r.ok){const cp=r.clone();caches.open(VERSAO).then(c=>c.put(req.mode==='navigate'?'./index.html':req,cp))}return r}).catch(()=>caches.match(req.mode==='navigate'?'./index.html':req)));
});
