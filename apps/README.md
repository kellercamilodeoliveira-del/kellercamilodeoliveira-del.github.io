# Apps dos clientes (mantidos pelo time de agentes)

Cada app tem duas pastas:
- `apps/<app>/` → versão OFICIAL, a que o cliente usa. Só muda depois que o cliente aprovar o teste.
- `apps/<app>-teste/` → versão de TESTE, onde o agente Mecânico aplica as alterações e manda o link pro cliente conferir.

Regras para o agente Mecânico:
1. Toda alteração começa na pasta `-teste`. Nunca editar a oficial direto.
2. Depois que o cliente aprovar: copiar os arquivos do teste pra oficial, MAS manter na oficial: o nome do banco offline (`indexedDB.open('checklist-frota',1)`), o título sem "TESTE", o manifest sem "TESTE", sem a faixa amarela de teste e o `PREFIXO` do sw.js da oficial. Subir a versão do cache (`VERSAO=PREFIXO+'vN'`) nas duas pastas a cada publicação, pra os celulares pegarem a versão nova.
3. Não mudar a configuração do Firebase, os nomes das coleções do Firestore nem o formato dos dados salvos sem passar pelo Keller (o teste grava no mesmo banco que o oficial).

## Checklist de Frota — Gers Florestal
- Oficial: https://kellercamilodeoliveira-del.github.io/apps/checklist-gers/
- Teste: https://kellercamilodeoliveira-del.github.io/apps/checklist-gers-teste/
- Regra fixa da Bracell/Gers: o cabeçalho dos checklists tem que manter escrito "GERS FLORESTAL" (e "Bracell" nos checklists da Bracell), mesmo com logos.
- Atualização automática (dez/2026): o app confere versão nova ao abrir, ao voltar para a tela e a cada 30 min, e recarrega sozinho (salvando o rascunho antes). Se a pessoa estiver no meio de um checklist, recarrega quando ela sair da tela ou voltar à lista. Basta subir a VERSAO do sw.js a cada publicação — ninguém precisa de link novo.
- Decisão do Keller (dez/2026): NÃO usar mais o Netlify para este app. Toda publicação é aqui no GitHub. O endereço antigo https://checklist-frota-keller.netlify.app está fora do ar (créditos do Netlify).
- Separação por cliente (dez/2026): botões no topo Bracell · Multibio / Lacan · Suzano · SSMA (`GRUPOS` e o campo `grupo` de cada checklist no `CK`). Ao escolher o cliente aparece a lista dos checklists dele; o formulário só abre quando a pessoa toca num checklist. O botão SSMA abre direto a "Inspeção de Segurança Florestal (SSMA)" (id `ssma`, 10 seções, 86 itens, montada a partir do relatório de inspeção de 26/11/26 que o Keller mandou). A antiga "Inspeção de Campo" (id `campo`, grupo `antigo`) saiu do menu mas continua no código para as inspeções já salvas abrirem e gerarem PDF certo — não apagar. Suzano (dez/2026): 9 checklists da planilha FOR.12.01.0006 versão 0 (Madeira, Munck, Carroceria, Comboio, Oficina, Prancha, Pipa, Basculante, Ellepot), com seções "Equipamento interditado" (IM) e "Manutenção programada" (MP), campos Núcleo/Placa/Motorista A-B-C-D, cabeçalho "Suzano" e campo `titulo` com o título da folha. Faltam (o Keller vai mandar os itens): Implementos, Ônibus-Micro-Van, Cabine Suplementar e Utilitários Leve da Suzano, e Cabine Suplementar da Bracell.

## Ponto Eletrônico (produto Keller IA, multiempresa)
- App: https://kellercamilodeoliveira-del.github.io/apps/ponto/
- Link do funcionário de cada empresa: `.../apps/ponto/?e=<id da empresa>` (aparece no painel do gestor).
- Firebase: projeto `escritorio-c3acb` (compartilhado), coleções `ponto_empresas` e `ponto_usuarios`. As regras desse app estão em `apps/ponto/firestore.rules` e foram somadas às regras do projeto (não substituir as dos outros apps).
- Administrador (master): keller_camilo@hotmail.com ou kellercamilodeoliveira@gmail.com, com e-mail confirmado.
- Teste: https://kellercamilodeoliveira-del.github.io/apps/ponto-teste/ (pasta `apps/ponto-teste/`, mesmo banco do oficial).
  Ao publicar o teste na oficial, manter na oficial: título sem "TESTE", sem a faixa amarela, manifest sem TESTE e `PREFIXO='ponto-oficial-'` no sw.js; subir a VERSAO nas duas.
- O app é um só para todas as empresas. Personalização de UMA empresa (logo, cor) vai no mapa `MARCAS` do index.html (chave = id da empresa) e no mapa `MARCAS` do `ponto.js` do motor, ou pela aba Empresa > Marca do próprio painel. Não fazer mudança que afete as outras empresas sem passar pelo Keller.
- Comprovante por WhatsApp: rota `/ponto/comprovante` do motor (repositório motor-whatsapp-keller-ia, arquivo ponto.js).
- Regras do Firestore do Ponto: `apps/ponto/firestore.rules` (só o Keller publica no Firebase; mudança de regra = escalar).
- Clientes: Betolub Serviços Automotivos (empresa `betolubservicosa-cmcx`), WhatsApp (14) 99119-9934 e (14) 99111-2441 (Fernando).
- Cadastro do colaborador: nome completo, CPF (campo `cpf`, formato 000.000.000-00; cadastros antigos podem ter `rg`) e WhatsApp com DDD.
- Jornada padrão por empresa: mapa `JORNADA_EMPRESA` no index.html (vale até o gestor salvar outra na aba Empresa). Betolub: seg–sex 08:30–12:00 e 13:30–18:00 (8h), sáb 08:00–13:00 (5h).
- Modo tablet (`?e=<empresa>&tablet=1`): só a tela de bater ponto, sem botão "Área do gestor". Para tirar um aparelho do modo tablet: abrir `.../apps/ponto/?tablet=0`.
- Quadro "Horários de hoje" ao lado do teclado (só no modo tablet): batidas feitas naquele tablet, guardadas só no aparelho (localStorage `ponto.quadro.<empresa>`); vermelho = fora da tolerância. Horários e tolerâncias no mapa `HORARIO_EMPRESA` e em `apps/ponto/horarios.json` (o motor lê esse arquivo a cada 10 min — mudar os dois juntos; Betolub: tolerância 10 min, saída do fim do dia 6 min); às 21:00 (`VIRADA_QUADRO`) o quadro passa para o dia seguinte. Avisos de horário no WhatsApp do gestor: `pontoAlertas.js` do motor.
- Painel (gestor e administrador): aba **Banco** = banco de horas acumulado mês a mês + PDF; no Relatório, tocar no dia permite **Editar** a hora de uma batida (guarda `tsOriginal`, `motivoEdicao`, `editado: true`), incluir ou apagar.
- Botão **⟳ Atualizar** no topo do painel e da lista de empresas: limpa o cache do app e recarrega. Quando sai versão nova (sw.js com VERSAO nova), o painel mostra o aviso "Tem versão nova do app" e o tablet recarrega sozinho quando ninguém está digitando.
- Começo da contagem do banco (aba Banco): mapa `INICIO_BANCO_EMPRESA` (Betolub = 2026-11-13, pra não contar os dias de instalação/teste) ou campo `inicioBanco` da empresa; botão "Zerar o banco de todos a partir de hoje". `inicioDe` = maior entre o início do funcionário e o início do banco da empresa.

