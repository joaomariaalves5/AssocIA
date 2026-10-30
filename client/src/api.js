import { supabase } from './supabase.js';
import { SERVICO_INDISPONIVEL } from './auth/mensagens.js';

// Associação ativa: enviada em `X-Associacao-Id` nos pedidos às rotas da associação.
let associacaoAtiva = null;
export function definirAssociacaoAtiva(id) {
  associacaoAtiva = id ?? null;
}

export class NaoAutorizado extends Error {
  constructor() {
    super('Sessão terminada.');
    this.name = 'NaoAutorizado';
  }
}

// Falha que não termina a sessão (503, 429, rede...). A mensagem é para mostrar.
export class ErroApi extends Error {
  constructor(mensagem, status = 0, corpo = {}) {
    super(mensagem || SERVICO_INDISPONIVEL);
    this.name = 'ErroApi';
    this.status = status;
    // Corpo do erro do servidor (por exemplo `campos` e `codigo`).
    this.corpo = corpo;
  }
}

// fetch que junta o token da sessão. Contrato de erro do servidor:
// { "estado": "erro", "mensagem": "..." }.
// Só o 401 termina a sessão (as rotas protegidas redirecionam para /entrar)
// e lança NaoAutorizado. Outras falhas lançam ErroApi sem tocar na sessão.
export async function apiFetch(caminho, opcoes = {}) {
  const cabecalhos = new Headers(opcoes.headers);
  if (supabase) {
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (token) cabecalhos.set('Authorization', `Bearer ${token}`);
    } catch {
      // sem token o servidor responde 401 e tratamos aí
    }
  }
  if (associacaoAtiva && caminho !== '/api/eu' && !cabecalhos.has('X-Associacao-Id')) {
    cabecalhos.set('X-Associacao-Id', associacaoAtiva);
  }
  let resposta;
  try {
    resposta = await fetch(caminho, { ...opcoes, headers: cabecalhos });
  } catch (erro) {
    if (erro?.name === 'AbortError') throw erro;
    throw new ErroApi(SERVICO_INDISPONIVEL);
  }
  if (resposta.status === 401) {
    if (supabase) {
      try {
        await supabase.auth.signOut({ scope: 'local' });
      } catch {
        // o estado local é limpo pelo AuthContext ou pelo próximo pedido
      }
    }
    throw new NaoAutorizado();
  }
  if (!resposta.ok) {
    const dados = await resposta.json().catch(() => ({}));
    throw new ErroApi(dados?.mensagem, resposta.status, dados ?? {});
  }
  return resposta;
}
