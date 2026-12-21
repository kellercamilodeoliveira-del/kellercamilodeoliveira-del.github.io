/* =========================================================
   CAIXA LIVRE · Câmera de conferência (IA) — Keller IA
   A câmera olha só a ÁREA DA SACOLA. Tudo que vai para a sacola precisa ter passado no leitor.
   1) No aparelho (grátis, sem internet): conta os movimentos na área da sacola e compara com as
      leituras. Movimento a mais que leitura = aviso gentil na tela + foto guardada aqui.
   2) Antes do pagamento (com internet): manda até 3 fotos + a lista da compra para a IA do motor
      (rota /caixa/conferir). Se a IA vê um produto fora da lista, pede para passar ou chamar o fiscal.
   As fotos só saem do aparelho na hora da conferência (o motor não guarda). Fotos de suspeita ficam
   só neste aparelho (IndexedDB), as 40 últimas.
   Usa do arquivo principal: CFG, salvaCfg, CARRINHO, ocorrencia, abreModal, fechaModal, pedirPin,
   chamarFiscal, garanteRegistro, cred, MOTOR, toast, esc, semKg, bip, somAlerta, idbGet, idbSet, idbDel.
   ========================================================= */
(function(){
const PADRAO={ligado:false,camId:'',zona:{x:.1,y:.1,w:.8,h:.8},sens:'media',tolerancia:1,ia:true,semIa:'registrar',mostrar:true};
const LIMIAR={baixa:.07,media:.04,alta:.02};
const W=96,H=72,TICK=120;
const kFotos=()=>K.cfg.replace('.cfg.','.olhofotos.'); // lista das fotos guardadas (mesmo prefixo das outras chaves)
const cfg=()=>{const o=CFG.olho||{};return Object.assign({},PADRAO,o,{zona:Object.assign({},PADRAO.zona,o.zona||{})});};

let stream=null,video=null,timer=null,ligando=null,pausado=false;
let prev=null,ativos=0,parados=0,noEvento=false,inicioEv=0,ultimoFim=0;
let S=null;            // compra em andamento
let medidor=null;      // tela de ajuste: barra de movimento
let contaTeste=0;      // tela de ajuste: movimentos contados
const cv=document.createElement('canvas');cv.width=W;cv.height=H;
const cx=cv.getContext('2d',{willReadFrequently:true});

/* ---------- câmera ---------- */
async function abreStream(id){
  const base={width:{ideal:1280},height:{ideal:720}};
  try{return await navigator.mediaDevices.getUserMedia({audio:false,video:id?Object.assign({deviceId:{exact:id}},base):Object.assign({facingMode:'environment'},base)});}
  catch(e){if(id)return navigator.mediaDevices.getUserMedia({audio:false,video:true});throw e;}
}
function liga(){
  if(stream)return Promise.resolve(true);
  if(ligando)return ligando;
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return Promise.resolve(false);
  ligando=(async()=>{
    try{stream=await abreStream(cfg().camId);}catch(_){stream=null;return false;}
    if(!video){video=document.createElement('video');video.muted=true;video.playsInline=true;video.setAttribute('playsinline','');video.setAttribute('aria-label','Imagem da câmera de conferência');}
    video.srcObject=stream;await video.play().catch(()=>{});
    prev=null;ativos=parados=0;noEvento=false;
    clearInterval(timer);timer=setInterval(tick,TICK);
    encaixa();return true;
  })().finally(()=>{ligando=null;});
  return ligando;
}
function desliga(){clearInterval(timer);timer=null;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}if(video)video.srcObject=null;prev=null;noEvento=false;encaixa();}

/* Coloca a imagem na tela da compra (para o cliente ver que tem câmera) ou na tela de ajuste */
function encaixa(){
  const ajuste=document.getElementById('ol-prev');
  const mini=document.getElementById('olho-mini');
  if(ajuste&&video&&stream){if(video.parentNode!==ajuste)ajuste.insertBefore(video,ajuste.firstChild);}
  else if(mini){const vaiMostrar=!!(stream&&video&&cfg().mostrar&&cfg().ligado);mini.classList.toggle('oculto',!vaiMostrar);const cam=mini.querySelector('.cam');if(vaiMostrar&&video.parentNode!==cam)cam.appendChild(video);}
}

/* ---------- movimento na área da sacola ---------- */
function tick(){
  if(pausado||!video||video.readyState<2||!video.videoWidth)return;
  const z=cfg().zona,vw=video.videoWidth,vh=video.videoHeight;
  cx.drawImage(video,z.x*vw,z.y*vh,Math.max(8,z.w*vw),Math.max(8,z.h*vh),0,0,W,H);
  const d=cx.getImageData(0,0,W,H).data;const g=new Uint8Array(W*H);
  for(let i=0,j=0;j<g.length;i+=4,j++)g[j]=(d[i]*77+d[i+1]*150+d[i+2]*29)>>8;
  let mud=0;if(prev)for(let j=0;j<g.length;j++)if(Math.abs(g[j]-prev[j])>25)mud++;
  prev=g;
  const r=mud/g.length,lim=LIMIAR[cfg().sens]||LIMIAR.media;
  const mexendo=r>lim&&r<.9; // acima de 90% é a câmera ajustando a luz, não é movimento
  if(medidor)medidor(r,lim);
  if(mexendo){ativos++;parados=0;if(!noEvento&&ativos>=2){noEvento=true;inicioEv=Date.now();}}
  else{ativos=0;if(noEvento&&++parados>=6){noEvento=false;fimEvento(Date.now()-inicioEv);}}
}
function fimEvento(dur){
  const agora=Date.now(),junta=agora-ultimoFim<2500;ultimoFim=agora;
  if(dur<250||junta)return; // ajeitar a sacola logo depois conta como o mesmo movimento
  contaTeste++;const ct=document.getElementById('ol-cont');if(ct)ct.textContent=contaTeste;
  if(!S)return;
  S.eventos++;
  const foto=quadro(.6,480);if(foto){S.ultimas.push(foto);if(S.ultimas.length>3)S.ultimas.shift();}
  const divida=Math.max(0,S.eventos-S.leituras-cfg().tolerancia);
  if(divida>S.divida){S.divida=divida;suspeita(foto);}
}
function recalcula(){if(!S)return;S.divida=Math.max(0,S.eventos-S.leituras-cfg().tolerancia);if(!S.divida)avisa(false);}

/* Foto da área da sacola (com uma margem em volta), em JPEG */
function quadro(q,larg){
  if(!video||!video.videoWidth)return null;
  const vw=video.videoWidth,vh=video.videoHeight,z=cfg().zona,m=.08;
  const sx=Math.max(0,(z.x-m)*vw),sy=Math.max(0,(z.y-m)*vh);
  const sw=Math.min(vw-sx,(z.w+2*m)*vw),sh=Math.min(vh-sy,(z.h+2*m)*vh);
  const f=Math.min(1,larg/sw),c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(sw*f));c.height=Math.max(1,Math.round(sh*f));
  c.getContext('2d').drawImage(video,sx,sy,sw,sh,0,0,c.width,c.height);
  try{return c.toDataURL('image/jpeg',q);}catch(_){return null;}
}