## DuaPi.NFe — Nota fiscal eletrônica (produto Keller IA, multiempresa)
- App: https://kellercamilodeoliveira-del.github.io/apps/nfe/ (arquivo único `apps/nfe/index.html`).
- Emite NF-e modelo 55 DIRETO na Sefaz (sem Focus NFe nem serviço pago). Quem fala com a Sefaz é o motor (`nfe.js` do repositório motor-whatsapp-keller-ia), rotas `/nfe/...`.
- Empresa é criada pelo Keller no WhatsApp: `#nfe nova Nome` (gera código + senha). `#nfe empresas`, `#nfe senha código`.
- Certificado A1 e dados ficam no Firestore (coleção `config`, docs `nfe-emp-*` e `nfe-xml-*`), criptografados pelo cofre do motor.
- Começa em homologação (teste). Produção só depois de 1 nota de teste autorizada + digitar PRODUCAO.
- Versão 1: só Simples Nacional (CRT 1) e MEI (CRT 4). Regime normal (CRT 3) ainda não.
- Busca de CEP (ViaCEP), CNPJ e NCM (BrasilAPI) direto do navegador.

## MR Truck Service — Fichas (Pré Ordem de Serviço)
- App: https://kellercamilodeoliveira-del.github.io/apps/mrtruck/ (arquivo único `apps/mrtruck/index.html`).
- Cliente: MR Truck Service LTDA - ME (São Manuel-SP), oficina de caminhões Volvo.
- Ficha igual ao talão de papel; cada cliente tem cadastro com vários caminhões (botão "Adicionar mais um caminhão").
- O Nº da ordem de serviço é digitado à mão pelo dono (campo no canto direito da folha), obrigatório e sem repetir. Nada de número automático.
- Instala como aplicativo (PWA) no computador e no Android: botão azul "Instalar no computador" aparece sozinho no Chrome/Edge. Funciona sem internet (`sw.js`, `PREFIXO='mrtruck-'`; subir a VERSAO a cada mudança).
- Dados ficam só no aparelho (localStorage `mrtruck_ficha_papel_v1`), com cópia de segurança em Ajustes. Não mudar essa chave sem passar pelo Keller.

## Painel dos Sistemas (uso do Keller)
- Link: https://kellercamilodeoliveira-del.github.io/apps/painel/ (arquivo único `apps/painel/index.html`).
- Mostra todos os sistemas no ar ao mesmo tempo, em telinhas; clicar numa tela amplia (Esc ou "Voltar ao painel" volta). Bolinha verde = respondeu, vermelha = sem resposta (verifica a cada 1 min).
- Lista padrão no array `PADRAO` do index.html. Sistema novo do Keller → acrescentar lá (entra sozinho no painel dele). Sistema que sair do ar de vez → tirar de lá.
- O que o Keller marca/desmarca, a ordem e os extras ficam só no navegador dele (localStorage `painel-sistemas-keller-v1`).
- Motor do WhatsApp recarrega sozinho a cada 2 min (mantém o Render acordado e o status atualizado).
- DESDE 17/11/2026 o link oficial `apps/mrtruck/` é a versão com LOGIN na nuvem (mesmo código do `mrtruck-teste/`, que fica para testes). Oficina MR Truck cadastrada (`os_oficinas/mr-truck-service-f7ml`, status ativo; login do dono = e-mail do Fernando, que cria a própria senha pelo e-mail de redefinição).
- Versão de teste com LOGIN (modelo do Ponto): https://kellercamilodeoliveira-del.github.io/apps/mrtruck-teste/
  - Firebase `escritorio-c3acb`, coleções `os_oficinas/{oficina}/clientes|fichas` e `os_usuarios/{uid}` ({oficinaId, papel:'dono'}).
  - Administrador = mesma regra `pontoMaster()` do Ponto (o app descobre que é admin porque consegue listar `os_oficinas`; o e-mail não fica no código).
  - Painel do administrador: cadastrar oficina (cria login e senha da oficina), Liberar / Teste 7 dias / Bloquear, Ver fichas, Trocar senha.
  - Regras: `apps/mrtruck-teste/firestore.rules` — PUBLICADAS no Firebase em 16/11/2026, logo depois do bloco do Ponto.
  - Depois das regras publicadas e testado: copiar `mrtruck-teste/index.html` para `mrtruck/` (título sem TESTE, `PREFIXO='mrtruck-'` no sw.js, subir VERSAO). Na primeira entrada da oficina, as fichas guardadas no aparelho sobem sozinhas para a nuvem.
- ATUALIZAÇÃO AUTOMÁTICA (desde 18/11/2026): cada publicação do MR Truck precisa mudar `APP_VERSAO` no index.html E o `version.json` da mesma pasta (mesmo valor do VERSAO do sw.js). O app aberto confere a cada 3 min / ao voltar para a janela e se recarrega sozinho; se houver ficha sendo digitada, espera salvar. Sem mudar o version.json, ninguém recebe a versão nova até fechar e abrir.

## Controle de Estoque (apps/mrtruck-estoque)
- Sistema separado (link e ícone próprios), mesmo login e mesmos dados da oficina no Firebase.
- Produtos: `os_oficinas/{oficina}/estoque_produtos`; movimentos: `os_oficinas/{oficina}/estoque_movs` (quantidade = soma dos movimentos).
- Nas Fichas, a peça com código (ex.: digitar `15` ou `2x15` + Enter) dá baixa no estoque quando a OS é finalizada; reabrir/apagar a OS devolve as peças.
- Liberar/bloquear por oficina: campo `estoque` ('ativo' | 'bloqueado') no painel do administrador. Oficinas novas nascem com o estoque bloqueado; a MR Truck (sem o campo) está liberada.
- Publicar: aumentar `e<N>` em `APP_VERSAO` (index.html), `VERSAO` (sw.js) e `version.json`.

## Painel da Oficina (apps/mrtruck-painel)
Abre as Fichas (../mrtruck/) e o Controle de Estoque (../mrtruck-estoque/) lado a lado no computador, ao vivo. Mesmo login nas duas telas. Divisor arrastável, ampliar, trocar lados, um em cima do outro, tela cheia; dá para instalar como app no Chrome.

## MR Truck Service — pedidos de mudança pelo WhatsApp (modo "Keller aprova")
- Cliente: MR Truck Service (São Manuel-SP), contato Fernando, WhatsApp (14) 99766-5980. Cadastrado no motor com `modo: "keller"`.
- Neste cliente **quem aprova é o Keller**, não o cliente. O motor não fala nada com o Fernando. NUNCA use `mensagemCliente` nos pedidos dele (o motor recusa); use `mensagemKeller`.
- Pastas:
  - Fichas: teste `apps/mrtruck-teste/` → oficial `apps/mrtruck/`
  - Estoque: teste `apps/mrtruck-estoque-teste/` → oficial `apps/mrtruck-estoque/`
  - Painel (só moldura, abre os dois oficiais lado a lado): `apps/mrtruck-painel/`
