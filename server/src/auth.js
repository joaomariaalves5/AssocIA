const ERRO_SESSAO = {
  estado: 'erro',
  mensagem: 'Sessão em falta ou expirada. Entre novamente.',
};
const ERRO_INDISPONIVEL = {
  estado: 'erro',
  mensagem: 'Serviço indisponível. Tente mais tarde.',
};
const ERRO_LIMITE = {
  estado: 'erro',
  mensagem: 'Demasiados pedidos. Tente novamente dentro de alguns minutos.',
};

const CODIGOS_SESSAO = new Set([
  'bad_jwt',
  'session_not_found',
  'user_not_found',
  'invalid_jwt',
  'no_authorization',
  'session_expired',
]);
const NOMES_SESSAO = new Set(['AuthSessionMissingError', 'AuthInvalidJwtError', 'AuthInvalidTokenResponseError']);
const MENSAGEM_SESSAO = /invalid jwt|jwt expired|token is expired|invalid token|auth session missing|bad_jwt/i;

/** Classifica o erro do getUser: 'sessao' (401), 'limite' (429) ou 'indisponivel' (503). */
function classificar(erro) {
  const estado = typeof erro?.status === 'number' ? erro.status : 0;
  const codigo = erro?.code;

  if (estado === 429 || codigo === 'over_request_rate_limit') return 'limite';
  if (erro?.name === 'AuthRetryableFetchError' || estado === 0 || estado >= 500) {
    // Sem resposta do Auth (ligação) ou falha do servidor: não é problema da sessão.
    return 'indisponivel';
  }
  if (
    estado === 401 ||
    estado === 403 ||
    CODIGOS_SESSAO.has(codigo) ||
    NOMES_SESSAO.has(erro?.name) ||
    MENSAGEM_SESSAO.test(String(erro?.message ?? ''))
  ) {
    return 'sessao';
  }
  return 'indisponivel';
}

/**
 * Valida o token Bearer com o Supabase e põe o utilizador em req.utilizador.
 * Nunca regista nem devolve o token. Só devolve 401 quando o problema é a sessão;
 * falhas passageiras do Auth dão 503/429 para o cliente não terminar a sessão.
 */
export function exigirSessao(supabase) {
  return async function exigirSessaoMiddleware(req, res, next) {
    if (!supabase) return res.status(503).json(ERRO_INDISPONIVEL);

    const cabecalho = req.headers.authorization;
    const partes = typeof cabecalho === 'string' ? cabecalho.split(' ') : [];
    if (partes.length !== 2 || partes[0].toLowerCase() !== 'bearer' || !partes[1]) {
      return res.status(401).json(ERRO_SESSAO);
    }

    let resultado;
    try {
      resultado = await supabase.auth.getUser(partes[1]);
    } catch {
      return res.status(503).json(ERRO_INDISPONIVEL);
    }

    const { data, error } = resultado ?? {};
    if (error) {
      const tipo = classificar(error);
      if (tipo === 'limite') return res.status(429).json(ERRO_LIMITE);
      if (tipo === 'sessao') return res.status(401).json(ERRO_SESSAO);
      return res.status(503).json(ERRO_INDISPONIVEL);
    }
    if (!data?.user) return res.status(401).json(ERRO_SESSAO);

    const { id, email, user_metadata: metadados } = data.user;
    req.utilizador = { id, email, metadados: metadados ?? {} };
    return next();
  };
}
