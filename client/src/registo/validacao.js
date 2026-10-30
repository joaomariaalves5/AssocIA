export const CAMPO_OBRIGATORIO = 'Preencha este campo.';
export const NIF_CURTO = 'O NIF deve ter 9 dígitos.';
export const NIF_INVALIDO = 'O NIF não é válido.';
export const ESCOLHER_CONCELHO = 'Escolha um concelho.';
export const NOME_OBRIGATORIO = 'Indique o nome da associação.';
export const NOME_LONGO = 'O nome deve ter no máximo 120 caracteres.';
export const INICIO_INVALIDO = 'Indique uma data de início válida.';
export const FIM_FORA_DO_INTERVALO = 'O fim do mandato não pode passar de 31 dez 2100.';
export const DATA_MINIMA = '1900-01-01';
export const DATA_MAXIMA = '2100-12-31';
export const ESCOLHER_PLANO = 'Escolha um plano.';

// Aceita espaços ao escrever; devolve só os dígitos.
export function limparNif(valor) {
  return String(valor ?? '').replace(/\s+/g, '');
}

export function validarNif(valor) {
  const nif = limparNif(valor);
  if (!nif) return CAMPO_OBRIGATORIO;
  if (!/^\d{9}$/.test(nif)) return NIF_CURTO;
  let soma = 0;
  for (let i = 0; i < 8; i += 1) soma += Number(nif[i]) * (9 - i);
  const resto = soma % 11;
  const controlo = resto < 2 ? 0 : 11 - resto;
  return controlo === Number(nif[8]) ? '' : NIF_INVALIDO;
}

export function validarNome(valor) {
  const nome = String(valor ?? '').trim();
  if (nome.length < 2) return NOME_OBRIGATORIO;
  return nome.length > 120 ? NOME_LONGO : '';
}

// Data "YYYY-MM-DD" existente e dentro do intervalo aceite.
export function validarInicio(valor) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor ?? '');
  if (!m) return INICIO_INVALIDO;
  const data = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  const existe = data.getUTCFullYear() === Number(m[1]) && data.getUTCMonth() === Number(m[2]) - 1 && data.getUTCDate() === Number(m[3]);
  return existe && valor >= DATA_MINIMA && valor <= DATA_MAXIMA ? '' : INICIO_INVALIDO;
}

export function validarFim(fim) {
  return fim && fim > DATA_MAXIMA ? FIM_FORA_DO_INTERVALO : '';
}
