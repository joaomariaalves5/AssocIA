const PADRAO = /^(\d{4})-(\d{2})-(\d{2})/;

// Número de dia (calendário, sem fuso) de uma data "YYYY-MM-DD" ou Date local.
function numeroDia(valor) {
  if (valor instanceof Date) return Math.floor(Date.UTC(valor.getFullYear(), valor.getMonth(), valor.getDate()) / 86400000);
  const p = PADRAO.exec(valor ?? '');
  if (!p) return null;
  return Math.floor(Date.UTC(Number(p[1]), Number(p[2]) - 1, Number(p[3])) / 86400000);
}

export function diasAte(prazo, hoje = new Date()) {
  const a = numeroDia(prazo);
  const b = numeroDia(hoje);
  return a === null || b === null ? null : a - b;
}

// Devolve { nivel, dias, rotulo }. nivel: 'tratada' | 'atrasado' | 'urgente' | 'proximo' | 'distante' | 'sem_prazo'.
export function urgencia(tarefa, hoje = new Date()) {
  if (tarefa?.tratada) return { nivel: 'tratada', dias: null, rotulo: 'Tratada' };
  const dias = diasAte(tarefa?.prazo, hoje);
  if (dias === null) return { nivel: 'sem_prazo', dias: null, rotulo: '' };
  if (dias < 0) return { nivel: 'atrasado', dias, rotulo: 'Atrasado' };
  if (dias < 15) return { nivel: 'urgente', dias, rotulo: 'Urgente' };
  if (dias <= 30) return { nivel: 'proximo', dias, rotulo: 'Próximo' };
  return { nivel: 'distante', dias, rotulo: 'Distante' };
}

// Rótulo e cores por nível de urgência (partilhado por painel e calendário).
// O nível vem sempre do servidor; aqui só se escolhe a apresentação.
export const NIVEIS_URGENCIA = ['atrasado', 'urgente', 'proximo', 'distante'];

export const APRESENTACAO_URGENCIA = {
  atrasado: { rotulo: 'Atrasado', etiqueta: 'bg-perigo/10 text-perigo', ponto: 'bg-perigo', borda: 'border-perigo' },
  urgente: { rotulo: 'Urgente', etiqueta: 'bg-perigo/10 text-perigo', ponto: 'bg-orange-500', borda: 'border-orange-500' },
  proximo: { rotulo: 'Próximo', etiqueta: 'bg-black/5 text-texto', ponto: 'bg-amber-400', borda: 'border-amber-400' },
  distante: { rotulo: 'Distante', etiqueta: 'bg-black/5 text-cinza', ponto: 'bg-verde', borda: 'border-verde' },
};
