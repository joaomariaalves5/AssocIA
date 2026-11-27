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

/** Assunto e corpo (texto e HTML) do alerta de prazo (B19), em português de Portugal. */
export function montarEmailAlerta({ nome, associacao, tarefa, entidade, evento, eventoData, prazo, dias, link, fonte, dataVerificacao, aVerificar, enquadramentoAConfirmar, quemPerguntar }) {
  const quando = dias === 1 ? 'Falta 1 dia' : `Faltam ${dias} dias`;
  const dataPrazo = formatarData(prazo);
  const assunto = `${quando}: ${tarefa} · ${evento}`;
  const saudacao = nome ? `Olá ${String(nome).split(' ')[0]},` : 'Olá,';
  const frase = `A tarefa "${tarefa}" do evento ${evento}${eventoData ? ` (${formatarData(eventoData)})` : ''} tem prazo a ${dataPrazo} (${quando.toLowerCase()}) e ainda não está tratada.`;
  const linhaFonte = fonte
    ? `Fonte: ${fonte}${dataVerificacao ? ` · verificada a ${formatarData(dataVerificacao)}` : ''}`
    : null;
  const avisos = [
    ...(aVerificar ? ['A verificar'] : []),
    ...(enquadramentoAConfirmar ? ['Enquadramento a confirmar'] : []),
  ];
  const linhaQuem = quemPerguntar ? `Quem perguntar: ${quemPerguntar}` : null;
  const texto = [
    saudacao,
    '',
    frase,
    '',
    `O quê: ${tarefa}`,
    ...(entidade ? [`Onde: ${entidade}`] : []),
    `Prazo: ${dataPrazo}`,
    ...(linhaFonte ? [linhaFonte] : []),
    ...avisos,
    ...(enquadramentoAConfirmar && linhaQuem ? [linhaQuem] : []),
    '',
    `Abrir a checklist do evento: ${link}`,
    '',
    `Recebe este email porque tem o perfil Direção ou Colaborador na associação ${associacao}.`,
  ].join('\n');
  const html =
    `<p>${escapar(saudacao)}</p>` +
    `<p>${escapar(frase)}</p>` +
    `<ul><li><strong>O quê:</strong> ${escapar(tarefa)}</li>` +
    (entidade ? `<li><strong>Onde:</strong> ${escapar(entidade)}</li>` : '') +
    `<li><strong>Prazo:</strong> ${escapar(dataPrazo)}</li></ul>` +
    (linhaFonte ? `<p>${escapar(linhaFonte)}</p>` : '') +
    avisos.map((a) => `<p><strong>${escapar(a)}</strong></p>`).join('') +
    (enquadramentoAConfirmar && linhaQuem ? `<p>${escapar(linhaQuem)}</p>` : '') +
    `<p><a href="${escapar(link)}">Abrir checklist</a></p>` +
    `<p>Recebe este email porque tem o perfil Direção ou Colaborador na associação ${escapar(associacao)}.</p>`;
  return { assunto, texto, html };
}

const ROTULO_TIPO_DOCUMENTO = {
  ata_ag: 'Ata da AG',
  ata_direcao: 'Ata da Direção',
  plano_atividades: 'Plano de atividades',
  relatorio_contas: 'Relatório de contas',
};

/** Assunto e corpo (texto e HTML) do alerta de prazo de documento ou da AG (B19), ligado ao calendário (B4). */
export function montarEmailAlertaDocumento({ nome, associacao, descricao, data, dias, tipoDocumento, tituloDocumento, link }) {
  const quando = dias === 1 ? 'Falta 1 dia' : `Faltam ${dias} dias`;
  const dataPrazo = formatarData(data);
  const rotuloPrazo = tipoDocumento === 'ata_ag' ? 'Prazo da AG' : 'Prazo de documento';
  const documento = [ROTULO_TIPO_DOCUMENTO[tipoDocumento], tituloDocumento].filter(Boolean).join(' · ');
  const assunto = `${quando}: ${descricao}`;
  const saudacao = nome ? `Olá ${String(nome).split(' ')[0]},` : 'Olá,';
  const frase = `${rotuloPrazo}: "${descricao}" tem prazo a ${dataPrazo} (${quando.toLowerCase()}).`;
  const texto = [
    saudacao,
    '',
    frase,
    '',
    `O quê: ${descricao}`,
    `Prazo: ${dataPrazo}`,
    ...(documento ? [`Documento: ${documento}`] : []),
    '',
    `Abrir o calendário: ${link}`,
    '',
    `Recebe este email porque tem o perfil Mesa da AG na associação ${associacao}.`,
  ].join('\n');
  const html =
    `<p>${escapar(saudacao)}</p>` +
    `<p>${escapar(frase)}</p>` +
    `<ul><li><strong>O quê:</strong> ${escapar(descricao)}</li>` +
    `<li><strong>Prazo:</strong> ${escapar(dataPrazo)}</li>` +
    (documento ? `<li><strong>Documento:</strong> ${escapar(documento)}</li>` : '') +
    `</ul><p><a href="${escapar(link)}">Abrir calendário</a></p>` +
    `<p>Recebe este email porque tem o perfil Mesa da AG na associação ${escapar(associacao)}.</p>`;
  return { assunto, texto, html };
}

