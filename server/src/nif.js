/** Valida um NIF português: 9 dígitos e dígito de controlo (módulo 11). */
export function nifValido(nif) {
  if (typeof nif !== 'string' || !/^\d{9}$/.test(nif)) return false;
  let soma = 0;
  for (let i = 0; i < 8; i++) soma += Number(nif[i]) * (9 - i);
  const resto = soma % 11;
  const controlo = resto < 2 ? 0 : 11 - resto;
  return controlo === Number(nif[8]);
}
