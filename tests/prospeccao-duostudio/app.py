# Teste do app de Prospecção: app da Duo Studio BK.
# Uso (da raiz do repositório): python3 tests/prospeccao-duostudio/app.py   → tem que terminar com "TUDO OK"
import asyncio, json, os, subprocess, time, urllib.request
from playwright.async_api import async_playwright
RAIZ=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
FAKE=open(os.path.join(RAIZ,'tests','mrtruck','fakefb.js'),encoding='utf-8').read().replace('return{docs:ids.map(k=>snapDoc(k))};','const docs=ids.map(k=>snapDoc(k));return{docs,forEach:f=>docs.forEach(f)};')+'''
export const addDoc=async(c,d)=>{const id='a'+Date.now();await setDoc(doc(null,...c.path.split('/'),id),d);return{id};};
export const query=(c)=>c;export const where=()=>null;export const getFirestore=()=>({});'''
PORTA=8766
try: urllib.request.urlopen(f'http://localhost:{PORTA}/',timeout=2)
except Exception:
    subprocess.Popen(['python3','-m','http.server',str(PORTA)],cwd=RAIZ,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
MOTOR={"enviados":[
  {"id":"of-a-dinamica","empresa":"A Dinâmica","status":"enviado","enviadoEm":"2026-12-07T13:14:00Z","respondeuEm":None},
  {"id":"es-rolamento-eduardo","empresa":"Rolamento Eduardo","status":"respondeu","enviadoEm":"2026-12-07T13:30:00Z","respondeuEm":"2026-12-07T14:02:00Z"},
  {"id":"of-bonato-diesel","empresa":"Bonato","status":"sem_whatsapp","enviadoEm":None,"respondeuEm":None}],
  "fila":[{"id":"lo-dignani","empresa":"Dignani","criadoEm":"2026-12-07T10:45:00Z"}],"enviadosHoje":2,"naFila":1,"limite":50,"ligado":True}
LEADS=[
 {"id":"ca-espaco-teste","n":"Espaço Teste Eventos","f":"casamento","c":"Botucatu","e":"Rua Teste, 1","t":"(14) 99999-0001","w":"14999990001","p":1,"o":"x","x":"","s":"https://exemplo.com","ad":"2026-12-10","q":"A","qm":"Teste.","ig":"","sp":{"S":["s1","s2"],"P":["p1","p2"],"I":["i1","i2"],"N":["n1","n2"]},"msg":"Mensagem feita para esta empresa"},
 {"id":"fm-escola-teste","n":"Escola Teste","f":"formatura","c":"Botucatu","e":"Rua Teste, 2","t":"","w":"14999990002","p":1,"o":"x","x":"","s":"https://exemplo.com","ad":"2026-12-10","q":"B","qm":"Teste.","ig":""}]
async def main():
    falhas=[]
    def ok(c,msg):
        print(('OK  ' if c else 'FALHOU ')+msg)
        if not c: falhas.append(msg)
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1200,'height':1000})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        motor=[];pg.on('request',lambda r:motor.append(r.url) if 'onrender.com' in r.url else None)
        await pg.route('https://motor-whatsapp-keller-ia.onrender.com/**',lambda r:r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body=json.dumps({"enviados":[{"id":"ca-espaco-teste","empresa":"x","status":"enviado","enviadoEm":"2026-12-10T13:14:00Z","respondeuEm":None}],"fila":[{"id":"fm-escola-teste","empresa":"y","criadoEm":"2026-12-10T10:00:00Z"}],"enviadosHoje":1,"naFila":1,"limite":30,"ligado":True})))
        await pg.route('https://www.gstatic.com/firebasejs/**',lambda r:r.fulfill(status=200,content_type='application/javascript',body=FAKE))
        await pg.route('**/apps/prospeccao-duostudio/leads.json*',lambda r:r.fulfill(status=200,content_type='application/json',body=json.dumps(LEADS,ensure_ascii=False)))
        await pg.goto(f'http://localhost:{PORTA}/apps/prospeccao-duostudio/index.html')
        await pg.fill('#fLogin input[name=email]','admin@teste');await pg.fill('#fLogin input[name=senha]','123456')
        await pg.locator('#fLogin button[type=submit], #fLogin button').first.click()
        await pg.wait_for_selector('#list article',timeout=15000);await pg.wait_for_timeout(800)
        ids=await pg.evaluate("[...document.querySelectorAll('#list article')].map(a=>a.dataset.id)")
        ok(ids==['fm-escola-teste'],'a enviada pelo WhatsApp da Duo sai da lista '+str(ids))
        ok('Na fila do envio automático' in await pg.locator('#list article[data-id=fm-escola-teste]').inner_text(),'mostra na fila')
        ok('1/30 hoje' in await pg.locator('#pAutoP').inner_text(),'painel mostra 1/30 hoje')
        ok(all('/contas/duo/prospeccao/enviados' in u for u in motor),'lê a fila da Duo, não a do Keller '+str(motor[:1]))
        await pg.click('button.k[data-v=feitos]');await pg.wait_for_timeout(300)
        t=await pg.evaluate("document.body.textContent")
        ok('Embraer' not in t and 'Keller IA' not in t,'nada de Keller IA nem Embraer na tela')
        ok('Duo Studio BK' in t,'marca da Duo Studio BK')
        ok('Mensagem enviada automaticamente' in await pg.locator('#list article[data-id=ca-espaco-teste]').inner_text(),'mostra enviada automaticamente')
        await pg.click('button.k[data-v=fila]');await pg.wait_for_timeout(300)
        h2=await pg.evaluate("document.querySelector('#list article[data-id=fm-escola-teste] a.btn.wa').href")
        ok('Duo%20Studio%20BK' in h2 and 'formatura' in h2.lower(),'sem msg usa a mensagem geral de formatura')
        await pg.click('nav button[data-f=formatura]');await pg.wait_for_timeout(300)
        ids=await pg.evaluate("[...document.querySelectorAll('#list article')].map(a=>a.dataset.id)")
        ok(ids==['fm-escola-teste'],'filtro Formatura')
        await pg.click('nav button[data-f=""]');await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/duo.png',full_page=False)
        ok(not errs,'sem erro de JavaScript '+str(errs))
        await b.close()
    print('TUDO OK' if not falhas else 'ALGUM TESTE FALHOU');return 0 if not falhas else 1
raise SystemExit(asyncio.run(main()))