- Links de teste: https://kellercamilodeoliveira-del.github.io/apps/mrtruck-teste/ e https://kellercamilodeoliveira-del.github.io/apps/mrtruck-estoque-teste/
- Fazer a mudança SÓ nas pastas de teste (as duas falam com o mesmo Firebase do oficial — não mudar coleções nem formato dos dados; a baixa no estoque é lida pelos dois apps).
- Testes automáticos (obrigatório antes de mandar pro Keller): `bash tests/mrtruck/rodar.sh` na raiz do repositório. Tem que terminar com "TUDO OK". Se a mudança quebrar um teste porque mudou de propósito um texto/botão que o teste procura, ajuste o teste junto.
- Publicar (só com o pedido "aprovado"): `bash scripts/publica-mrtruck.sh fichas|estoque|tudo`, conferir `git diff --stat`, rodar os testes com `FICHAS=mrtruck ESTOQUE=mrtruck-estoque bash tests/mrtruck/rodar.sh`, commit e push. Os aparelhos se atualizam sozinhos.
- Regras de negócio já decididas: número da OS digitado à mão, nunca repete nem pula; Orçamento = OS sem número; Lembretes por caminhão (placa/chassi); Estoque só tem cadastro de peça, mínimo/máximo, entrada ("chegou peça") e alerta — a saída é só pela OS finalizada (nada de baixa manual). Público: pessoas com pouca prática de celular/computador — botões grandes e texto simples.

## Prospecção Keller IA (uso interno do Keller — não é app de cliente)
- App: https://kellercamilodeoliveira-del.github.io/apps/prospeccao/ (PWA, instala no computador pelo botão "Instalar no computador").
- Lista de empresas encontradas: `apps/prospeccao/leads.json` (um objeto por empresa: id, n, f = oficina|logistica|estoque, c, e, t, w, p, o, x, s, ad, e pt = "grande" só nas empresas grandes). A busca automática diária ("Prospecção da região – oficinas, transporte e estoque") acrescenta empresas novas nesse arquivo e faz push; nunca apaga nem repete (confere nome e telefone).
- O app tem o Roteiro de abordagem (empresa pequena x empresa grande) e o filtro por porte (Todos / Pequenas / Grandes).
- Qualificação (dez/2026): cada empresa tem `q` = "A" (quente) | "B" (morna) | "C" (fria) e `qm` = motivo da nota em 1 frase (aparece como "Por que:" no cartão). Sem `q`, o app trata como "B". As quentes aparecem primeiro e há filtro por nota.
- Instagram: campo opcional `ig` com o @ da empresa (sem a arroba, ex. "bonatodiesel"). Com `ig`, o cartão mostra o botão do perfil e "Chamei no direct" (tira da lista). Sem `ig`, mostra "Achar Instagram" (pesquisa no Google). O Instagram não deixa robô abrir perfil nem mandar direct: o @ só entra quando aparece no site, no guia ou na busca da web.
- A busca automática pode acrescentar `ig` (e só `ig`) numa empresa que já está na lista, se achar o @ dela. Nenhum outro campo das antigas muda.
- Painel da busca (no topo do app): próxima busca, última busca, encontradas/quentes/contatadas nos últimos 7 dias, gráfico por dia (quentes/mornas/frias) e histórico. O histórico vem de `apps/prospeccao/buscas.json` (array; cada execução da busca acrescenta `{"data":"AAAA-MM-DD","hora":"HH:MM","novas":N,"A":n,"B":n,"C":n,"ig":n,"cidades":"..."}`, mesmo quando não acha nada). Sem esse arquivo, o app monta o histórico pelas datas `ad` do leads.json.
- "Melhores chances de fechar agora" (topo do app): as 5 empresas da lista com mais sinais (nota A/B/C, WhatsApp de celular, Instagram, prioridade 1, nova nos últimos 7 dias, grande com telefone), pela função `score()` do index.html.
- Questionário de diagnóstico: em cada empresa com WhatsApp, o botão "Mandar questionário" abre o WhatsApp do Keller com 5 perguntas prontas sobre a maior dor (perguntas por frente: oficina, logística, estoque; e um jogo próprio para empresa grande, falando com o supervisor). Quem envia é o Keller; o app não manda nada sozinho. Sem WhatsApp, o botão "Copiar questionário" copia o texto (para ligar ou mandar depois). As perguntas ficam no objeto `QZ` do index.html.
- Roteiro SPIN para ligar (cada cartão): abertura, Situação, Problema, Implicação e Necessidade, e fechamento pedindo reunião com dois horários. Desde dez/2026 cada empresa pode ter o campo `sp` no leads.json = {"S":[...],"P":[...],"I":[...],"N":[...]} com perguntas feitas pela busca para o PERFIL daquela empresa (o que ela faz, para quem atende, sinais achados); o cartão mostra "Roteiro SPIN feito para esta empresa". Sem `sp`, usa o roteiro geral da frente (objeto `SPIN` do index.html). Pedido do Keller: as perguntas não devem ser as prontas do slide dele; cada uma conforme o perfil. A busca automática pode acrescentar `sp` (e `ig`) nas empresas antigas. "Copiar roteiro" copia tudo com nome e telefone.
- ENVIO AUTOMÁTICO PARA OS LEADS QUENTES (pedido do Keller em 06/12/2026; FEITO e ligado em 06/12/2026). Decisões do Keller: manda pelo número atual dele (o mesmo do motor; ele sabe que, se o WhatsApp bloquear, param também o Ponto, o Mecânico e a MW Safety) e até **50 mensagens por dia** (subiu de 20 para 50 no mesmo dia). Quem responder conversa direto com o Keller.
  - Motor (repositório motor-whatsapp-keller-ia, arquivo `prospeccaoEnvio.js`, detalhes no README dele): POST /prospeccao/enviar (cabeçalho x-time-key) com {id, empresa, numero, texto} ou {itens:[...]}. Só celular BR; nunca repete o mesmo número nem o mesmo id; recusa cliente de sistema, ignorado e o número do Keller; seg a sex 8h–18h; até 50 por dia; fila com intervalo aleatório de 6 a 14 min (com 8 a 20 min não cabiam 50 no dia). Confere se o número tem WhatsApp antes. GET /prospeccao/enviados é público (sem telefone nem texto). Número de lead que responder NÃO entra no atendente automático nem vira pedido do Mecânico: o motor só avisa o Keller ("📩 <empresa> respondeu a prospecção", com o texto e o wa.me). Recusa ("não", "parar", "sem interesse") = "🚫 ... pediu para não receber mais" e nunca mais manda. Comandos no WhatsApp do Keller: #prospeccao, #prospeccao parar, #prospeccao ligar.
  - Texto: apresentação curta do Keller (Embraer, Areiópolis) + 2 ou 3 perguntas tiradas do roteiro `sp` daquela empresa + a linha "Se não fizer sentido para vocês, é só me avisar que não mando mais." (o motor acrescenta essa linha se faltar).
  - Busca automática (tarefa "Prospecção da região – oficinas, transporte e estoque", seg a sáb 7h41): depois de gravar as novas, manda para o motor as de nota A com celular (depois as B com celular e mais sinais), só as que ainda não foram enviadas, até preencher as vagas do dia (campo `vagas` da resposta do motor). No sábado a fila espera até segunda 8h.
  - App: lê /prospeccao/enviados a cada 2 min. Enviada = sai da lista para contatar e aparece em "Já contatadas" com "📤 Mensagem enviada automaticamente em <data> às <hora>" (e "📩 respondeu em ..." ou "🚫 pediu para não mandar mais"). Na fila = etiqueta "📤 Na fila do envio automático". Painel mostra "📤 Envio automático: X/50 hoje · Y na fila". Teste: `python3 tests/prospeccao/envio_auto.py` (tem que terminar com "TUDO OK").
