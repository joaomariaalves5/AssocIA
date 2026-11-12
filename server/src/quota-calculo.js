// Única fonte do cálculo de "quota em dia" e "com direito a voto" (equivale à vista SQL socio_com_voto).
// Regra: o sócio está em dia se pagou a quota do mandato atual (associacao.inicio_mandato);
// tem direito a voto se, além disso, está ativo. Sem início de mandato, ninguém está em dia.

export async function mandatoAtual(supabase, assocId) {
  const { data, error } = await supabase
    .from('associacao')
    .select('inicio_mandato, fim_mandato, valor_quota')
    .eq('id', assocId)
    .maybeSingle();
  if (error) throw error;
  return {
    inicio: data?.inicio_mandato ?? null,
    fim: data?.fim_mandato ?? null,
    valorQuota: data?.valor_quota === null || data?.valor_quota === undefined ? null : Number(data.valor_quota),
  };
}

/** Pagamentos do mandato atual, por socio_id. */
export async function pagamentosDoMandato(supabase, assocId, inicio) {
  if (!inicio) return new Map();
  const { data, error } = await supabase
    .from('pagamento_quota')
    .select('socio_id, valor, data_pagamento')
    .eq('associacao_id', assocId)
    .eq('inicio_mandato', inicio);
  if (error) throw error;
  return new Map((data ?? []).map((p) => [p.socio_id, p]));
}

export const quotaEmDia = (socioId, pagos) => pagos.has(socioId);

export const comVoto = (socio, pagos) => socio.estado === 'ativo' && quotaEmDia(socio.id, pagos);
