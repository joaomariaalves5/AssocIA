const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ERRO_ASSOCIACAO = {
  estado: 'erro',
  mensagem: 'Não pertence a esta associação.',
  codigo: 'associacao_invalida',
};

/**
 * Identifica a associação e o perfil de quem pede (a montar depois de exigirSessao).
 * O utilizador vem sempre de req.utilizador (token validado), nunca do corpo.
 * O cabeçalho X-Associacao-Id só escolhe entre as associações DESSE utilizador.
 * Põe req.membro = { associacaoId, associacao, perfis, admin_conta, acesso_financas }.
 */
export function exigirMembro(supabase) {
  return async function exigirMembroMiddleware(req, res, next) {
    try {
      const cabecalho = req.headers['x-associacao-id'];
      let escolhida = null;
      if (cabecalho !== undefined) {
        if (typeof cabecalho !== 'string' || !UUID.test(cabecalho)) {
          return res
            .status(400)
            .json({ estado: 'erro', mensagem: 'Associação inválida.', codigo: 'associacao_invalida' });
        }
        escolhida = cabecalho.toLowerCase();
      }

      const { data, error } = await supabase
        .from('membro')
        .select(
          'associacao_id, perfis, admin_conta, acesso_financas, associacao:associacao_id(id, nome, estado, fim_experimental)',
        )
        .eq('utilizador_id', req.utilizador.id);
      if (error) throw error;

      const linhas = (Array.isArray(data) ? data : []).filter((m) => m && m.associacao_id);
      let linha;
      if (escolhida) {
        linha = linhas.find((m) => String(m.associacao_id).toLowerCase() === escolhida);
        if (!linha) return res.status(403).json(ERRO_ASSOCIACAO);
      } else if (linhas.length === 0) {
        return res
          .status(403)
          .json({ estado: 'erro', mensagem: 'Ainda não tem uma associação.', codigo: 'sem_associacao' });
      } else if (linhas.length > 1) {
        return res
          .status(400)
          .json({ estado: 'erro', mensagem: 'Escolha uma associação.', codigo: 'escolha_associacao' });
      } else {
        linha = linhas[0];
      }

      const a = Array.isArray(linha.associacao) ? linha.associacao[0] : linha.associacao;
      req.membro = {
        associacaoId: linha.associacao_id,
        associacao: {
          id: a?.id ?? linha.associacao_id,
          nome: a?.nome ?? '',
          estado: a?.estado ?? null,
          fim_experimental: a?.fim_experimental ?? null,
        },
        perfis: Array.isArray(linha.perfis) ? linha.perfis : [],
        admin_conta: Boolean(linha.admin_conta),
        acesso_financas: Boolean(linha.acesso_financas),
      };
      return next();
    } catch (e) {
      return next(e);
    }
  };
}

/** Exige que o membro tenha pelo menos um dos perfis indicados. */
export function exigirPerfil(...perfis) {
  return function exigirPerfilMiddleware(req, res, next) {
    const meus = req.membro?.perfis ?? [];
    if (!meus.some((p) => perfis.includes(p))) {
      return res
        .status(403)
        .json({ estado: 'erro', mensagem: 'Não tem permissão para esta ação.', codigo: 'sem_permissao' });
    }
    return next();
  };
}

/**
 * Exige administrador da conta com perfil Direção (a montar depois de exigirMembro).
 * Gerir utilizadores e perfis é só dele.
 */
export function exigirAdminConta(req, res, next) {
  if (!req.membro?.admin_conta || !req.membro.perfis.includes('direcao')) {
    return res
      .status(403)
      .json({ estado: 'erro', mensagem: 'Não tem permissão para esta ação.', codigo: 'sem_permissao' });
  }
  return next();
}

/**
 * Exige perfil Direção com acesso a finanças (a montar depois de exigirMembro).
 * Registar quotas e editar o mandato e o valor da quota é só deste perfil.
 */
export function exigirFinancas(req, res, next) {
  if (!req.membro?.perfis.includes('direcao') || !req.membro.acesso_financas) {
    return res
      .status(403)
      .json({ estado: 'erro', mensagem: 'Não tem permissão para esta ação.', codigo: 'sem_permissao' });
  }
  return next();
}
