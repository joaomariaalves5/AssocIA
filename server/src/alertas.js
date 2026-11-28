import { montarEmailAlerta, montarEmailAlertaDocumento, montarEmailAlertaPrazoManual, enderecoPermitido } from './email.js';

export const ANTECEDENCIAS = [30, 15, 7];
const PERFIS_DESTINO = ['direcao', 'colaborador'];
const PERFIS_DESTINO_DOCUMENTO = ['mesa_ag'];
const PERFIS_DESTINO_MANUAL = { ag: ['mesa_ag'], legal: ['direcao'] };
const DIA_MS = 86400000;

const paraUtc = (iso) => {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  return Date.UTC(a, m - 1, d);
};
const paraIso = (ms) => new Date(ms).toISOString().slice(0, 10);

/** Data de hoje (AAAA-MM-DD) no fuso de Lisboa. */
export function hojeLisboa() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon' }).format(new Date());
}

/**
 * Reserva e envia o alerta de um item a cada destinatário (lógica comum às três passagens).
 * Idempotência: antes de enviar, reserva o alerta na tabela de registo (insert ... on conflict do nothing).
 * Quem não consegue reservar já foi alertado (ou está a ser noutra corrida) e é ignorado.
 * Se o envio falhar, a reserva é apagada para o alerta poder ser repetido na corrida seguinte.
 * chaveExtra junta colunas à chave única da tabela (usa-se na reserva, no conflito e na limpeza).
 */
async function enviarReservando({ supabase, enviarEmail, resumo, tabela, colunaItem, itemId, chaveExtra = {}, associacaoId, antecedencia, destinos, montar, registarErro }) {
  for (const m of destinos) {
    // Endereços de domínios reservados (dados de exemplo): nem reserva nem envio, e não é falha.
    if (!enderecoPermitido(m.utilizador.email)) {
      resumo.ignorados++;
      continue;
    }
    const chave = { [colunaItem]: itemId, utilizador_id: m.utilizador_id, antecedencia_dias: antecedencia, ...chaveExtra };
    const reserva = await supabase
      .from(tabela)
      .upsert({ associacao_id: associacaoId, ...chave }, { onConflict: Object.keys(chave).join(','), ignoreDuplicates: true })
      .select('id');
    if (reserva.error) {
      resumo.falhas++;
      registarErro(`Reserva falhou (${tabela})`, reserva.error);
      continue;
    }
    if (!reserva.data?.length) {
      resumo.ignorados++;
      continue;
    }
    try {
      await enviarEmail({ para: m.utilizador.email, ...montar(m) });
      resumo.enviados++;
    } catch (erroEnvio) {
      resumo.falhas++;
      registarErro('Envio falhou', erroEnvio);
      const { error: erroLimpeza } = await supabase.from(tabela).delete().match(chave);
      if (erroLimpeza) {
        // A reserva ficou gravada sem email enviado: precisa de limpeza manual para o alerta poder repetir.
        resumo.reservasPorLimpar++;
        console.error(`Reserva por limpar: ${tabela} ${itemId}, antecedência ${antecedencia} dias.`);
      }
    }
  }
}

const destinatarios = (membros, associacaoId, perfis) =>
  membros.filter((m) => m.associacao_id === associacaoId && m.utilizador?.email && m.perfis?.some((p) => perfis.includes(p)));

/**
 * Envia os alertas de 30, 15 e 7 dias:
 * - prazos da checklist de eventos (tarefa_checklist) para a Direção e os Colaboradores;
 * - prazos confirmados dos documentos (prazo_documento, incluindo os da AG) para a Mesa da AG;
 * - prazos inseridos à mão (prazo_manual): os da AG para a Mesa da AG, os legais para a Direção.
 *   A data do prazo entra na chave do registo: se mudar, os alertas repetem-se para a nova data.
 * Cada associação só alerta os seus membros. O resumo soma os três tipos.
 * Em modo de entrega, os prazos dos documentos não são lidos, enviados nem reservados.
 */