- PERFIL DAS EMPRESAS (pedido do Keller em 08/12/2026: "só empresas igual já conversamos"): só entram oficinas de CAMINHÃO / diesel / linha pesada (inclui tacógrafo, molas, bomba injetora, cardan, freios e hidráulica de caminhão), transportadoras e frotas (carga, agrícola/florestal), e empresas com estoque/almoxarifado (autopeças — principalmente de caminhão —, peças de trator, rolamentos, distribuidoras, atacados, materiais de construção, madeireiras, supermercados) e as empresas grandes. NÃO entram: oficina mecânica de carro, auto center, auto elétrica, funilaria/pintura, lava-rápido, adega, loja de máquinas/piscinas e empresa cujo ramo não dá para confirmar. Na dúvida, não entra.
- Status (contatada / descartada) e empresas adicionadas à mão ficam no Firebase `escritorio-c3acb`, no documento `os_oficinas/keller-ia-prospeccao` (subcoleções `status` e `extras`). Usa as mesmas regras das Fichas de Serviço: o administrador é o mesmo do Ponto; cada pessoa liberada é um `os_usuarios/{uid}` com `oficinaId: 'keller-ia-prospeccao'`. Esse documento aparece na lista de oficinas do painel do MR Truck como "Keller IA – Prospecção (não é oficina)": não mexer nele por lá.
- Quem libera acesso: o Keller, na parte "Quem tem acesso" do próprio app.
- FRENTES DE SERVIÇO (pedido do Keller em 10/12/2026: "mesmo esquema" para outras empresas): `f` = "foto" (foto e filmagem de aniversário, casamento, formatura), "restaurante", "odonto" (dentistas) e "salao" (salões e cabeleireiros); prefixos de id "fo", "re", "od", "sa". Botões próprios na barra do app, roteiro SPIN/questionário próprios (objetos `SPIN` e `QZ`) e a abordagem NÃO fala de Embraer nem de almoxarifado: "Sou o Keller, de Areiópolis. Monto atendentes de IA para o WhatsApp de empresas da região." Oferta = atendente de IA no WhatsApp (orçamento na hora + Checklist de Briefing; pedido/reserva; agenda com confirmação na véspera; agenda com lembrete e chamada de quem sumiu). Busca automática separada: "Prospecção da região – foto, restaurantes, dentistas e salões" (seg a sáb 6h47), grava no MESMO leads.json/buscas.json e manda no máximo 25 por dia para o motor, para sobrar vaga para a busca das 7h41. Para essas frentes, a regra de perfil "só caminhão/transporte/estoque" acima não vale. Teste: `python3 tests/prospeccao/servicos.py`.

## Prospecção Duo Studio BK (cliente da Keller IA, dez/2026)
- App: https://kellercamilodeoliveira-del.github.io/apps/prospeccao-duostudio/ (PWA; cópia do app "Prospecção Keller IA", com a marca da Duo Studio BK — empresa de fotografia e produção de vídeos de Botucatu, para momentos especiais e para divulgar negócios; slogan "registrando momentos, eternizando histórias"). Pedido do Keller em 10/12/2026.
- Quem a Duo prospecta (empresas, nunca pessoa física): `f` = "casamento" (cerimonialistas/assessorias, espaços e chácaras de casamento, lojas de noiva e aluguel de trajes, decoração de casamento), "formatura" (escolas particulares, cursinhos, cursos técnicos, faculdades, empresas/comissões de formatura, escolas de dança), "festa" (buffets e casas de festa infantil, salões de festa, decoradoras de festa) e "empresa" (empresas com eventos: inauguração, confraternização, conteúdo para Instagram). Prefixos de id: "ca", "fm", "fe", "em". Abordagem: parceria de indicação (casamento/festa) e pacote para a turma (formatura).
- Lista em `apps/prospeccao-duostudio/leads.json` (mesmos campos do leads.json do Keller, mais `msg` = mensagem pronta de WhatsApp feita pela busca para aquela empresa). Histórico em `buscas.json`. Busca automática: tarefa "Prospecção Duo Studio BK" (seg a sáb 6h21).
- Botão "Mandar mensagem": abre o WhatsApp de quem está usando o app (o celular da Duo) com a mensagem pronta (`msg`, ou a geral da frente no objeto `MSG`). Envio AUTOMÁTICO pelo WhatsApp da Duo, (14) 99659-6289 (desde 10/12/2026): segundo WhatsApp no motor (`contaExtra.js`, rotas `/contas/duo/...`), até 30 por dia, seg a sex 8h–18h; a busca diária manda as quentes para `/contas/duo/prospeccao/enviar` e o app lê `/contas/duo/prospeccao/enviados` (`MOTOR` no index.html). Quem responder: aviso no WhatsApp da Duo, na conversa dela com ela mesma.
- Status e acessos: Firebase `escritorio-c3acb`, documento `os_oficinas/duostudio-prospeccao` (aparece na lista de oficinas do MR Truck como "Duo Studio BK – Prospecção (não é oficina)": não mexer por lá). Administrador = Keller; ele libera o acesso das pessoas da Duo em "Quem tem acesso". Teste: `python3 tests/prospeccao-duostudio/app.py`.

## Radar de Imóveis Botucatu — demonstração para cliente de imobiliária (dez/2026)
- Demo: https://kellercamilodeoliveira-del.github.io/apps/radar-imoveis/ (arquivo único `apps/radar-imoveis/index.html`).
- Ideia: o comprador vem até a imobiliária (anúncio só para Botucatu no Instagram/Facebook levando para a página). Ele conta o que procura (tipo, bairros, faixa, quartos, pagamento, prazo), autoriza o contato pelo WhatsApp (LGPD) e vê na hora os imóveis que combinam. Gancho "torneira aberta": calcula quanto o aluguel dele soma em 10 anos.
- Aba "Painel do corretor": cadastros com nota A (crédito aprovado/à vista ou até 3 meses), B, C (só pesquisando) e quantos imóveis da carteira combinam.
- Demo: imóveis e clientes de exemplo fictícios; cadastros só no navegador (localStorage `radarImoveisDemo`); botão do WhatsApp vai para o número do Keller. Versão real: Firebase + motor de WhatsApp separado, no número da imobiliária (não no do Keller).
- Não fazer prospecção ativa de pessoa física (pegar celular de pessoas e mandar mensagem sem autorização): LGPD e bloqueio do WhatsApp.

