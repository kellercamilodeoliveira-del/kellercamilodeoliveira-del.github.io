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
const COD=/(?:^|[^A-Z0-9])([A-Z]{2,4})\s?[-–—_]\s?(T[RP]|[A-HJ-NP-Z]{2})?\s?([0-9OQIL]{2,7})(?![0-9A-Z])/g;
const cods=t=>[...t.toUpperCase().matchAll(COD)].map(m=>m[1].replace(/^[8B]R+$/,'BR')+'-'+(m[2]||'').replace('TP','TR')+m[3].replace(/[OQ]/g,'0').replace(/[IL]/g,'1'));
const valor=t=>{const m=t.match(/R\s?[$S5]\s*(\d{1,3}(?:[ .]?\d{3})*|\d+)\s?[,.]\s?(\d{2})(?!\d)/i);return m?Number(m[1].replace(/[ .]/g,'')+'.'+m[2]):null};
const TIPO={BR:'Brinco',AN:'Anel',CO:'Colar',CL:'Colar',PU:'Pulseira',PL:'Pulseira',CJ:'Conjunto',TO:'Tornozeleira',PI:'Piercing',PG:'Pingente'};
const item=(codigo,preco,duvida)=>{const t=TIPO[codigo.split('-')[0]]||'';return {codigo,nome:t==='Brinco'&&/-TR/.test(codigo)?'Trio de brincos':t,tipo:t,preco,qtd:null,duvida}};
/* inclinação do adesivo pela borda de cima */
function inclina(fila,z,W,x0,x1){
  const n=x1-x0+1,topo=new Int32Array(n).fill(1e9);for(let i=0;i<z;i++){const x=fila[i]%W-x0,y=(fila[i]-fila[i]%W)/W;if(y<topo[x])topo[x]=y}
  const inc=[];const a=Math.round(n*.15),e=Math.round(n*.85),d=Math.max(4,Math.round(n*.3));for(let x=a;x+d<e;x++)if(topo[x]<1e9&&topo[x+d]<1e9)inc.push((topo[x+d]-topo[x])/d);
  if(!inc.length)return 0;inc.sort((p,q)=>p-q);const g=Math.atan(inc[inc.length>>1])*180/Math.PI;return Math.abs(g)<25?g:0;
}
/* acha o adesivo: mancha clara, sem cor, cercada pelo azul-escuro do cartão (a toalha de fundo atrapalha a leitura) */
async function acharAdesivo(f){
  const c=await tela(f,800),W=c.width,H=c.height,d=c.getContext('2d').getImageData(0,0,W,H).data,claro=new Uint8Array(W*H),azul=new Uint8Array(W*H);
  for(let i=0,p=0;p<W*H;i+=4,p++){const r=d[i],g=d[i+1],b=d[i+2],M=Math.max(r,g,b),m=Math.min(r,g,b);if(m>125&&(M-m<M*.12||(b>=r&&M-m<M*.32)))claro[p]=1;else if(M<165&&b>=r*1.1&&b>=g-4)azul[p]=1}
  const fila=new Int32Array(W*H),cand=[];
  for(let s=0;s<W*H;s++){if(claro[s]!==1)continue;let a=0,z=0,x0=W,x1=0,y0=H,y1=0;fila[z++]=s;claro[s]=2;
    while(a<z){const p=fila[a++],x=p%W,y=(p-x)/W;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      if(x&&claro[p-1]===1){claro[p-1]=2;fila[z++]=p-1}if(x<W-1&&claro[p+1]===1){claro[p+1]=2;fila[z++]=p+1}if(y&&claro[p-W]===1){claro[p-W]=2;fila[z++]=p-W}if(y<H-1&&claro[p+W]===1){claro[p+W]=2;fila[z++]=p+W}}
    const w=x1-x0+1,h=y1-y0+1,ar=w*h;if(ar<W*H*.003||ar>W*H*.4||z<ar*.4||w/h>4||h/w>4)continue;
    let n=0,t=0;const g=Math.max(5,Math.round(Math.min(w,h)*.12)),conta=(x,y)=>{if(x<0||y<0||x>=W||y>=H)return;t++;n+=azul[y*W+x]};
    for(let x=x0;x<=x1;x+=2){conta(x,y0-g);conta(x,y1+g)}for(let y=y0;y<=y1;y+=2){conta(x0-g,y);conta(x1+g,y)}
    if(t&&n/t>.3)cand.push({p:ar*(n/t),r:[Math.max(0,x0-3)/W,Math.max(0,y0-3)/H,Math.min(W,w+6)/W,Math.min(H,h+6)/H],deitado:h>w*1.15,ang:inclina(fila,z,W,x0,x1)});
  }
  return cand.sort((a,b)=>b.p-a.p).slice(0,3);
}
const girar=(c,g)=>{const o=document.createElement('canvas'),s=Math.abs(Math.sin(g*Math.PI/180)),k=Math.abs(Math.cos(g*Math.PI/180));o.width=Math.ceil(c.width*k+c.height*s);o.height=Math.ceil(c.width*s+c.height*k);const x=o.getContext('2d');x.fillStyle='#e8ebf5';x.fillRect(0,0,o.width,o.height);x.translate(o.width/2,o.height/2);x.rotate(g*Math.PI/180);x.drawImage(c,-c.width/2,-c.height/2);return o};
async function lerEtiqueta(f){
  const w=await ligar(),passa=async(c,psm)=>{await w.setParameters({tessedit_pageseg_mode:psm});return (await w.recognize(c)).data};
  for(const a of await acharAdesivo(f)){
    const lidos=[],precos=[];
    for(const [tam,psm,g] of a.deitado?[[1000,'6',90],[1000,'6',270],[700,'6',90],[700,'6',270]]:[[1000,'6',-a.ang],[1000,'6',0],[700,'6',-a.ang],[1300,'4',-a.ang],[1000,'6',3-a.ang],[1000,'6',-3-a.ang],[520,'6',-a.ang]]){
      let c=await tela(f,tam,a.r);if(g)c=girar(c,g);const t=(await passa(c,psm)).text,k=cods(t)[0],v=valor(t);
      if(k)lidos.push(k);if(v!=null)precos.push(v);
      if(k&&v!=null&&Math.abs(Number(k.match(/\d+$/)[0])*.054-v)<.011||lidos.length>1&&precos.length>1&&lidos.at(-1)===lidos.at(-2)&&precos.at(-1)===precos.at(-2))break;
    }
    if(!lidos.length)continue;
    const mais=l=>[...l].sort((x,y)=>l.filter(z=>z===y).length-l.filter(z=>z===x).length)[0],votos=(l,v)=>l.filter(z=>z===v).length,p=precos.length?mais(precos):null,bate=k=>p!=null&&Math.abs(Number(k.match(/\d+$/)?.[0])*.054-p)<.011;
    /* nesta marca, o número do código acompanha o preço (1600 = R$ 86,40): serve para conferir a leitura */
    let c=lidos.find(bate);const certo=!!c;if(!c){c=mais(lidos);const n=p==null?0:Math.round(p/.054);if(votos(precos,p)>1&&n%100===0&&n>0)c=c.replace(/\d+$/,n)}
    return {lista:false,itens:[item(c,p,!certo)]};
  }
  /* folha com lista, ou etiqueta de outro tipo */
  const d=await passa(await tela(f,1800),'6'),it=[];
  for(const l of d.lines||[])for(const k of cods(l.text))it.push(item(k,valor(l.text),true));
  if(it.length===1&&it[0].preco==null)it[0].preco=valor(d.text);
  return {lista:it.length>1,itens:it};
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
