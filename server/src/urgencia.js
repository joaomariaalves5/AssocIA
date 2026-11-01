// Urgência de uma tarefa por prazo. Mesmos limiares de client/src/navegacao/urgencia.js:
// atrasado (<0), urgente (<15), próximo (<=30), distante (>30). Dias por data de calendário, sem fuso.
const PADRAO = /^(\d{4})-(\d{2})-(\d{2})/;

/** Data de calendário "YYYY-MM-DD" de hoje em Portugal continental. */
export function hojeEmPortugal(agora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Lisbon',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(agora);
}

function numeroDia(valor) {
  const texto = valor instanceof Date ? hojeEmPortugal(valor) : valor;
  const p = PADRAO.exec(typeof texto === 'string' ? texto : '');
  if (!p) return null;
  return Math.floor(Date.UTC(Number(p[1]), Number(p[2]) - 1, Number(p[3])) / 86400000);
}

/** Dias entre "hoje" e o prazo (negativo se já passou). null se alguma data for inválida. */
export function diasAte(prazo, hoje) {
  const a = numeroDia(prazo);
  const b = numeroDia(hoje);
  return a === null || b === null ? null : a - b;
}

/** Devolve { nivel, dias }. nivel: 'tratada' | 'atrasado' | 'urgente' | 'proximo' | 'distante' | 'sem_prazo'. */
export function urgencia(tarefa, hoje) {
  if (tarefa?.tratada) return { nivel: 'tratada', dias: null };
  const dias = diasAte(tarefa?.prazo, hoje);
  if (dias === null) return { nivel: 'sem_prazo', dias: null };
  if (dias < 0) return { nivel: 'atrasado', dias };
  if (dias < 15) return { nivel: 'urgente', dias };
  if (dias <= 30) return { nivel: 'proximo', dias };
  return { nivel: 'distante', dias };
}
