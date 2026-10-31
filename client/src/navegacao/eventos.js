// Rótulos legíveis das chaves de "O que o evento inclui" (as chaves vêm da API).
export const ROTULOS_INCLUI = {
  musica_gravada: 'Música gravada',
  musica_ao_vivo: 'Música ao vivo',
  venda_bebidas: 'Venda de bebidas',
  espaco_municipal: 'Espaço municipal',
};

export function rotuloInclui(chave) {
  return ROTULOS_INCLUI[chave] ?? chave;
}

export function hora(valor) {
  return valor ? String(valor).slice(0, 5) : '';
}

export function textoProgresso(evento) {
  return `${evento.tarefas_tratadas ?? 0} de ${evento.total_tarefas ?? 0} tratadas`;
}

// Perfis que podem criar/editar eventos (a API valida de novo).
export function podeCriar(perfis) {
  return (perfis ?? []).includes('direcao');
}
export function podeEditar(perfis) {
  return (perfis ?? []).some((p) => p === 'direcao' || p === 'colaborador');
}
