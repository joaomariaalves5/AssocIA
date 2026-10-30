export const SERVICO_INDISPONIVEL = 'Serviço indisponível. Tente mais tarde.';
export const TAMANHO_MINIMO_PASSWORD = 10;
export const PASSWORD_CURTA = `A password tem de ter pelo menos ${TAMANHO_MINIMO_PASSWORD} caracteres.`;
export const PASSWORDS_DIFERENTES = 'As passwords não coincidem.';
export const PASSWORD_IGUAL = 'A nova password tem de ser diferente da atual.';

const POR_CODIGO = {
  invalid_credentials: 'Email ou password incorretos.',
  user_already_exists: 'Já existe uma conta com este email.',
  email_exists: 'Já existe uma conta com este email.',
  weak_password: PASSWORD_CURTA,
  same_password: PASSWORD_IGUAL,
  over_request_rate_limit: 'Demasiados pedidos. Tente novamente dentro de alguns minutos.',
  over_email_send_rate_limit: 'Demasiados pedidos. Tente novamente dentro de alguns minutos.',
};

const MENSAGEM_LIMITE = POR_CODIGO.over_request_rate_limit;
const MENSAGEM_REDE = 'Não foi possível ligar ao servidor. Tente novamente.';
const MENSAGEM_GENERICA = 'Ocorreu um erro. Tente novamente.';

export function mensagemDeErro(erro) {
  if (!erro) return MENSAGEM_GENERICA;
  if (erro.code && POR_CODIGO[erro.code]) return POR_CODIGO[erro.code];
  if (erro.status === 429) return MENSAGEM_LIMITE;
  const falhaDeRede =
    erro.name === 'AuthRetryableFetchError' ||
    erro.name === 'TypeError' ||
    erro.status === 0 ||
    /failed to fetch|network/i.test(erro.message || '');
  if (falhaDeRede) return MENSAGEM_REDE;
  return MENSAGEM_GENERICA;
}

export function validarEmail(valor) {
  const email = valor.trim();
  if (!email) return 'Preencha este campo.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Indique um email válido.';
  return '';
}

export function validarObrigatorio(valor) {
  return valor.trim() ? '' : 'Preencha este campo.';
}

export function validarPassword(valor) {
  if (!valor) return 'Preencha este campo.';
  if (valor.length < TAMANHO_MINIMO_PASSWORD) return PASSWORD_CURTA;
  return '';
}

export const TERMOS_POR_ACEITAR =
  'Tem de aceitar os Termos de utilização e a Política de privacidade.';