## Alerta de Vencimentos SST — demonstração para a Gers Florestal
- Demo: https://kellercamilodeoliveira-del.github.io/apps/alerta-vencimentos/ (arquivo único `apps/alerta-vencimentos/index.html`).
- Controla vencimento de ASO, treinamentos (NR-31, NR-35, NR-12…), PGR, PCMSO e PPP, com resumo para WhatsApp.
- Dados de exemplo fictícios; o que o usuário lança fica só no navegador dele (localStorage `alertaVenc1`). Ainda sem Firebase nem envio automático pelo motor.

## Registro EPI por Foto (produto Keller IA, multiempresa) — GERS usa
- Oficial: https://kellercamilodeoliveira-del.github.io/apps/registro-epi/ (pasta `apps/registro-epi/`, `PREFIXO='epi-foto-oficial-'` no sw.js).
- Decisão do Keller (dez/2026): NÃO usar mais o Netlify para este app. Toda publicação é aqui no GitHub (teste em `apps/registro-epi-teste/`, oficial em `apps/registro-epi/`).
- Endereço antigo (congelado, o Netlify recusa publicar — mesma situação de créditos do checklist antigo): https://registro-epi-foto.netlify.app — mesmo banco, então os dados aparecem nos dois.
- Teste: https://kellercamilodeoliveira-del.github.io/apps/registro-epi-teste/ (pasta `apps/registro-epi-teste/`, MESMO banco Firebase do oficial — o que registrar no teste vale de verdade).
- Versão de dez/2026: abas Painel · Materiais · Equipe + uma aba por frente. Frentes da GERS: Multibio / Lacan, Suzano, Bracell (padrão em `ABAS_PADRAO_GERS`; cada empresa pode trocar em Equipe → Frentes, salvo em `empresas/<id>.frentesAbas`).
- sw.js do teste usa `PREFIXO='epi-foto-teste-'` e só apaga caches com esse prefixo (o site tem outros apps no mesmo domínio).

## Quadro de Tarefas (produto Keller IA, multiequipe)
- App: https://kellercamilodeoliveira-del.github.io/apps/tarefas/ (arquivo único `apps/tarefas/index.html`). Primeira equipe: a do Thiago.
- NÃO tem regras próprias no Firebase: usa as coleções e regras das Fichas do MR Truck (`escritorio-c3acb`).
  - Equipe = documento em `os_oficinas` com `tipo:'quadro'` e `membros:[{uid,nome,ativo}]`; status ativo|teste|bloqueado e fimTeste como as oficinas.
  - Tarefas em `os_oficinas/{equipe}/tarefas/{id}`.
  - Pessoa = `os_usuarios/{uid}` com `papel:'tarefas'`, `oficinaId` e `equipeId` = equipe. Pessoa bloqueada: `ativo:false` e `oficinaId:''` (as regras do MR Truck cortam o acesso).
  - Os painéis do MR Truck (Fichas e Estoque) escondem os documentos com `tipo:'quadro'` da lista de oficinas.
- Administrador = regra `pontoMaster()` (keller_camilo@hotmail.com ou kellercamilodeoliveira@gmail.com). Painel: criar equipe, Liberar / Teste 7 dias / Bloquear, liberar o login de cada pessoa, bloquear/liberar pessoa, mandar troca de senha, abrir o quadro de qualquer equipe.
- Tarefa: título, responsável, prazo, status, progresso, Andamento (com data, hora e quem fez), Lembretes (vencidos no topo) e Comentários.
- Aviso no WhatsApp: ao fechar uma tarefa nova (ou trocar o responsável), o app chama `POST /tarefas/aviso` do motor (motor-whatsapp-keller-ia, arquivo tarefas.js) com o login da pessoa; o motor manda no WhatsApp do responsável. O WhatsApp de cada pessoa fica em `membros[].wa` (cadastrado em Pessoas e acessos).
- O aviso mostra na própria tarefa se foi enviado ou por que não foi ("WhatsApp: …"), com "Tentar de novo". O aviso também sai se a pessoa sair do app com a tarefa aberta. Quem tinha WhatsApp só no cadastro (liberados antes do aviso) é acertado sozinho quando o administrador ou a própria pessoa abre o app.
- Elogios: aba "Elogios" na tarefa (👍 Joinha, 👏 Parabéns, 🌟 Mandou bem + texto) e botão "👍 Dar joinha" nos cartões concluídos. Fica em `tarefas/{id}.elog[]` ({id,d,tipo,por,porUid,txt}) e vai no WhatsApp de quem fez (motor `/tarefas/elogio`). Tarefa concluída abre direto na aba Elogios.
- Instalar como app: botão "Instalar app" no topo e no login (Android/computador instala direto; iPhone mostra o passo a passo do Safari).
- Publicar: subir `APP_VERSAO` (index.html), `VERSAO` (sw.js) e `version.json` com o mesmo valor (t2, t3…). O app aberto se atualiza sozinho.

## CRM (produto Keller IA, multiempresa) — primeira empresa: GERS Florestal
- App: https://kellercamilodeoliveira-del.github.io/apps/crm/ (arquivo único `apps/crm/index.html`).
- Demonstração sem login (dados fictícios, nada é salvo): https://kellercamilodeoliveira-del.github.io/apps/crm/?demo=1
- Quem usa na GERS: diretoria / gerência. Acompanha Contratantes (Bracell, Suzano, Multibio / Lacan), Produtores rurais/fazendas e Fornecedores/parceiros.
- Abas: Painel (indicadores + "Para fazer" + resumo no WhatsApp) · Negócios (funil: Contato inicial, Proposta enviada, Negociação, Fechado, Perdido) · Contratos (aviso antes de vencer: 30/60/90/120/180 dias) · Ocorrências (reclamação, pendência, não conformidade, solicitação, elogio) · Cadastros (contatos, histórico de ligações/reuniões/visitas com próximo retorno).
- Receita = contratos de contratantes; contratos de fornecedores e produtores (arrendamento) contam como custo.
- NÃO tem regras próprias no Firebase: usa as coleções e regras das Fichas do MR Truck (`escritorio-c3acb`), igual ao Quadro de Tarefas.
  - Empresa = documento em `os_oficinas` com `tipo:'crm'` e `membros:[{uid,nome,ativo}]`; status ativo|teste|bloqueado e fimTeste.
  - Dados em `os_oficinas/{empresa}/crm_contas | crm_oport | crm_contratos | crm_ocorr | crm_ativ`.
  - Pessoa = `os_usuarios/{uid}` com `papel:'crm'`, `oficinaId` e `equipeId` = empresa.
  - Os painéis do MR Truck (Fichas e Estoque) escondem `tipo:'crm'` (e `tipo:'quadro'`) da lista de oficinas.
- Administrador = regra `pontoMaster()`. Painel: criar empresa (opção de já cadastrar Bracell, Suzano e Multibio / Lacan), Liberar / Teste 7 dias / Bloquear, liberar login de cada pessoa, abrir o CRM de qualquer empresa.
- Publicar: subir `APP_VERSAO` (index.html), `VERSAO` (sw.js, `PREFIXO='crm-'`) e `version.json` com o mesmo valor (c2, c3…). O app aberto se atualiza sozinho.

