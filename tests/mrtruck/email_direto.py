import os,asyncio,json,base64
AQUI=os.path.dirname(os.path.abspath(__file__))
__file__=os.path.join(AQUI,'busca_caminhao.py')
exec(open(__file__,encoding='utf-8').read().split('async def main():')[0])
D='/tmp/mrtruck-testes/email_direto';os.makedirs(D,exist_ok=True)
GURL='https://script.google.com/macros/s/TESTE/exec'
RECEBIDO=[]
async def google_falso(route):
    d=json.loads(route.request.post_data);pdf=base64.b64decode(d['pdf'])
    RECEBIDO.append({'para':d['para'],'assunto':d['assunto'],'nome':d['nome'],'pdf_ok':pdf[:5]==b'%PDF-','tam':len(pdf),'chave':d['k']})
    await route.fulfill(status=200,content_type='application/json',body=json.dumps({'ok':True,'restam':99}))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg,errs=await setup(b,{'width':1200,'height':900})
        await pg.context.route('**/firestore.googleapis.com/**',lambda r:r.fulfill(status=200,content_type='application/json',body='{}'))
        await pg.context.route(GURL,google_falso)
        await pg.evaluate(f"window.__EMAIL_URL='{GURL}'")
        await pg.fill('#iNum','4');await pg.fill('#iCliente','Adriano');await pg.fill('#veis [data-k=placa]','ADR4A04')
        await pg.fill('.ld[data-l=servico][data-i="0"]','Troca de embreagem');await pg.fill('.lv[data-l=servico][data-i="0"]','900')
        await pg.click('[data-act=salvar]');await pg.wait_for_timeout(600)
        async with pg.expect_download() as dl: await pg.click('[data-act=pdf]')
        await pg.wait_for_selector('#modal.show #emCli');await pg.wait_for_function("!document.querySelector('#bEm').disabled",timeout=20000)
        print('botão:',await pg.inner_text('#bEm'),'| link do Gmail aparece?',await pg.locator('[data-act=enviaGmail]').count())
        await pg.fill('#emCli','adriano@gmail.com');await pg.click('#bEm');await pg.wait_for_timeout(800)
        print('google recebeu:',RECEBIDO)
        print('aviso:',await pg.inner_text('#toast'),'| janela fechou:',await pg.locator('#modal.show').count()==0)
        print('errs',errs);await b.close()
asyncio.run(main())
