# Teste do app de Prospecção: "Mensagem enviada automaticamente em <data>" (dados do motor).
# Uso (da raiz do repositório): python3 tests/prospeccao/envio_auto.py   → tem que terminar com "TUDO OK"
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
async def main():
    falhas=[]
    def ok(c,msg):
        print(('OK  ' if c else 'FALHOU ')+msg)
        if not c: falhas.append(msg)
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1200,'height':1000})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.route('https://www.gstatic.com/firebasejs/**',lambda r:r.fulfill(status=200,content_type='application/javascript',body=FAKE))
        await pg.route('https://motor-whatsapp-keller-ia.onrender.com/**',lambda r:r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body=json.dumps(MOTOR)))
        await pg.goto(f'http://localhost:{PORTA}/apps/prospeccao/index.html')
        await pg.fill('#fLogin input[name=email]','admin@teste');await pg.fill('#fLogin input[name=senha]','123456')
        await pg.locator('#fLogin button[type=submit], #fLogin button').first.click()
        await pg.wait_for_selector('#list article',timeout=15000);await pg.wait_for_timeout(800)
        ids=await pg.evaluate("[...document.querySelectorAll('#list article')].map(a=>a.dataset.id)")
        ok('of-a-dinamica' not in ids,'enviada automaticamente sai da lista para contatar')
        ok('es-rolamento-eduardo' not in ids,'a que respondeu também sai da lista')
        ok('lo-dignani' in ids,'a que está na fila continua na lista')
        fila=await pg.locator('#list article[data-id=lo-dignani]').inner_text()
        ok('Na fila do envio automático' in fila,'mostra "Na fila do envio automático"')
        bon=await pg.locator('#list article[data-id=of-bonato-diesel]').inner_text()
        ok('Celular sem WhatsApp' in bon,'mostra "Celular sem WhatsApp"')
        pa=await pg.locator('#pAutoP').inner_text()
        ok('2/50 hoje · 1 na fila' in pa,'painel mostra "'+pa+'"')
        await pg.click('button.k[data-v=feitos]');await pg.wait_for_timeout(300)
        a=await pg.locator('#list article[data-id=of-a-dinamica]').inner_text()
        ok('Mensagem enviada automaticamente em 07/12/2026 às 10:14' in a,'"Mensagem enviada automaticamente em 07/12/2026 às 10:14" ('+a.split('\n')[0]+')')
        ok('Abrir conversa' in a,'tem botão para abrir a conversa')
        r=await pg.locator('#list article[data-id=es-rolamento-eduardo]').inner_text()
        ok('respondeu em 07/12/2026 às 11:02' in r,'mostra quando respondeu')
        await pg.screenshot(path='/tmp/prospeccao-envio-auto.png',full_page=False)
        ok(not errs,'sem erro de JavaScript '+str(errs))
        await b.close()
    print('TUDO OK' if not falhas else 'ALGUM TESTE FALHOU');return 0 if not falhas else 1
raise SystemExit(asyncio.run(main()))