## Votação por Link (produto Keller IA)
- App: https://kellercamilodeoliveira-del.github.io/apps/votacao/ (arquivo único `apps/votacao/index.html`). Sem login: quem cria recebe o link de votar e o link do painel (`?v=<id>&k=<chave>`); quem vota usa só `?v=<id>`.
- Dados: Firebase `escritorio-c3acb`, coleção `config` (já liberada para leitura e escrita pública, a mesma que o motor usa), documentos `votacao-<id>`. Campos: `tipo:'votacao'`, `pergunta`, `descricao`, `opcoes` (lista), contadores `v0`, `v1`… e `total` (somados com increment), `aberta`, `resultado` ('sempre' | 'fim'), `adminHash` (sha256 da chave do painel), `criado`. Nenhuma regra nova no Firebase.
- Um voto por aparelho (localStorage `votou-<id>`). Serve para enquetes e decisões do dia a dia; NÃO é votação oficial/secreta com identificação do eleitor.
- Painel: resultado ao vivo (atualiza a cada 3 s), copiar link, mandar no WhatsApp, QR Code, encerrar/reabrir, resultado no WhatsApp. "Minhas votações" fica no aparelho de quem criou (localStorage `votacoes-keller-v1`).

## Notinha Fácil — orçamentos, vendas, OS, recibos e gastos (produto Keller IA)
- App: https://kellercamilodeoliveira-del.github.io/apps/notinha/ (arquivo único `apps/notinha/index.html`).
- Feito em dez/2026 para um cliente que achou o N2Invoice difícil: mesmas funções principais (Orçamento, Venda, Ordem de Serviço, Recibo, Gasto, Clientes, painel do mês), mas simples a ponto de uma criança usar. Manter assim: botões grandes, passos numerados, poucas palavras.
- Orçamento aprovado vira Venda ou OS; Venda/OS paga gera Recibo (recibo com `origem` não conta de novo no caixa). Recibo sai com valor por extenso.
- Mandar no WhatsApp (wa.me com o texto do papel) e Imprimir/Salvar PDF (impressão do navegador, só o papel).
- Dados ficam só no aparelho (localStorage `notinha-facil-v1`), com cópia de segurança em ⚙️ Minha empresa. Não mudar essa chave sem passar pelo Keller.
- Botão "Só quero ver um exemplo" na primeira tela, para demonstração ao cliente.
- PWA: `sw.js` com `PREFIXO='notinha-'`. A cada publicação subir APP_VERSAO (index.html), VERSAO (sw.js) e version.json com o mesmo valor.

## Caixa Livre — autoatendimento para supermercado (produto Keller IA, dez/2026)
- App: https://kellercamilodeoliveira-del.github.io/apps/caixa-livre/ (arquivo único `apps/caixa-livre/index.html`).
- Para os dias de folga da equipe (fim da 6x1): o cliente passa os produtos, paga no Pix (QR gerado na tela, direto na chave do mercado) ou na maquininha, e leva o comprovante.
- Leitor de código de barras USB/Bluetooth (tipo teclado) funciona sem configurar; também lê pela câmera (`html5-qrcode.min.js`, copiado do npm 2.3.9) e tem "Digitar código". QR do Pix: `qrcode.js` (qrcode-generator 2.0.4).
- Etiqueta da balança (começa com 2): código e valor configuráveis (padrão 2 + código 5 dígitos + 0 + valor 5 dígitos + dígito).
- Regras: limite de itens, produto com "fiscal" (bebida) ou acima do valor configurado precisa da senha do fiscal; "Chamar fiscal" toca alerta e mostra faixa até o fiscal digitar a senha.
- Funcionamento: sempre ligado ou só nos dias/horários de folga (Configurações), com botão "Liberar hoje".
- Área do gerente (engrenagem, senha inicial 1234): resumo do dia, produtos (cadastro + importar CSV `código;nome;preço;código_balança;fiscal`), vendas (exportar CSV), ocorrências, configurações, cópia de segurança.
- Modo demonstração (ligado por padrão): produtos de teste e pagamento aprovado sozinho em 6 s. Sem chave Pix cadastrada, o QR sai com chave inválida e o selo "EXEMPLO · NÃO PAGUE".
- Dados ficam só no aparelho (localStorage `caixalivre.*.v1`). Não mudar essas chaves sem passar pelo Keller.
- Pix automático (versão c2): Configurações › "Pix automático (Mercado Pago)". O gerente cola o Access Token de produção da conta Mercado Pago DO MERCADO; o motor (`caixa.js`, rotas `/caixa/*`) confere, guarda o token criptografado em `config/caixa_<loja>` e devolve ao totem só `loja` + `chave` (hoje em `CFG.reg`). Cada compra cria um Pix no Mercado Pago (vence em 30 min); o totem consulta a cada 3 s e fecha a venda sozinho quando vem `approved` com o valor certo. "Voltar" cancela o Pix (se já tinha sido pago, fecha a venda). Sem Pix automático conectado, vale o Pix manual (chave estática + fiscal confirma).
- Versão c3 (dez/2026):
  - Tirar produto errado: botão "✕ Tirar" em cada item e "↩ Passei errado" (tira o último), com confirmação; sem senha por padrão (opção em Configurações), sempre registrado em Ocorrências.
  - Comprovante: "Receber no WhatsApp" (teclado numérico na tela; o motor manda pelo WhatsApp conectado nele, rota `/caixa/comprovante`, o número não fica guardado), "Imprimir no papel" (bobina 80 ou 58 mm) e QR Code que abre `comprovante.html` no celular do cliente (dados compactados no próprio link, sem servidor).
  - O registro do totem no motor fica em `CFG.reg` {loja,chave} (antes ficava em `CFG.mp`; migra sozinho). `CFG.mp` agora só guarda {conta,teste}.
  - Computador do caixa do mercado: aba "Instalar no totem" baixa "Abrir Caixa Livre.bat" (Chrome ou Edge em tela cheia com `--kiosk-printing`, imprime direto na impressora padrão).
  - Importação de produtos aceita a exportação do sistema do mercado: Excel (.xlsx, `xlsx.mini.min.js` do npm xlsx 0.18.5, carregado só na importação) ou CSV/TXT em qualquer separador e em ANSI; acha as colunas pelo título (código de barras/EAN, descrição, preço de venda, PLU/balança).
  - Vendas › "Baixa de estoque do dia": CSV `codigo;descricao;quantidade;unidade;valor_total` para importar no sistema do mercado.
