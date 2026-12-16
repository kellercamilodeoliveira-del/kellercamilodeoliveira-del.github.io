# Currículo do Veículo IMPRESSO: tem que mostrar a mão de obra (descrição do serviço) e as peças, um item por linha.
import os,asyncio
AQUI=os.path.dirname(os.path.abspath(__file__))
__file__=os.path.join(AQUI,'busca_caminhao.py')
exec(open(__file__,encoding='utf-8').read().split('async def main():')[0])
D='/tmp/mrtruck-testes/curriculo_impresso';os.makedirs(D,exist_ok=True)
SERV=['Teste eletrônico Vcads','Recondicionamento do motor completo','inclui: Remoção e instalação do cabeçote','Substituição das bronzinas de mancal e bielas','Substituição das bronzinas de comando','Pagamento em 3 vezes: 24/12, 24/01 e 24/02']
PECAS=['12 Litros de querosene limpeza de peças','8 Litros de ativado limpeza de peças','1/2 Tudo selante vedador alta performance motor','20 Litros anti congelante - aditivo agua','1 Válvula de alivio pressão de óleo motor']
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg,errs=await setup(b,{'width':1200,'height':900})
        await pg.fill('#iNum','21');await pg.fill('#iCliente','PICANHA - BOITUVA');await pg.fill('#veis [data-k=placa]','FHD4400')
        await pg.fill('#veis [data-k=modelo]','FH D13 * 440');await pg.fill('#veis [data-k=chassi]','760573')
        for i,t in enumerate(SERV):
            await pg.fill(f'.ld[data-l=servico][data-i="{i}"]',t)
        await pg.fill('.lv[data-l=servico][data-i="0"]','350');await pg.fill('.lv[data-l=servico][data-i="1"]','8500')
        for i,t in enumerate(PECAS):
            await pg.fill(f'.ld[data-l=pecas][data-i="{i}"]',t)
        await pg.fill('.lv[data-l=pecas][data-i="0"]','6500')
        await pg.keyboard.press('Escape')
        await pg.click('[data-act=salvar]');await pg.wait_for_timeout(500)
        await pg.click('[data-act=curriculo]');await pg.wait_for_timeout(300)
        await pg.evaluate("window.print=()=>{}")
        await pg.click('[data-act=imprimirCurr]');await pg.wait_for_timeout(400)
        cel=await pg.evaluate("[...document.querySelectorAll('#printArea .ctab td.cdesc')].map(td=>[...td.querySelectorAll('.ci')].map(e=>e.querySelector('span').textContent))")
        print('impresso:',cel)
        sub=await pg.evaluate("[...document.querySelectorAll('#printArea .csub')].map(e=>e.textContent)");print('subtotais:',sub)
        assert sub==['Total mão de obra: R$ 8.850,00','Total peças: R$ 6.500,00'],sub
        assert cel and cel[0]==SERV and cel[1]==PECAS, 'faltou mão de obra ou peças no impresso'
        assert await pg.evaluate("[...document.querySelectorAll('#printArea .ci.tlpag')].map(e=>e.textContent)")==[SERV[5]]
        await pg.emulate_media(media='print');await pg.set_viewport_size({'width':794,'height':1123})
        await pg.screenshot(path=f'{D}/impresso.png',full_page=False)
        await pg.pdf(path=f'{D}/impresso.pdf',format='A4')
        print('errs',errs);await b.close()
asyncio.run(main())
