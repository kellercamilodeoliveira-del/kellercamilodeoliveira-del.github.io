/* Minhas semijoias: guarda tudo no próprio aparelho e lê a etiqueta sem internet de terceiros.
   Expõe a mesma interface usada pelo index.html (claude.use). Não mudar o nome do banco. */
{
const abrirBanco=()=>new Promise((res,rej)=>{const r=indexedDB.open('minhas-semijoias',1);r.onupgradeneeded=()=>{r.result.createObjectStore('docs');r.result.createObjectStore('fotos')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);r.onblocked=()=>rej(new Error('bloqueado'))});
let banco,mem=new Map();const urls=new Map(),ouv=new Set();
const tx=(loja,modo,f)=>new Promise((res,rej)=>{const t=banco.transaction(loja,modo),q=f(t.objectStore(loja));t.oncomplete=()=>res(q?.result);t.onerror=t.onabort=()=>rej(t.error?.name==='QuotaExceededError'?{code:'quota_exceeded'}:t.error)});
const ler=loja=>new Promise((res,rej)=>{const m=new Map(),c=banco.transaction(loja).objectStore(loja).openCursor();c.onsuccess=()=>{const k=c.result;if(!k)return res(m);m.set(k.key,k.value);k.continue()};c.onerror=()=>rej(c.error)});
const poeUrl=(id,v)=>{if(urls.has(id))URL.revokeObjectURL(urls.get(id));urls.set(id,URL.createObjectURL(new Blob([v.buf],{type:v.type})))};
const inicio=(async()=>{banco=await abrirBanco();mem=await ler('docs');for(const [k,v] of await ler('fotos'))poeUrl(k,v);try{await navigator.storage?.persist?.()}catch{}return true})();
const avisa=()=>ouv.forEach(f=>f()),meta={fromCache:false,hasPendingWrites:false};
const snap=p=>({id:p.split('/').pop(),exists:mem.has(p),data:()=>mem.get(p),metadata:meta});
const grava=async(p,d)=>{await tx('docs','readwrite',s=>s.put(d,p));mem.set(p,d);avisa()};
const escuta=g=>{ouv.add(g);queueMicrotask(g);return()=>ouv.delete(g)};
const db={
  doc:p=>({set:d=>grava(p,{...d}),update:async d=>{if(!mem.has(p))throw {code:'invalid_argument'};await grava(p,{...mem.get(p),...d})},
    delete:async()=>{const f=mem.get(p)?.foto;await tx('docs','readwrite',s=>s.delete(p));mem.delete(p);if(f)await tx('fotos','readwrite',s=>s.delete(f)).catch(()=>{});avisa()},onSnapshot:f=>escuta(()=>f(snap(p)))}),
  collection:c=>({onSnapshot:f=>escuta(()=>f({docs:[...mem.keys()].filter(k=>k.startsWith(c+'/')).map(snap),metadata:meta}))})
};
const assets={async upload(b){const id=crypto.randomUUID(),v={buf:await b.arrayBuffer(),type:b.type||'image/jpeg'};await tx('fotos','readwrite',s=>s.put(v,id));poeUrl(id,v);return {id}}};
async function salvarArquivo({filename,data}){
  const f=new File([data],filename,{type:data.type});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')throw {code:'declined'}}}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}

/* leitura da etiqueta no aparelho */
const pasta=new URL('leitor/',document.baseURI).href;let motor;
const script=s=>new Promise((r,j)=>{const e=document.createElement('script');e.src=s;e.onload=r;e.onerror=()=>{e.remove();j(new Error(s))};document.head.append(e)});
const ligar=()=>motor??=(async()=>{if(!self.Tesseract)await script(pasta+'tesseract.min.js');return Tesseract.createWorker('eng',1,{workerPath:pasta+'worker.min.js',corePath:pasta.slice(0,-1),langPath:pasta.slice(0,-1),gzip:true,workerBlobURL:false})})().catch(e=>{motor=null;throw e});
async function tela(f,max,corte){
  let im,u;try{im=await createImageBitmap(f,{imageOrientation:'from-image'})}catch{u=URL.createObjectURL(f);im=new Image();im.src=u;await im.decode()}
  const [x,y,w,h]=corte?[corte[0]*im.width,corte[1]*im.height,corte[2]*im.width,corte[3]*im.height]:[0,0,im.width,im.height];
  const e=Math.min(max/Math.max(w,h),corte?4:2),c=document.createElement('canvas');c.width=Math.round(w*e);c.height=Math.round(h*e);
  const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,x,y,w,h,0,0,c.width,c.height);if(u)URL.revokeObjectURL(u);im.close?.();return c;
}
const COD=/(?:^|[^A-Z0-9])([A-Z]{2,4})\s?[-–—_]\s?([0-9OQIl]{2,7})(?![0-9A-Z])/g;
const cods=t=>[...t.toUpperCase().matchAll(COD)].map(m=>m[1]+'-'+m[2].replace(/[OQ]/g,'0').replace(/[IL]/g,'1'));
const valor=t=>{const m=t.match(/R\s?[$S5]\s*(\d{1,3}(?:[ .]?\d{3})*|\d+)\s?[,.]\s?(\d{2})(?!\d)/i);return m?Number(m[1].replace(/[ .]/g,'')+'.'+m[2]):null};
const TIPO={BR:'Brinco',AN:'Anel',CO:'Colar',CL:'Colar',PU:'Pulseira',PL:'Pulseira',CJ:'Conjunto',TO:'Tornozeleira',PI:'Piercing',PG:'Pingente'};
const item=(codigo,preco,duvida)=>{const t=TIPO[codigo.split('-')[0]]||'';return {codigo,nome:t,tipo:t,preco,qtd:null,duvida}};
async function lerEtiqueta(f){
  const w=await ligar(),passa=async(c,psm)=>{await w.setParameters({tessedit_pageseg_mode:psm});return (await w.recognize(c)).data};
  for(const [max,psm] of [[2200,'11'],[1500,'3'],[3000,'11']]){
    const c=await tela(f,max),d=await passa(c,psm),todos=[...new Set(cods(d.text))];
    if(!todos.length)continue;
    if(todos.length>1){const it=[];for(const l of d.lines||[])for(const k of cods(l.text))if(!it.some(i=>i.codigo===k))it.push(item(k,valor(l.text),true));if(it.length>1)return {lista:true,itens:it}}
    /* segunda leitura, só do adesivo, para conferir */
    const cod=todos[0],lin=(d.lines||[]).find(l=>cods(l.text).includes(cod)),pal=lin&&((lin.words||[]).find(p=>cods(p.text).includes(cod))||lin);let t2='';
    if(pal){const b=pal.bbox,h=b.y1-b.y0,L=b.x1-b.x0,x0=Math.max(0,b.x0-L*.3),y0=Math.max(0,b.y0-h*1.2),x1=Math.min(c.width,b.x1+L*1.7),y1=Math.min(c.height,b.y1+h*3.2);
      t2=(await passa(await tela(f,1100,[x0/c.width,y0/c.height,(x1-x0)/c.width,(y1-y0)/c.height]),'6')).text}
    const c2=cods(t2)[0],p1=valor(d.text),p2=valor(t2);
    return {lista:false,itens:[item(c2||cod,p2??p1,!c2||c2!==cod||(p1!=null&&p2!=null&&p1!==p2)||(p1??p2)==null)]};
  }
  return {itens:[]};
}
const sample=()=>{};sample.limits=async()=>({images:{}});
sample.json=async(_,o)=>{try{return await lerEtiqueta(o.orig||o.images[0])}catch(e){console.error(e);throw {code:'upstream_error'}}};

/* cópia de segurança */
const b64=v=>{let s='';const a=new Uint8Array(v);for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(s)};
self.copia={
  async fazer(){const fotos={};for(const [k,v] of await ler('fotos'))fotos[k]={t:v.type,d:b64(v.buf)};
    const d=new Date(),n=[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
    await salvarArquivo({filename:`copia-semijoias-${n}.json`,data:new Blob([JSON.stringify({app:'minhas-semijoias',v:1,docs:[...mem],fotos})],{type:'application/json'})});localStorage.setItem('semijoias.copia',String(Date.now()))},
  async voltar(f){const j=JSON.parse(await f.text());if(j?.app!=='minhas-semijoias'||!Array.isArray(j.docs))throw new Error('formato');
    const docs=j.docs.filter(x=>Array.isArray(x)&&/^(pecas|movimentos|config)\/[\w-]+$/.test(x[0])&&x[1]&&typeof x[1]==='object');
    const fs=Object.entries(j.fotos||{}).filter(([k,v])=>/^[\w-]+$/.test(k)&&/^image\//.test(v?.t)).map(([k,v])=>[k,{type:v.t,buf:Uint8Array.from(atob(v.d),c=>c.charCodeAt(0)).buffer}]);
    await tx('fotos','readwrite',s=>{for(const [k,v] of fs)s.put(v,k)});await tx('docs','readwrite',s=>{for(const [k,v] of docs)s.put(v,k)});
    fs.forEach(([k,v])=>poeUrl(k,v));docs.forEach(([k,v])=>mem.set(k,v));avisa();return docs.filter(d=>d[0].startsWith('pecas/')).length},
  ultima:()=>Number(localStorage.getItem('semijoias.copia'))||0
};
self.fotoUrl=id=>urls.get(id)||'';
self.claude={use:async n=>{try{await inicio}catch(e){console.error(e);return null}return {db,assets,downloads:{save:salvarArquivo},sample}[n]||null}};
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