- Versão c4: "Resumo e mais vendidos" mostra o ranking dos produtos que mais saem (hoje, 7 ou 30 dias; mais vendidos = em mais compras, ou mais faturam) com exportação CSV. Relatório diário no WhatsApp do dono (Configurações: número + horário, padrão 21:00; `CFG.relZap`, `CFG.relHora`, dias enviados em `CFG.relDias`): o totem manda sozinho pela rota `/caixa/relatorio` do motor; se estava desligado, manda o de ontem quando ligar. Parado no modo demonstração (só pelo botão).
- Versão c5 (otimização): busca de produto por índice (Map; 20 mil produtos ≈ 0,01 ms por leitura) e importação sem laço duplo; "Finalizar" já mostra o QR do Pix (`CFG.pixDireto`, cartão num botão); bipar na tela final começa a próxima compra na hora; Pix automático espera no máximo 25 s e, se o motor falhar ou o caixa estiver sem internet, cai no Pix pela chave (`CFG.chavePix`, fiscal confere). Preços sozinhos (`CFG.vinc`): aba Produtos liga o arquivo que o sistema do mercado exporta (File System Access, handle guardado no IndexedDB `caixalivre`/`kv`/`vincArquivo`; só Chrome/Edge de computador) ou um link https; confere a cada 5 min e quando a tela volta; importa só se o arquivo mudou; não apaga produto que saiu da lista; se o navegador pedir permissão de novo, aparece "Reativar". Importar lista de verdade apaga os produtos de teste.
- Versão c6 / teste t7 — link de demonstração para mandar ao dono do mercado: https://kellercamilodeoliveira-del.github.io/apps/caixa-livre/?demo (no teste: `caixa-livre-teste/?demo`). Abre direto, sem senha: dados próprios (`caixalivre-demo.*` / `caixalivre-teste-demo.*`, IndexedDB `…-demo`), nada ligado ao motor (sem Pix automático, sem relatório) nem ao sistema do mercado, sempre aberto, pagamento aprova sozinho, 30 dias de vendas de exemplo já carregados (painel do dono não abre vazio). Faixa escura embaixo com "Ver painel do dono" (entra na área do gerente sem senha só nesse link) e "Voltar ao caixa". O link normal (sem `?demo`) continua igual.
- Ainda não tem: integração da maquininha (TEF; cartão continua com o fiscal confirmando fora do modo demonstração) e emissão de NFC-e (comprovante atual não é documento fiscal; próxima etapa via DuaPi.NFe).
- PWA (`sw.js`, `PREFIXO='caixalivre-'`). A cada publicação: subir APP_VERSAO, a VERSAO do sw.js e o version.json (mesmo valor); o totem atualiza sozinho quando está na tela inicial.
- Teste: https://kellercamilodeoliveira-del.github.io/apps/caixa-livre-teste/ (pasta `apps/caixa-livre-teste/`). DIFERENTE dos outros apps: o teste usa chaves e banco PRÓPRIOS (`caixalivre-teste.*` no localStorage e IndexedDB `caixalivre-teste`), para não mexer nos dados de um totem oficial aberto no mesmo navegador. Ao passar o teste para a oficial, voltar para `caixalivre.*` e `caixalivre`, tirar a faixa amarela e o "TESTE" do título/manifest, `PREFIXO='caixalivre-'` no sw.js e subir APP_VERSAO/VERSAO/version.json.
- Câmera de conferência com IA (só no teste, versão t6, dez/2026): arquivo `olho.js` + aba "Câmera IA" na área do gerente (`CFG.olho`). Uma webcam comum olha só a área da sacola (retângulo marcado na prévia). No aparelho, conta os movimentos na sacola e compara com as leituras (+ "movimentos extras aceitos", padrão 1); movimento a mais = aviso gentil na tela, foto guardada no IndexedDB (40 últimas, lista em `caixalivre(-teste).olhofotos.v1`) e registro em Ocorrências (tipo `camera`, com "Ver foto"). No "Finalizar", manda até 3 fotos (área da sacola agora + suspeitas) e a lista da compra para o motor, rota `/caixa/conferir` (Groq visão, modelo `GROQ_MODELO_VISAO`, padrão `qwen/qwen3.8-27b`; o motor não guarda as fotos). Se a IA vê produto fora da lista: "Voltar e passar", "Chamar o fiscal" ou "Fiscal: liberar" (senha). Sem internet/IA: deixa pagar e registra, ou pede o fiscal (opção). A tela inicial avisa o cliente que tem câmera (LGPD). O leitor pela câmera ("Usar câmera") pausa a câmera de conferência enquanto está aberto.

## Roteiro SPIN — visitas a supermercados (Keller IA, uso do Keller, dez/2026)
- `apps/roteiro-spin/`: formulário do roteiro SPIN focado na escala 5x2 (mesmas perguntas do deck "Roteiro SPIN: Caixa Livre para supermercados"). Uma ficha por mercado, 16 perguntas (S, P, I, N) com campo de resposta, salvamento automático no aparelho (`localStorage` `roteirospin.visitas.v1`), botão Salvar, envio do resumo pelo WhatsApp (compartilhar), PDF (impressão), planilha CSV de todas as visitas e cópia de segurança/restauração em JSON. Funciona sem internet depois de aberto uma vez.
- A cada publicação: mudar APP_VERSAO, a VERSAO do sw.js e o version.json (mesmo valor). Está no Painel dos Sistemas (`roteirospin`).

## Comprovante de Entrega (Keller IA, uso do Keller)
- App: https://kellercamilodeoliveira-del.github.io/apps/comprovante-entrega/
- Registra entrega de produtos (luvas/EPI) em mercados: cliente, produtos, foto, nome e assinatura de quem recebeu, GPS; gera PDF com código de verificação e envia pelo WhatsApp. Tem histórico, relatório por período e cópia de segurança.
- Dados ficam só no celular (IndexedDB `comprovante-entrega`, ajustes em localStorage `ce_cfg2`). Não mudar esses nomes, senão o histórico some.
- Funciona sem internet depois de aberto uma vez (sw.js). Subir a VERSAO do sw.js a cada publicação.