const AREA_PRAZO_MANUAL = {
  ag: { rotulo: 'Assembleia Geral', perfil: 'Mesa da AG' },
  legal: { rotulo: 'Prazo legal', perfil: 'Direção' },
};

/** Assunto e corpo (texto e HTML) do alerta de um prazo inserido à mão (AS-22), ligado ao calendário. */
export function montarEmailAlertaPrazoManual({ nome, associacao, descricao, data, dias, area, link }) {
  const quando = dias === 1 ? 'Falta 1 dia' : `Faltam ${dias} dias`;
  const dataPrazo = formatarData(data);
  const { rotulo, perfil } = AREA_PRAZO_MANUAL[area];
  const assunto = `${quando}: ${descricao}`;
  const saudacao = nome ? `Olá ${String(nome).split(' ')[0]},` : 'Olá,';
  const frase = `"${descricao}" tem prazo a ${dataPrazo} (${quando.toLowerCase()}).`;
  const rodape = `Recebe este email porque tem o perfil ${perfil} na associação ${associacao}.`;
  const texto = [
    saudacao,
    '',
    frase,
    '',
    `O quê: ${descricao}`,
    `Prazo: ${dataPrazo}`,
    `Área: ${rotulo}`,
    '',
    `Abrir o calendário: ${link}`,
    '',
    rodape,
  ].join('\n');
  const html =
    `<p>${escapar(saudacao)}</p>` +
    `<p>${escapar(frase)}</p>` +
    `<ul><li><strong>O quê:</strong> ${escapar(descricao)}</li>` +
    `<li><strong>Prazo:</strong> ${escapar(dataPrazo)}</li>` +
    `<li><strong>Área:</strong> ${escapar(rotulo)}</li></ul>` +
    `<p><a href="${escapar(link)}">Abrir calendário</a></p>` +
    `<p>${escapar(rodape)}</p>`;
  return { assunto, texto, html };
}

const euros = (v) => `${Number(v).toFixed(2).replace('.', ',')} €`;

/** Assunto e corpo (texto e HTML) do lembrete de quota em atraso enviado ao sócio. Sem ligações de pagamento. */
export function montarEmailLembreteQuota({ nomeSocio, associacao, valor, inicioMandato, fimMandato }) {
  const assunto = `Quota de sócio em atraso · ${associacao}`;
  const quota = euros(valor);
  const mandato = `${formatarData(inicioMandato)} a ${formatarData(fimMandato)}`;
  const saudacao = `Olá ${String(nomeSocio).split(' ')[0]},`;
  const frase = `A sua quota de sócio da associação ${associacao}, no valor de ${quota}, relativa ao mandato de ${mandato}, ainda não consta como paga.`;
  const texto = [
    saudacao,
    '',
    frase,
    '',
    'Se já efetuou o pagamento, pode ignorar esta mensagem. Em caso de dúvida, fale com a Direção da associação.',
    '',
    `Mensagem enviada pela Direção da associação ${associacao}.`,
  ].join('\n');
  const html =
    `<p>${escapar(saudacao)}</p>` +
    `<p>${escapar(frase)}</p>` +
    `<p>Se já efetuou o pagamento, pode ignorar esta mensagem. Em caso de dúvida, fale com a Direção da associação.</p>` +
    `<p>Mensagem enviada pela Direção da associação ${escapar(associacao)}.</p>`;
  return { assunto, texto, html };
}

const DOMINIOS_RESERVADOS = ['example.org', 'example.com', 'example.net', 'exemplo.pt'];
const SUFIXOS_RESERVADOS = ['.test', '.invalid', '.localhost'];

/**
 * Guarda contra os dados de exemplo (seed): recusa SEMPRE, em qualquer ambiente, endereços de
 * domínios reservados (example.org/.com/.net, exemplo.pt e subdomínios, .test, .invalid, .localhost).
 * Os testes usam um domínio não reservado (ficticio.pt) com envio simulado.
 */
export function enderecoPermitido(email) {
  const dominio = String(email).trim().toLowerCase().split('@').pop();
  if (!dominio) return false;
  if (DOMINIOS_RESERVADOS.some((d) => dominio === d || dominio.endsWith(`.${d}`))) return false;
  return !SUFIXOS_RESERVADOS.some((s) => dominio.endsWith(s) || dominio === s.slice(1));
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