/* ---------- suspeita: aviso gentil + foto guardada ---------- */
function avisa(sim){const a=document.getElementById('olho-aviso');if(a)a.classList.toggle('oculto',!sim);}
async function guardaFoto(foto){
  if(!foto)return '';
  const chave='olho:'+Date.now();
  try{
    await idbSet(chave,foto);
    let lista=[];try{lista=JSON.parse(localStorage.getItem(kFotos()))||[];}catch(_){}
    lista.push(chave);while(lista.length>40){const velha=lista.shift();idbDel(velha).catch(()=>{});}
    localStorage.setItem(kFotos(),JSON.stringify(lista));
    return chave;
  }catch(_){return '';}
}
async function suspeita(foto){
  avisa(true);bip(660,.16,.22,'triangle');setTimeout(()=>bip(520,.2,.22,'triangle'),180);
  const chave=await guardaFoto(foto);
  if(S)S.suspeitas.push({foto,chave});
  ocorrencia('camera','Produto foi para a sacola sem passar no leitor (aviso na tela)',chave?{foto:chave}:null);
}

/* ---------- conferência por IA antes de pagar ---------- */
async function pedeIA(fotos,itens){
  await garanteRegistro();
  const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);
  try{
    const r=await fetch(MOTOR+'/caixa/conferir',{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(Object.assign(cred(),{itens,fotos})),signal:c.signal});
    const j=await r.json().catch(()=>({}));
    if(!r.ok)return {erro:j.erro||('Erro '+r.status)};
    return j;
  }catch(e){return {erro:e.name==='AbortError'?'A IA demorou para responder.':'Sem conexão com o servidor.'};}
  finally{clearTimeout(t);}
}
function perguntaFiscal(titulo,texto,motivo){
  return new Promise(ok=>{
    const f=abreModal(`<h2>${titulo}</h2><p>${texto}</p>
      <div class="acoes"><button class="btn pri" id="ol-voltar">Voltar e passar no leitor</button></div>
      <div class="acoes" style="margin-top:8px"><button class="btn cla" id="ol-chama">Chamar o fiscal</button><button class="btn cla" id="ol-libera">Fiscal: liberar</button></div>`);
    document.getElementById('ol-voltar').onclick=()=>{fechaModal(f);ok(false);};
    document.getElementById('ol-chama').onclick=()=>{fechaModal(f);chamarFiscal(motivo);ok(false);};
    document.getElementById('ol-libera').onclick=async()=>{
      const sim=await pedirPin('Liberar a compra','O fiscal conferiu a sacola? Digite a senha para liberar o pagamento.');
      if(!sim)return;
      fechaModal(f);if(S)S.liberado=true;ocorrencia('camera','Fiscal conferiu a sacola e liberou: '+motivo);ok(true);
    };
  });
}
async function conferir(){
  const c=cfg();
  if(!c.ligado||!S||S.liberado)return true;
  let r=null,fotoFinal=null;
  if(c.ia&&stream){
    fotoFinal=quadro(.72,640);
    const extras=(S.suspeitas.length?S.suspeitas.map(s=>s.foto):S.ultimas).filter(Boolean).slice(-2);
    const fotos=[fotoFinal].concat(extras).filter(Boolean).slice(0,3);
    if(fotos.length){
      const itens=CARRINHO.map(i=>({nome:i.peso?semKg(i.nome):i.nome,qtd:i.peso?1:i.qtd}));
      const espera=abreModal('<h2>Conferindo a sacola…</h2><div class="espera"><span class="spin"></span><span>Só um instante.</span></div>');
      r=await pedeIA(fotos,itens);
      fechaModal(espera);
    }
  }
  if(r&&!r.erro&&r.conferido===false&&Array.isArray(r.fora)&&r.fora.length){
    const chave=await guardaFoto(fotoFinal);
    const lista=r.fora.map(x=>'<b>'+esc(x)+'</b>').join(', ');
    ocorrencia('camera','IA viu fora da lista: '+r.fora.join(', ')+(r.obs?' ('+r.obs+')':''),chave?{foto:chave}:null);
    somAlerta();
    return perguntaFiscal('Faltou passar algum produto?',`A câmera viu na sacola: ${lista}. Não achamos na sua lista. Passe no leitor ou chame o fiscal.`,'Câmera IA: '+r.fora.join(', '));
  }
  if(r&&!r.erro){if(S.divida)ocorrencia('camera','IA conferiu a sacola e não viu produto fora da lista');return true;}
  // Sem resposta da IA (sem internet, IA desligada ou conferência desligada)
  if(!S.divida)return true;
  const motivo='Câmera: '+S.divida+' movimento(s) na sacola sem leitura';
  if(c.semIa==='fiscal')return perguntaFiscal('Confira a sacola, por favor',`A câmera viu ${S.divida===1?'um produto indo':'produtos indo'} para a sacola sem passar no leitor. Se faltou algum, passe agora. Se está tudo certo, chame o fiscal para liberar.`,motivo);
  ocorrencia('camera',motivo+' · pagamento seguiu'+(r&&r.erro?' (IA: '+r.erro+')':''));
  return true;
}

