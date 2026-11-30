# Botão "➕ Mais uma linha" (serviço e peças): dá para pôr quantas linhas precisar, salvar e gerar o PDF com todas.
import os,asyncio
AQUI=os.path.dirname(os.path.abspath(__file__))
__file__=os.path.join(AQUI,'busca_caminhao.py')
exec(open(__file__,encoding='utf-8').read().split('async def main():')[0])
D='/tmp/mrtruck-testes/mais_linhas';os.makedirs(D,exist_ok=True)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg,errs=await setup(b,{'width':412,'height':860},1,True) # celular
        await pg.context.route('**/firestore.googleapis.com/**',lambda r:r.fulfill(status=200,content_type='application/json',body='{}'))
        await pg.fill('#iNum','88');await pg.fill('#iCliente','Transportes Teste');await pg.fill('#veis [data-k=placa]','ABC1D23')
        n0=await pg.locator('.ld[data-l=servico]').count()
        for _ in range(20): await pg.click('[data-act=maisLinha][data-k=servico]')
        n1=await pg.locator('.ld[data-l=servico]').count()
        foco=await pg.evaluate("document.activeElement&&document.activeElement.dataset.i")
        print('linhas serviço:',n0,'->',n1,'| +20:',n1==n0+20,'| cursor na nova linha:',foco==str(n1-1))
        await pg.fill(f'.ld[data-l=servico][data-i="{n1-1}"]','Serviço da última linha');await pg.fill(f'.lv[data-l=servico][data-i="{n1-1}"]','250')
        await pg.fill('.ld[data-l=servico][data-i="0"]','Primeiro serviço');await pg.fill('.lv[data-l=servico][data-i="0"]','100')
        p0=await pg.locator('.ld[data-l=pecas]').count()
        for _ in range(5): await pg.click('[data-act=maisLinha][data-k=pecas]')
        p1=await pg.locator('.ld[data-l=pecas]').count()
        print('linhas peças:',p0,'->',p1,'| +5:',p1==p0+5,'| o que já estava escrito continua:',await pg.input_value('.ld[data-l=servico][data-i="0"]')=='Primeiro serviço')
        print('total:',await pg.inner_text('#T_geral'))
        await pg.screenshot(path=f'{D}/ficha.png',full_page=True)
        await pg.click('[data-act=salvar]');await pg.wait_for_timeout(600)
        async with pg.expect_download(timeout=20000) as dl:
            await pg.click('[data-act=pdf]')
        d=await dl.value;cam=f'{D}/os.pdf';await d.save_as(cam);dados=open(cam,'rb').read()
        print('pdf:',dados[:5]==b'%PDF-','| 1 página:',dados.count(b'/Type /Page\n')+dados.count(b'/Type /Page ')<=1 or dados.count(b'/Type /Page')-dados.count(b'/Type /Pages')==1)
        folha=await pg.inner_text('#printArea')
        print('última linha no PDF:','Serviço da última linha' in folha,'| total no PDF:','350,00' in folha)
        print('errs',errs);await b.close()
asyncio.run(main())
