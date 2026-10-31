import { montarEmailAlerta } from './email.js';

export const ANTECEDENCIAS = [30, 15, 7];
const PERFIS_DESTINO = ['direcao', 'colaborador'];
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
 * Envia os alertas de 30, 15 e 7 dias para a Direção e os Colaboradores de cada associação.
 * Idempotência: antes de enviar, reserva o alerta em alerta_enviado (insert ... on conflict do nothing).
 * Quem não consegue reservar já foi alertado (ou está a ser noutra corrida) e é ignorado.
 * Se o envio falhar, a reserva é apagada para o alerta poder ser repetido na corrida seguinte.
 */
export async function correrAlertas({ supabase, enviarEmail, urlCliente, hoje = hojeLisboa() }) {
  const resumo = { enviados: 0, ignorados: 0, falhas: 0, reservasPorLimpar: 0 };
  const base = String(urlCliente ?? '').replace(/\/+$/, '');
  const alvo = new Map(ANTECEDENCIAS.map((n) => [paraIso(paraUtc(hoje) + n * DIA_MS), n]));

  const { data: tarefas, error } = await supabase
    .from('tarefa_checklist')
    .select('id, associacao_id, evento_id, entidade, tarefa, prazo, fonte, data_verificacao, a_verificar, estado_enquadramento, quem_perguntar, evento(nome, inicio)')
    .eq('tratada', false)
    .in('prazo', [...alvo.keys()]);
  if (error) throw new Error('alertas_leitura_falhou');
  if (!tarefas?.length) return resumo;

  const ids = [...new Set(tarefas.map((t) => t.associacao_id))];
  const [membros, associacoes] = await Promise.all([
    supabase.from('membro').select('associacao_id, utilizador_id, perfis, utilizador(nome, email)').in('associacao_id', ids),
    supabase.from('associacao').select('id, nome').in('id', ids),
  ]);
  if (membros.error || associacoes.error) throw new Error('alertas_leitura_falhou');
  const nomes = new Map(associacoes.data.map((a) => [a.id, a.nome]));

  for (const t of tarefas) {
    const antecedencia = alvo.get(t.prazo);
    const destinos = membros.data.filter(
      (m) =>
        m.associacao_id === t.associacao_id &&
        m.utilizador?.email &&
        m.perfis?.some((p) => PERFIS_DESTINO.includes(p)),
    );
    for (const m of destinos) {
      const chave = { tarefa_id: t.id, utilizador_id: m.utilizador_id, antecedencia_dias: antecedencia };
      const reserva = await supabase
        .from('alerta_enviado')
        .upsert({ associacao_id: t.associacao_id, ...chave }, { onConflict: 'tarefa_id,utilizador_id,antecedencia_dias', ignoreDuplicates: true })
        .select('id');
      if (reserva.error) {
        resumo.falhas++;
        continue;
      }
      if (!reserva.data?.length) {
        resumo.ignorados++;
        continue;
      }
      try {
        const msg = montarEmailAlerta({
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
        });
        await enviarEmail({ para: m.utilizador.email, ...msg });
        resumo.enviados++;
      } catch {
        resumo.falhas++;
        const { error: erroLimpeza } = await supabase.from('alerta_enviado').delete().match(chave);
        if (erroLimpeza) {
          // A reserva ficou gravada sem email enviado: precisa de limpeza manual para o alerta poder repetir.
          resumo.reservasPorLimpar++;
          console.error(`Reserva por limpar: tarefa ${t.id}, antecedência ${antecedencia} dias.`);
        }
      }
    }
  }
  return resumo;
}
