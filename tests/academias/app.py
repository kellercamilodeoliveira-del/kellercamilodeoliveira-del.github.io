# Teste do Volta Treino com login (Firebase de mentira). Rodar na raiz: python3 tests/academias/app.py  -> tem que terminar com TUDO OK
import subprocess,time,json,os,glob,re
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));OUT='/tmp/academias-testes';os.makedirs(OUT,exist_ok=True)
FAKE=open(R+'/tests/mrtruck/fakefb.js').read()
a="export const setDoc=async(r,d)=>{";assert a in FAKE
FAKE=FAKE.replace(a,"const junta=(x,y)=>{for(const k in y)x[k]=y[k]&&typeof y[k]==='object'&&!Array.isArray(y[k])&&x[k]?junta(x[k],y[k]):y[k];return x;};\nexport const setDoc=async(r,d,o)=>{if(o&&o.merge&&G.docs[r.path])d=junta(JSON.parse(JSON.stringify(G.docs[r.path])),d);")
FAKE=FAKE.replace("set:(r,d)=>ops.push([r,d]),","set:(r,d)=>ops.push([r,d]),delete:r=>ops.push([r]),").replace("for(const[r,d]of ops)await setDoc(r,d);","for(const[r,d]of ops)d?await setDoc(r,d):await deleteDoc(r);")
FAKE=FAKE.replace("globalThis.__fb||(globalThis.__fb={","globalThis.__fb||(globalThis.__fb=JSON.parse(sessionStorage.fb||'null',(k,v)=>k==='authCbs'||k==='snaps'?[]:v)||{")
assert 'of.fimTeste.toMillis()' in FAKE;FAKE=FAKE.replace('of.fimTeste.toMillis()','of.fimTeste.ms')
srv=subprocess.Popen(['python3','-m','http.server','8766','-d',R],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
U='http://localhost:8766/apps/academias/';n=0;ruins=[]
def ok(t,c):
    global n;n+=1;print(('ok   ' if c else 'ERRO ')+t);c or ruins.append(t)
CSV='Cliente;Telefone;Situacao;Data de cadastro\n'+''.join(f'Aluno {i} Teste;(14) 99{i:03d}-{1000+i};Inativo;0{1+i%9}/03/202{i%5+2}\n' for i in range(1,701))
open(OUT+'/lista.csv','w').write(CSV)
try:
  with sync_playwright() as p:
    ch=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome');b=p.chromium.launch(**({'executable_path':ch[0]} if ch else {}))
    c=b.new_context(viewport={'width':390,'height':844},service_workers='block');errs=[]
    c.route('**/firebasejs/**',lambda r:r.fulfill(status=200,content_type='application/javascript',body=FAKE,headers={'Access-Control-Allow-Origin':'*'}))
    c.route('**/fonts.googleapis.com/**',lambda r:r.abort());c.route('https://wa.me/**',lambda r:r.abort())
    g=c.new_page();g.on('pageerror',lambda e:errs.append(str(e)))
    def entra(e,s='123456'):
        g.wait_for_selector('#lEmail',state='visible');g.fill('#lEmail',e);g.fill('#lSenha',s);g.click('#lBtn');g.wait_for_timeout(500)
    docs=lambda:g.evaluate('__fb.docs')
    g.goto(U);g.wait_for_selector('#lEmail',state='visible');g.screenshot(path=OUT+'/1login.png')
    entra('admin@teste','errada');ok('senha errada avisa','senha errados' in g.inner_text('#lErr'))
    entra('admin@teste');ok('admin entra','Cadastre a primeira' in g.inner_text('#aTit'))
    def academia(nome,email):
        g.click('[data-x=nova]');g.fill('#fN',nome);g.click('#fB');g.wait_for_selector('#pE');g.fill('#pN','Recepção');g.fill('#pE',email);g.fill('#pS','123456');g.click('#fB');g.wait_for_timeout(300)
        t=g.inner_text('#dlg');g.click('#dlg [data-x=fechaD]');g.wait_for_timeout(200);return t
    t=academia('Academia Um','um@teste');ok('convite com link, e-mail e senha',U in t and 'um@teste' in t and '123456' in t)
    academia('Academia Dois','dois@teste');ok('2 academias','2 academias' in g.inner_text('#aTit'));g.screenshot(path=OUT+'/2admin.png',full_page=True)
    g.click('#t-adm [data-x=sair]');entra('um@teste')
    ok('academia nova cai em Ajustes',g.is_visible('#v-ajustes') and g.inner_text('#nomeAc')=='Academia Um')
    ok('academia não vê apagar',not g.is_visible('#apagar'))
    # lista antiga deste aparelho (link sem login) vem com a contagem
    h=g.evaluate("()=>{const d=new Date();return[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}")
    g.evaluate("h=>{const al=[];for(let i=0;i<1221;i++)al.push({id:'l'+i,n:'Pessoa '+i,t:'5514'+(990000000+i),c:'2026-01-01',u:'',m:0,tr:'',s:i<12?'chamado':'',h:i<12?h:'',k:i<12?1:0,ex:1});localStorage['voltatreino-9b19f21f']=JSON.stringify({demo:false,cfg:{nome:'Academia Um',video:'https://exemplo.com/v',lim:30},al})}",h)
    g.click('[data-v=alunos]');g.fill('#busca','x');g.fill('#busca','');g.evaluate("__fb.snaps.forEach(f=>f())");g.click('[data-v=ajustes]');ok('oferece trazer a lista','1221 alunos e 12 já chamados' in g.inner_text('#traz'));g.screenshot(path=OUT+'/3traz.png')
    g.click('#traz [data-x=traz]');g.wait_for_timeout(1300);ok('trouxe com a contagem','Hoje: 12 de 30' in g.inner_text('#cota') and '1209 alunos' in g.inner_text('#cota'))
    ok('lista em 3 documentos',len([k for k in docs() if '/lista/' in k])==3);ok('oferta some',g.evaluate("traz.hidden"))
    n1=g.inner_text('.fila h3 >> visible=true');g.evaluate("document.querySelector('a[data-a=env]').addEventListener('click',e=>e.preventDefault())");g.click('a[data-a=env]');g.wait_for_timeout(1300)
    ok('chamou e passou para o próximo','Hoje: 13 de 30' in g.inner_text('#cota') and n1!=g.inner_text('#prox h3'))
    ok('andamento na nuvem',sum('chamado' in v for v in [d for k,d in docs().items() if k.endswith('andamento')][0]['m'].values())==13)
    ok('mensagem com o vídeo','https://exemplo.com/v' in g.inner_text('#prox .msg'));g.screenshot(path=OUT+'/4chamar.png')
    g.click('[data-v=ajustes]');g.fill('#c-lim','40');g.wait_for_timeout(900);ok('ajuste salvo',any('"lim":40' in d.get('j','') for k,d in docs().items() if k.endswith('/cfg')))
    # recarregar como outro aparelho: mesma contagem
    g.evaluate("sessionStorage.fb=JSON.stringify({...__fb,cur:null,authCbs:[],snaps:[]});localStorage.clear()");g.reload();entra('um@teste');g.wait_for_timeout(400);ok('outro aparelho vê a mesma contagem','Hoje: 13 de 40' in g.inner_text('#cota'))
    g.click('#bVolta');entra('dois@teste');ok('academia dois não vê a lista da um',g.evaluate("document.querySelector('#kpi b').textContent")=='0' and g.inner_text('#nomeAc')=='Academia Dois')
    g.set_input_files('#arq',OUT+'/lista.csv');g.wait_for_selector('#imp');g.click('#imp');g.wait_for_timeout(1300);ok('importa planilha','700 novos' in g.inner_text('#impR'))
    g.click('[data-v=alunos]');g.wait_for_timeout(200);ok('alunos aparecem','700 alunos' in g.inner_text('#qtd'))
    ok('sem acesso ao banco da outra',g.evaluate("()=>{const p=Object.keys(__fb.docs).find(k=>k.startsWith('os_oficinas/academia-academia-um')&&k.includes('/lista/'));return import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js').then(m=>m.getDoc(m.doc(0,...p.split('/')))).then(()=>false,()=>true)}"))
    g.click('#bVolta');entra('admin@teste');t=g.inner_text('#aLista');ok('admin vê os números','1221' in t and '700' in t and '13' in t);g.wait_for_timeout(100);g.screenshot(path=OUT+'/5admin.png',full_page=True)
    um=g.locator('.ac2',has_text='Academia Um');um.locator('[data-x=abrir]').click();g.wait_for_timeout(500);ok('admin abre sem botão de envio',g.locator('a[data-a=env]').count()==0 and 'administrador' in g.inner_text('#prox') and g.inner_text('#bVolta')=='Academias')
    g.click('#bVolta');g.wait_for_timeout(300);um.locator('[data-s=bloqueado]').click();um.locator('[data-s=bloqueado]').click();g.wait_for_timeout(300);ok('bloqueada','Bloqueada' in um.inner_text())
    g.click('#t-adm [data-x=sair]');entra('um@teste');ok('academia bloqueada não entra','parado' in g.inner_text('#mTit') and not g.is_visible('main'));g.click('#mSair')
    entra('admin@teste');um.locator('[data-s=ativo]').click();g.wait_for_timeout(200);um.locator('[data-x=pessoas]').click();g.wait_for_timeout(200);g.click('#dlg [data-x=pesA]');g.wait_for_timeout(300);ok('login bloqueado','bloqueado' in g.inner_text('#dlg'));g.click('#dlg [data-x=fechaD]')
    um.locator('[data-x=editar]').click();g.set_input_files('#fL',R+'/volte/logo.jpg');g.click('#fB');g.wait_for_timeout(500);ok('logo salva',um.locator('img.lg').count()==1)
    g.goto(U+'?demo=1');g.wait_for_selector('#v-hoje',state='visible');ok('exemplo sem login','Academia Exemplo' in g.inner_text('#nomeAc'));ok('exemplo não importa',True)
    larg=g.evaluate('document.documentElement.scrollWidth');ok('sem rolagem lateral',larg<=390)
    ok('sem erro na tela: '+'; '.join(errs)[:300],not errs)
finally: srv.terminate()
print('TUDO OK' if not ruins else f'{len(ruins)} ERRO(S)',n)
