// Descreve falhas da tarefa de alertas no registo, sem escrever chaves, passwords nem emails.

const SEGREDOS = ['SUPABASE_SERVICE_ROLE_KEY', 'RESEND_API_KEY'];
const CARACTERES_ESTRANHOS = /[^\x21-\x7e]/;

function limpar(texto, env) {
  let t = String(texto);
  for (const nome of SEGREDOS) {
    if (env[nome]) t = t.split(env[nome]).join('[oculto]');
  }
  return (
    t
      // Entre aspas podem vir valores de cabeçalhos (a chave, mesmo partida em várias linhas).
      .replace(/"[^"]*"/g, '"[oculto]"')
      .replace(/Bearer\s+\S+/g, 'Bearer [oculto]')
      .replace(/sb_(secret|publishable)_[\w-]+/g, '[oculto]')
      .replace(/eyJ[\w-]+(\.[\w-]+)*/g, '[oculto]')
      .replace(/[^\s<>()]+@[^\s<>()]+/g, '[email]')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 300)
  );
}

/** Uma linha com a mensagem, o código e a causa do erro (incluindo os erros do Supabase). */
export function descreverErro(erro, env = process.env) {
  const partes = [];
  for (let e = erro, nivel = 0; e && nivel < 4; e = e.cause, nivel++) {
    if (typeof e === 'string') {
      partes.push(limpar(e, env));
      break;
    }
    // O cliente do Supabase guarda a causa das falhas de rede em "details", depois de "Caused by:".
    const causaRede = /Caused by: ([^\n]*)/.exec(e.details ?? '')?.[1];
    const texto = [e.message, e.code && `código ${e.code}`, causaRede].filter(Boolean).join(' | ');
    if (texto) partes.push(limpar(texto, env));
  }
  return partes.join(' <- ') || 'erro sem descrição';
}

/** Avisos sobre variáveis com um formato suspeito. Nunca incluem os valores. */
export function verificarConfiguracao(env = process.env) {
  const avisos = [];
  for (const nome of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'RESEND_API_KEY', 'URL_CLIENTE']) {
    const valor = env[nome];
    if (!valor) avisos.push(`${nome} está vazia.`);
    else if (CARACTERES_ESTRANHOS.test(valor)) {
      avisos.push(`${nome} tem espaços, quebras de linha ou caracteres invisíveis.`);
    }
  }
  if (!env.EMAIL_REMETENTE) avisos.push('EMAIL_REMETENTE está vazia.');

  const url = env.SUPABASE_URL;
  if (url && !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)) {
    avisos.push('SUPABASE_URL não tem o formato https://<projeto>.supabase.co.');
  }
  const chave = env.SUPABASE_SERVICE_ROLE_KEY;
  if (chave && !/^(eyJ|sb_secret_)/.test(chave)) {
    avisos.push('SUPABASE_SERVICE_ROLE_KEY não parece uma chave service_role nem uma secret key.');
  }
  return avisos;
}
