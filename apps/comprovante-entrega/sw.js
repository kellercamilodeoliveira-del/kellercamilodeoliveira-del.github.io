// Comprovante de Entrega: abre sem internet depois de aberto uma vez
const PREFIXO='comprovante-';
const VERSAO=PREFIXO+'v1';
const ARQUIVOS=['./','./index.html','./manifest.json','./jspdf.umd.min.js','./icone-180.png','./icone-192.png','./icone-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSAO).then(c=>c.addAll(ARQUIVOS)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(PREFIXO)&&k!==VERSAO)await caches.delete(k);await self.clients.claim();})());});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  if(req.mode==='navigate'){e.respondWith(fetch(req).then(r=>{const cp=r.clone();caches.open(VERSAO).then(c=>c.put('./index.html',cp));return r;}).catch(()=>caches.match('./index.html')));return;}
  if(new URL(req.url).origin!==location.origin)return;
  e.respondWith(caches.match(req).then(r=>r||fetch(req)));
});
