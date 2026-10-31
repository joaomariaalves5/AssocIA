// Utilitários de datas para o licenciamento. Trabalham só com datas (Y-M-D), sempre em UTC,
// para evitar problemas de fuso horário.
//
// As datas devem chegar como strings 'AAAA-MM-DD' (ou ISO). Se vier um objeto Date, é lido pelas
// partes UTC. Risco: o driver pg converte colunas `date` em Date à meia-noite LOCAL, pelo que, num
// servidor com fuso diferente de UTC, o dia pode deslocar-se. Ao ler da base de dados, pedir as
// datas como texto (ex.: to_char ou cast ::text) em vez de Date.

// Converte uma data (string ISO 'AAAA-MM-DD...', ou Date) em Date UTC à meia-noite. Devolve null se inválida.
export function paraDataUtc(valor) {
  if (valor instanceof Date) {
    if (Number.isNaN(valor.getTime())) return null;
    return new Date(Date.UTC(valor.getUTCFullYear(), valor.getUTCMonth(), valor.getUTCDate()));
  }
  if (typeof valor !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor.trim());
  if (!m) return null;
  const [a, me, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const data = new Date(Date.UTC(a, me - 1, d));
  if (data.getUTCFullYear() !== a || data.getUTCMonth() !== me - 1 || data.getUTCDate() !== d) return null;
  return data;
}

export function paraIso(data) {
  return data.toISOString().slice(0, 10);
}

function somarDias(data, n) {
  return new Date(data.getTime() + n * 86400000);
}

export function recuarCorridos(data, n) {
  return somarDias(data, -n);
}

// Recua n dias úteis (não sábado, domingo nem feriado). O dia de partida não conta.
// feriadosIso: Set de strings 'AAAA-MM-DD'.
export function recuarUteis(data, n, feriadosIso) {
  let atual = data;
  let restantes = n;
  while (restantes > 0) {
    atual = somarDias(atual, -1);
    const dia = atual.getUTCDay();
    if (dia !== 0 && dia !== 6 && !feriadosIso.has(paraIso(atual))) restantes -= 1;
  }
  return atual;
}