## Horário Certo — Agenda online (DEMONSTRAÇÃO para vender)
- Link: https://kellercamilodeoliveira-del.github.io/apps/agenda/ (painel direto: `?dono=1`). Arquivo único `apps/agenda/index.html`.
- Dez/2026: app EXCLUSIVO da Império Al Capone Barbershop (logo em `apps/agenda/logo-branco.png`, ícones do app com o logo, visual preto). Sem avaliações nem endereço inventados. O início já é a página dela. Só corte de cabelo, barba e sobrancelha. Começa com 1 barbeiro (Diego); o dono acrescenta outros na aba **Equipe** do painel (nome, função, serviços, atendendo ou não), salvo em `DB.equipe`. localStorage `horario-certo-demo-v3`.
- Pagamento antes de ir (dez/2026): chave "Cobrar antes do atendimento" em Preços e pagamento (`DB.pag[id].antes`, ligada por padrão). Ligada: some a opção "pagar na barbearia"; o link de pagamento aparece logo após agendar, no início do app, em Meus horários, na mensagem do assistente, no lembrete e no botão "Mandar link de pagamento" do painel.
- Comprovante no celular (dez/2026): ao pagar, o comprovante (código, serviço, data, valor, endereço) aparece como mensagem de WhatsApp para o número de quem agendou, com "Salvar na agenda do celular" (.ics) e "Guardar no meu WhatsApp". Se veio do assistente, o comprovante entra na conversa e o dono vê o aviso de pagamento. No demo o envio é simulado; no real quem manda é o motor do WhatsApp.
- Stone (dez/2026): o dono tem maquininha Stone. Em Preços e pagamento escolhe a maquininha e cola um Link de Pagamento da Stone por serviço (`DB.pag[id].links[servico]`), criado no app da Stone (Link de Pagamento → Criar link). O botão do cartão abre o link do serviço. Pix continua pela chave Pix (QR próprio, sem taxa). Confirmação automática exigiria Pagar.me (API + webhook) no motor.
- Apresentação para o dono da barbearia (dez/2026): https://kellercamilodeoliveira-del.github.io/apps/agenda/apresentacao/ (12 slides, rola para baixo ou setas; telas reais em `apresentacao/img/`, tiradas do app com Playwright).
- Dias (dez/2026): segunda a quinta com hora marcada; sexta e sábado por ordem de chegada (quem chegar corta), domingo fechado. `DIAS_AG=[1,2,3,4]`, o dono muda na aba Equipe → "Dias com hora marcada" (`DB.diasAg`). App não oferece horário nesses dias e o assistente responde que é por ordem de chegada.
- Inspirada no Booksy: cliente busca, escolhe serviço/profissional/horário livre e agenda; "Meus horários" (remarcar, cancelar, avaliar, agendar de novo); Painel do dono com agenda por profissional, clientes e lembretes no WhatsApp.
- Dez/2026 (v2): aba **WhatsApp** no painel = simulador do assistente do WhatsApp do salão (só responde sobre horário, preço e pagamento; família/fornecedor fica em silêncio; se o dono responder, pausa 30 min). Marca, remarca e cancela direto na agenda e manda o link de pagamento (`?pagar=<id>`). Aba **Preços e pagamento**: tabela editável (`DB.precos`), chave Pix do salão (QR Code Pix com valor, padrão BR Code do BC, sem taxa) e link de cartão da maquininha (Mercado Pago/InfinitePay etc.). Cliente vê a aba "Tabela de valores" e paga por Pix, débito ou crédito. Ainda é DEMO: ligar ao WhatsApp real precisa do motor + QR do celular do dono.
- Dados de exemplo gerados no navegador (4 estabelecimentos fictícios); o que a pessoa testa fica só no aparelho (localStorage `horario-certo-demo-v1`). Sem login e sem banco. Não é sistema de cliente em produção.

## Assinatura de contratos (Keller IA)
- App: https://kellercamilodeoliveira-del.github.io/apps/assinatura/ (arquivo único `apps/assinatura/index.html`, sem banco de dados e sem login).
- O contrato e as assinaturas viajam dentro do próprio link (depois do `#`) e ficam no aparelho de quem abriu (localStorage `ass:<código>`). Nunca colocar contrato, nome ou CPF de cliente neste repositório: ele é público.
- Links do mesmo contrato abertos no mesmo aparelho juntam as assinaturas. Não mudar o formato do link (`codifica`/`decodifica`, `base()`): os links já enviados precisam continuar abrindo.

## Minhas semijoias (Keller IA, estoque e vendas para revendedora)
- App: https://kellercamilodeoliveira-del.github.io/apps/semijoias/ (sem login e sem banco na nuvem).
- Cadastra peças por foto da etiqueta, Excel/CSV ou código; mostra disponível/reservada/vendida/devolvida; vendas, a receber, acerto com a marca (comissão) e legenda para o Instagram.
- O código da etiqueta NÃO identifica a peça: a marca repete o mesmo código (e o mesmo código de barras) em modelos diferentes de mesmo preço. Quem identifica é `num` ("Peça 7"), dado pelo app; é esse número que vai na legenda.
- A leitura acha primeiro o adesivo branco no cartão azul, endireita e lê só ele; confere o código com o preço (número × 0,054) e marca "confira" quando não bate. Códigos de trio: `BR-TR1800`.
- Leitura da etiqueta no próprio aparelho (Tesseract, pasta `leitor/`, cerca de 11 MB, guardada no celular depois do primeiro uso). Padrão lido: referência `BR-1234` e preço `R$ 00,00`. O QR Code do cartão é igual em todas as peças e não é usado.
- Dados ficam só no aparelho (IndexedDB `minhas-semijoias`, lojas `docs` e `fotos`; data da cópia em localStorage `semijoias.copia`). Não mudar esses nomes, senão o cadastro some. Cópia de segurança e restauração em Acerto.
- `base.js` guarda os dados, lê a etiqueta e faz a cópia; `index.html` é a tela. Subir a VERSAO do `sw.js` a cada publicação.
- Repositório público: nunca colocar aqui peças, clientes ou vendas de ninguém.
- Página de entrega: `apps/semijoias/comece/` (abrir o app, link do WhatsApp e posts prontos). O link `apps/semijoias/#pecas` traz `carga-inicial.json` uma única vez por aparelho (localStorage `semijoias.carga`) e usa `manifest-pecas.json`, para o ícone instalado também receber as peças. Esse arquivo é público: só peças que vão para o Instagram, nunca clientes ou vendas.

## Volta Treino (produto Keller IA, academias)
- App: https://kellercamilodeoliveira-del.github.io/apps/volta-treino/ (arquivo único `apps/volta-treino/index.html`). Sem lista, abre um exemplo com nomes inventados.
- A pessoa da academia toca em "Chamar no WhatsApp" e envia. Não ligar envio automático por QR Code no número do cliente.
- Lista já pronta: `listas/<id>.bin`, criptografada (AES-GCM). A chave vai só no link do cliente (depois do #) e NUNCA pode ser escrita neste repositório. Nunca subir lista de alunos aberta.
- O andamento (quem já foi chamado) fica só no aparelho (localStorage `voltatreino-<id>`). Não mudar essa chave: a pessoa perderia o andamento e mandaria repetido.
- Academia MT: página do vídeo em `volte/` (vídeo, logo e prévia para o WhatsApp) e entrada do app em `volte/app/` (só passa para o app, com a logo na prévia). `apps/volta-treino/mt/` só redireciona. O mapa `VIDEO` do index.html liga o vídeo à lista.

## Volta Treino com login (produto Keller IA, multiacademia)
- App: https://kellercamilodeoliveira-del.github.io/apps/academias/ (arquivo único `apps/academias/index.html`). Exemplo sem login: `?demo=1`.
- O Keller é o administrador (regra `pontoMaster()`); cada academia tem login próprio e só vê a lista dela. Painel: cadastrar academia, criar login, Liberar / Teste 7 dias / Bloquear, trocar senha, logo, abrir a academia (sem botão de envio: quem envia é o celular da academia).
- NÃO tem regras próprias no Firebase: usa `escritorio-c3acb` e as regras das Fichas do MR Truck. Academia = `os_oficinas/{id}` com `tipo:'academia'`; lista em `lista/p0..pN` (500 alunos por documento); andamento em `estado/andamento`; ajustes em `estado/cfg`; pessoa = `os_usuarios/{uid}` com `papel:'academia'`. As academias aparecem na lista de oficinas do painel do MR Truck: não mexer nelas por lá.
- Quem usava o link sem login (`apps/volta-treino/`) abre o novo NO MESMO navegador, entra e toca em "Trazer para o meu login": vem a lista com a contagem. O link antigo continua no ar.
- Não ligar envio automático por QR Code no número da academia.
- Publicar: subir `V` (index.html), `VERSAO` (sw.js) e `version.json` com o mesmo valor (a2, a3…). Teste obrigatório: `python3 tests/academias/app.py` (tem que terminar com "TUDO OK").
