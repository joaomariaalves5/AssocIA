const API_RESEND = 'https://api.resend.com/emails';

const ROTULO_PERFIL = { direcao: 'Direção', mesa_ag: 'Mesa da AG', colaborador: 'Colaborador' };
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** "31 dez 2026" (fuso de Lisboa). */
export function formatarData(valor) {
  const d = new Date(valor);
  const partes = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Lisbon',
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  }).formatToParts(d);
  const p = Object.fromEntries(partes.map((x) => [x.type, x.value]));
  return `${Number(p.day)} ${MESES[Number(p.month) - 1]} ${p.year}`;
}

const escapar = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Assunto e corpo (texto e HTML) do convite, em português de Portugal. */
export function montarEmailConvite({ associacao, convidadoPor, perfis, expiraEm, link }) {
  const listaPerfis = perfis.map((p) => ROTULO_PERFIL[p] ?? p).join(', ');
  const validade = formatarData(expiraEm);
  const assunto = `Convite para a associação ${associacao} no AssocIA`;
  const texto = [
    'Olá,',
    '',
    `${convidadoPor} convidou-o(a) para a associação ${associacao} no AssocIA, com o(s) perfil(is): ${listaPerfis}.`,
    '',
    `Para aceitar, abra esta ligação: ${link}`,
    '',
    `O convite é válido até ${validade}. Use o mesmo email para o qual recebeu esta mensagem.`,
    '',
    'Se não estava à espera deste convite, pode ignorar esta mensagem.',
  ].join('\n');
  const html =
    `<p>Olá,</p>` +
    `<p><strong>${escapar(convidadoPor)}</strong> convidou-o(a) para a associação <strong>${escapar(associacao)}</strong> no AssocIA, com o(s) perfil(is): ${escapar(listaPerfis)}.</p>` +
    `<p><a href="${escapar(link)}">Aceitar o convite</a></p>` +
    `<p>O convite é válido até ${escapar(validade)}. Use o mesmo email para o qual recebeu esta mensagem.</p>` +
    `<p>Se não estava à espera deste convite, pode ignorar esta mensagem.</p>`;
  return { assunto, texto, html };
}

/**
 * Enviador de emails via API REST do Resend (sem dependências).
 * Lê RESEND_API_KEY e EMAIL_REMETENTE de process.env no momento do envio.
 * Lança erro se não estiver configurado ou se o Resend recusar (sem incluir a chave nem o conteúdo).
 */
export function criarEnviadorResend({ fetchFn = globalThis.fetch } = {}) {
  return async function enviarEmail({ para, assunto, texto, html }) {
    const chave = process.env.RESEND_API_KEY;
    const remetente = process.env.EMAIL_REMETENTE;
    if (!chave || !remetente) throw new Error('email_nao_configurado');
    const resposta = await fetchFn(API_RESEND, {
      method: 'POST',
      headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: remetente, to: [para], subject: assunto, text: texto, html }),
    });
    if (!resposta.ok) throw new Error(`email_recusado_${resposta.status}`);
  };
}