/* ---------- ganchos do arquivo principal ---------- */
function tela(t){
  const c=cfg();
  const aviso=document.getElementById('aviso-cam');if(aviso)aviso.classList.toggle('oculto',!c.ligado);
  if(t==='compra'&&!S&&c.ligado){S={leituras:0,eventos:0,divida:0,suspeitas:[],ultimas:[],liberado:false};contaTeste=0;}
  if(t==='inicio'||t==='fim'||t==='fechado'||t==='gerente'){S=null;avisa(false);}
  if(t==='gerente'||t==='fechado'||!c.ligado){if(!document.getElementById('ol-prev'))desliga();}
  else if(!pausado)liga();
  encaixa();
}
function leitura(n){if(!S)return;S.leituras+=n||1;recalcula();}
function tirou(n){if(!S)return;S.leituras=Math.max(0,S.leituras-(n||1));}
function pausar(){pausado=true;desliga();}
function retomar(){pausado=false;if(cfg().ligado&&S)liga();}

/* ---------- aba "Câmera IA" na área do gerente ---------- */
async function listaCameras(){
  try{return (await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput');}catch(_){return [];}
}
async function aba(){
  const c=cfg(),box=document.getElementById('aba-conteudo');
  box.innerHTML=`
  <div class="cartao"><h3>📷 Câmera de conferência (IA)</h3>
    <p class="ajuda-txt" style="font-size:17px">Uma câmera comum (webcam USB de cima ou a do tablet) olha a <b>área da sacola</b>. Se um produto vai para a sacola sem passar no leitor, a tela avisa o cliente com educação e guarda a foto. Antes do pagamento, a IA confere a sacola com a lista da compra.</p>
    <label class="linha-check"><input type="checkbox" id="ol-ligado"${c.ligado?' checked':''}> Ligar a câmera de conferência</label>
    <div class="grade2">
      <label>Câmera<select id="ol-cam"><option value="">Câmera padrão</option></select><small>Os nomes aparecem depois de ligar a prévia.</small></label>
      <label>Sensibilidade ao movimento<select id="ol-sens"><option value="baixa">Baixa (ambiente com muito movimento)</option><option value="media">Média</option><option value="alta">Alta</option></select></label>
      <label>Movimentos extras aceitos por compra<input id="ol-tol" type="number" min="0" max="5" value="${c.tolerancia}"><small>Para o cliente ajeitar a sacola sem receber aviso. Padrão: 1.</small></label>
      <label>Se a IA não responder e a câmera desconfiar<select id="ol-semia"><option value="registrar">Deixar pagar e registrar em Ocorrências</option><option value="fiscal">Pedir o fiscal antes do pagamento</option></select></label>
    </div>
    <label class="linha-check"><input type="checkbox" id="ol-ia"${c.ia?' checked':''}> Conferência por IA antes do pagamento (precisa de internet)</label>
    <label class="linha-check"><input type="checkbox" id="ol-mostrar"${c.mostrar?' checked':''}> Mostrar a imagem da câmera para o cliente durante a compra</label>
    <button class="btn pri" id="ol-salvar" style="margin-top:14px">Salvar</button>
  </div>
  <div class="cartao"><h3>Área da sacola</h3>
    <p class="ajuda-txt" style="font-size:17px">Ligue a prévia e <b>arraste o dedo ou o mouse</b> em cima da imagem para marcar só onde fica a sacola. Deixe o leitor e o cliente fora do quadro. Depois mexa na sacola e veja o contador subir.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px"><button class="btn cla" id="ol-prev-btn">Ligar a prévia</button><button class="btn cla" id="ol-zona-tudo">Usar a imagem inteira</button></div>
    <div class="ol-prev" id="ol-prev"><div class="ol-zona" id="ol-zona"></div><div class="ol-vazio" id="ol-vazio">Prévia desligada</div></div>
    <div class="ol-medidor"><span>Movimento agora</span><div class="ol-barra"><i id="ol-barra"></i><b id="ol-lim"></b></div><span>Movimentos contados: <b id="ol-cont">0</b></span></div>
  </div>
  <div class="cartao"><h3>Fotos de suspeita</h3><p class="ajuda-txt" style="font-size:17px">Ficam só neste aparelho (as 40 últimas). A lista completa está em Ocorrências.</p><div class="ol-fotos" id="ol-fotos"></div>
    <button class="btn cla" id="ol-apaga" style="margin-top:12px">Apagar fotos</button></div>
  <div class="cartao"><h3>Aviso ao cliente (LGPD)</h3><p class="ajuda-txt" style="font-size:17px">Com a câmera ligada, a tela inicial mostra “Este caixa tem câmera de conferência na área da sacola”. Cole também um aviso impresso no totem. As fotos servem só para conferir a compra.</p></div>`;
  document.getElementById('ol-sens').value=c.sens;
  document.getElementById('ol-semia').value=c.semIa;
  const sel=document.getElementById('ol-cam');
  const preencheCams=async()=>{const cams=await listaCameras();sel.innerHTML='<option value="">Câmera padrão</option>'+cams.map((d,i)=>`<option value="${esc(d.deviceId)}">${esc(d.label||('Câmera '+(i+1)))}</option>`).join('');sel.value=cfg().camId||'';};
  preencheCams();
  desenhaZona();
  contaTeste=0;
  medidor=(r,lim)=>{const b=document.getElementById('ol-barra');if(!b){medidor=null;return;}b.style.width=Math.min(100,r/(lim*3)*100)+'%';b.classList.toggle('mexe',r>lim);document.getElementById('ol-lim').style.left=Math.min(100,100/3)+'%';};
  document.getElementById('ol-prev-btn').onclick=async()=>{
    if(stream){desliga();document.getElementById('ol-vazio').classList.remove('oculto');document.getElementById('ol-prev-btn').textContent='Ligar a prévia';return;}
    const ok=await liga();
    if(!ok){toast('Não deu para abrir a câmera. Libere a câmera no navegador.',true);return;}
    document.getElementById('ol-vazio').classList.add('oculto');document.getElementById('ol-prev-btn').textContent='Desligar a prévia';
    preencheCams();encaixa();
  };
  sel.onchange=async()=>{CFG.olho=Object.assign(cfg(),{camId:sel.value});salvaCfg();if(stream){desliga();await liga();encaixa();}};
  document.getElementById('ol-zona-tudo').onclick=()=>{CFG.olho=Object.assign(cfg(),{zona:{x:0,y:0,w:1,h:1}});salvaCfg();desenhaZona();toast('Área da sacola: imagem inteira');};
  ligaDesenho();
  document.getElementById('ol-salvar').onclick=()=>{
    const tol=Math.max(0,Math.min(5,parseInt(document.getElementById('ol-tol').value,10)||0));
    CFG.olho=Object.assign(cfg(),{ligado:document.getElementById('ol-ligado').checked,camId:sel.value,sens:document.getElementById('ol-sens').value,tolerancia:tol,
      ia:document.getElementById('ol-ia').checked,semIa:document.getElementById('ol-semia').value,mostrar:document.getElementById('ol-mostrar').checked});
    salvaCfg();toast(CFG.olho.ligado?'Câmera de conferência ligada':'Câmera de conferência desligada');
  };
  mostraFotos();
  document.getElementById('ol-apaga').onclick=async()=>{
    if(!confirm('Apagar todas as fotos de suspeita deste aparelho?'))return;
    let lista=[];try{lista=JSON.parse(localStorage.getItem(kFotos()))||[];}catch(_){}
    for(const k of lista)await idbDel(k).catch(()=>{});
    localStorage.setItem(kFotos(),'[]');mostraFotos();toast('Fotos apagadas');
  };
}
function desenhaZona(){
  const z=cfg().zona,el=document.getElementById('ol-zona');if(!el)return;
  Object.assign(el.style,{left:z.x*100+'%',top:z.y*100+'%',width:z.w*100+'%',height:z.h*100+'%'});
}
function ligaDesenho(){
  const area=document.getElementById('ol-prev');if(!area)return;
  let ini=null;
  const pos=e=>{const r=area.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))};};
  const zonaDe=(a,b)=>({x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)});
  area.onpointerdown=e=>{if(!stream)return;ini=pos(e);area.setPointerCapture(e.pointerId);e.preventDefault();};
  area.onpointermove=e=>{if(!ini)return;const z=zonaDe(ini,pos(e)),el=document.getElementById('ol-zona');Object.assign(el.style,{left:z.x*100+'%',top:z.y*100+'%',width:z.w*100+'%',height:z.h*100+'%'});};
  area.onpointerup=e=>{if(!ini)return;const z=zonaDe(ini,pos(e));ini=null;
    if(z.w<.08||z.h<.08){desenhaZona();toast('Arraste um retângulo maior em volta da sacola',true);return;}
    CFG.olho=Object.assign(cfg(),{zona:z});salvaCfg();prev=null;desenhaZona();toast('Área da sacola salva');};
}
async function mostraFotos(){
  const box=document.getElementById('ol-fotos');if(!box)return;
  let lista=[];try{lista=JSON.parse(localStorage.getItem(kFotos()))||[];}catch(_){}
  lista=lista.slice(-12).reverse();
  if(!lista.length){box.innerHTML='<p class="ajuda-txt">Nenhuma foto ainda.</p>';return;}
  box.innerHTML=lista.map(k=>`<button class="ol-foto" data-k="${esc(k)}"><span>${new Date(+k.split(':')[1]).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</span></button>`).join('');
  for(const b of box.querySelectorAll('.ol-foto')){const url=await idbGet(b.dataset.k).catch(()=>null);if(url){b.style.backgroundImage=`url("${url}")`;b.onclick=()=>verFoto(b.dataset.k);}}
}
async function verFoto(chave){
  const url=await idbGet(chave).catch(()=>null);
  if(!url){toast('Foto não encontrada neste aparelho (pode ter sido apagada)',true);return;}
  abreModal(`<h2>Foto da câmera</h2><img src="${url}" alt="Área da sacola no momento do aviso" style="width:100%;border-radius:12px"><div class="acoes"><button class="btn pri" data-fecha>Fechar</button></div>`);
}

window.OLHO={tela,leitura,tirou,pausar,retomar,conferir,aba,verFoto,_estado:()=>S};
})();
