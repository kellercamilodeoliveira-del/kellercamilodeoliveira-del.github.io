/* MR Truck Service — envio automático de e-mail com o PDF da OS / orçamento.
   Fica no Google Apps Script (script.google.com) da conta Gmail da MR Truck.
   O sistema de Fichas manda: para quem, assunto, texto e o PDF; este script envia
   pelo Gmail da MR Truck, com o nome "MR Truck Service". Resposta do cliente vai para o e-mail da oficina.

   COMO PUBLICAR (uma vez só):
   1. Entre em https://script.google.com com o Gmail da MR Truck → "Novo projeto".
   2. Apague tudo, cole este arquivo inteiro e salve (ícone do disquete).
   3. Lá em cima escolha a função "testar" e clique em "Executar" → "Revisar permissões" → escolha a conta → "Avançado" → "Acessar (não seguro)" → "Permitir".
      (Vai chegar um e-mail de teste na própria conta.)
   4. "Implantar" → "Nova implantação" → engrenagem → "App da Web".
      Executar como: Eu · Quem pode acessar: Qualquer pessoa → "Implantar".
   5. Copie o link que termina em /exec e mande para o Keller.
*/
const CHAVE = 'mrt-5c1f8e2a9d7b4e60';            // a mesma que está no sistema de Fichas
const NOME = 'MR Truck Service';
const RESPONDER_PARA = 'fernando.campanha@uol.com.br'; // quando o cliente responder, vai para cá
const LIMITE_DIA = 80;                            // trava de segurança (o Gmail grátis manda até 100/dia)

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.k !== CHAVE) return saida({ ok: false, erro: 'chave' });
    const para = String(d.para || '').trim();
    if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(para)) return saida({ ok: false, erro: 'email' });
    if (!d.pdf || String(d.pdf).length > 15000000) return saida({ ok: false, erro: 'pdf' });

    const props = PropertiesService.getScriptProperties();
    const hoje = Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'yyyy-MM-dd');
    const usados = props.getProperty('dia') === hoje ? Number(props.getProperty('qtd') || 0) : 0;
    if (usados >= LIMITE_DIA) return saida({ ok: false, erro: 'limite' });

    const nome = String(d.nome || 'documento.pdf').replace(/[^\w.\- ]+/g, '-').slice(0, 80);
    const pdf = Utilities.newBlob(Utilities.base64Decode(d.pdf), 'application/pdf', nome);
    MailApp.sendEmail({
      to: para,
      subject: String(d.assunto || 'Documento — MR Truck Service').slice(0, 200),
      body: String(d.corpo || '').slice(0, 5000),
      name: NOME,
      replyTo: RESPONDER_PARA,
      attachments: [pdf]
    });
    props.setProperties({ dia: hoje, qtd: String(usados + 1) });
    return saida({ ok: true, restam: MailApp.getRemainingDailyQuota() });
  } catch (err) {
    return saida({ ok: false, erro: String(err).slice(0, 300) });
  }
}

function doGet() { return saida({ ok: true, servico: 'MR Truck — envio de e-mail' }); }

function saida(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Rode uma vez para autorizar: manda um e-mail de teste para a própria conta.
function testar() {
  MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), subject: 'Teste — envio da MR Truck funcionando', body: 'Se chegou, está tudo certo.', name: NOME, replyTo: RESPONDER_PARA });
}