export async function correrAlertas({ supabase, enviarEmail, urlCliente, hoje = hojeLisboa(), modoEntrega = false, registarErro = () => {} }) {
  const resumo = { enviados: 0, ignorados: 0, falhas: 0, reservasPorLimpar: 0 };
  const base = String(urlCliente ?? '').replace(/\/+$/, '');
  const alvo = new Map(ANTECEDENCIAS.map((n) => [paraIso(paraUtc(hoje) + n * DIA_MS), n]));
  const datas = [...alvo.keys()];

  const [tarefas, prazosDoc, prazosManuais] = await Promise.all([
    supabase
      .from('tarefa_checklist')
      .select('id, associacao_id, evento_id, entidade, tarefa, prazo, fonte, data_verificacao, a_verificar, estado_enquadramento, quem_perguntar, evento(nome, inicio)')
      .eq('tratada', false)
      .in('prazo', datas),
    modoEntrega
      ? { data: [], error: null }
      : supabase.from('prazo_documento').select('id, associacao_id, descricao, data, documento(tipo, titulo)').in('data', datas),
    supabase.from('prazo_manual').select('id, associacao_id, descricao, data, area').in('data', datas),
  ]);
  const erroPrazos = tarefas.error || prazosDoc.error || prazosManuais.error;
  if (erroPrazos) {
    throw new Error('alertas_leitura_falhou', { cause: erroPrazos });
  }
  const todos = [...tarefas.data, ...prazosDoc.data, ...prazosManuais.data];
  if (!todos.length) return resumo;

  const ids = [...new Set(todos.map((t) => t.associacao_id))];
  const [membros, associacoes] = await Promise.all([
    supabase.from('membro').select('associacao_id, utilizador_id, perfis, utilizador(nome, email)').in('associacao_id', ids),
    supabase.from('associacao').select('id, nome').in('id', ids),
  ]);
  if (membros.error || associacoes.error) {
    throw new Error('alertas_leitura_falhou', { cause: membros.error || associacoes.error });
  }
  const nomes = new Map(associacoes.data.map((a) => [a.id, a.nome]));

  for (const t of tarefas.data) {
    const antecedencia = alvo.get(t.prazo);
    await enviarReservando({
      registarErro,
      supabase,
      enviarEmail,
      resumo,
      tabela: 'alerta_enviado',
      colunaItem: 'tarefa_id',
      itemId: t.id,
      associacaoId: t.associacao_id,
      antecedencia,
      destinos: destinatarios(membros.data, t.associacao_id, PERFIS_DESTINO),
      montar: (m) =>
        montarEmailAlerta({
          nome: m.utilizador.nome,
          associacao: nomes.get(t.associacao_id) ?? '',
          tarefa: t.tarefa,
          entidade: t.entidade,
          evento: t.evento?.nome ?? '',
          eventoData: t.evento?.inicio,
          prazo: t.prazo,
          dias: antecedencia,
          link: `${base}/eventos/${t.evento_id}`,
          fonte: t.fonte,
          dataVerificacao: t.data_verificacao,
          aVerificar: t.a_verificar,
          enquadramentoAConfirmar: t.estado_enquadramento === 'a_confirmar',
          quemPerguntar: t.quem_perguntar,
        }),
    });
  }

  for (const p of prazosDoc.data) {
    const antecedencia = alvo.get(p.data);
    await enviarReservando({
      registarErro,
      supabase,
      enviarEmail,
      resumo,
      tabela: 'alerta_prazo_documento_enviado',
      colunaItem: 'prazo_documento_id',
      itemId: p.id,
      associacaoId: p.associacao_id,
      antecedencia,
      destinos: destinatarios(membros.data, p.associacao_id, PERFIS_DESTINO_DOCUMENTO),
      montar: (m) =>
        montarEmailAlertaDocumento({
          nome: m.utilizador.nome,
          associacao: nomes.get(p.associacao_id) ?? '',
          descricao: p.descricao,
          data: p.data,
          dias: antecedencia,
          tipoDocumento: p.documento?.tipo,
          tituloDocumento: p.documento?.titulo,
          link: `${base}/calendario`,
        }),
    });
  }

  for (const p of prazosManuais.data) {
    const antecedencia = alvo.get(p.data);
    await enviarReservando({
      registarErro,
      supabase,
      enviarEmail,
      resumo,
      tabela: 'alerta_prazo_manual_enviado',
      colunaItem: 'prazo_manual_id',
      itemId: p.id,
      chaveExtra: { data_prazo: p.data },
      associacaoId: p.associacao_id,
      antecedencia,
      destinos: destinatarios(membros.data, p.associacao_id, PERFIS_DESTINO_MANUAL[p.area]),
      montar: (m) =>
        montarEmailAlertaPrazoManual({
          nome: m.utilizador.nome,
          associacao: nomes.get(p.associacao_id) ?? '',
          descricao: p.descricao,
          data: p.data,
          dias: antecedencia,
          area: p.area,
          link: `${base}/calendario`,
        }),
    });
  }
  return resumo;
}
