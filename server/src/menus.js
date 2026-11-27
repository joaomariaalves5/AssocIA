// Menus por perfil, como em docs/produto/ecras.md ("Menus por perfil").
export const ORDEM = [
  'painel', 'calendario', 'documentos', 'ag', 'eventos', 'socios',
  'tesouraria', 'burocracias', 'assistente', 'utilizadores', 'definicoes',
];

const item = (chave, rotulo, estado = 'ativo', acesso = 'total') => ({ chave, rotulo, estado, acesso });

const MENUS = {
  direcao: [
    item('painel', 'Painel'),
    item('calendario', 'Calendário'),
    item('documentos', 'Documentos'),
    item('eventos', 'Eventos e licenças'),
    item('socios', 'Sócios e quotas'),
    item('tesouraria', 'Tesouraria', 'em_breve'),
    item('burocracias', 'Burocracias'),
    item('assistente', 'Assistente', 'em_breve'),
    item('utilizadores', 'Utilizadores e perfis'),
    item('definicoes', 'Definições'),
  ],
  mesa_ag: [
    item('painel', 'Painel'),
    item('calendario', 'Calendário'),
    item('documentos', 'Documentos'),
    item('ag', 'Assembleia Geral'),
    item('socios', 'Sócios', 'ativo', 'leitura'),
    item('burocracias', 'Burocracias', 'ativo', 'leitura'),
  ],
  colaborador: [
    item('painel', 'Painel'),
    item('calendario', 'Calendário'),
    item('eventos', 'Eventos e licenças'),
    item('socios', 'Sócios', 'ativo', 'leitura'),
  ],
};

const PRECEDENCIA = ['direcao', 'mesa_ag', 'colaborador'];

// Itens que ficam "em breve" no modo de entrega (fora do cronograma entregue).
const FORA_DA_ENTREGA = ['documentos', 'tesouraria', 'burocracias', 'assistente', 'definicoes'];

// Rótulos e títulos dos perfis: definidos só aqui.
const PERFIS = {
  direcao: { rotulo: 'Direção', painelTitulo: 'Painel da Direção' },
  mesa_ag: { rotulo: 'Mesa da AG', painelTitulo: 'Painel da Mesa da AG' },
  colaborador: { rotulo: 'Colaborador', painelTitulo: 'Painel do Colaborador' },
};

/** [{ chave, rotulo }] dos perfis conhecidos, na ordem Direção, Mesa da AG, Colaborador. */
export function perfisDetalhe(perfis) {
  return PRECEDENCIA.filter((p) => (perfis ?? []).includes(p)).map((chave) => ({
    chave,
    rotulo: PERFIS[chave].rotulo,
  }));
}

/** Título do painel do perfil principal (null se nenhum conhecido). */
export function painelTitulo(perfis) {
  const p = perfilPrincipal(perfis);
  return p ? PERFIS[p].painelTitulo : null;
}

/** Perfil do painel: direcao > mesa_ag > colaborador (null se nenhum conhecido). */
export function perfilPrincipal(perfis) {
  return PRECEDENCIA.find((p) => (perfis ?? []).includes(p)) ?? null;
}

/**
 * União dos menus dos perfis, na ordem canónica; o acesso "total" vence "leitura".
 * Em modo de entrega, os itens fora da entrega ficam "em_breve" (não se acrescentam itens).
 */
export function menuDosPerfis(perfis, { modoEntrega = false } = {}) {
  const porChave = new Map();
  for (const perfil of PRECEDENCIA) {
    if (!(perfis ?? []).includes(perfil)) continue;
    for (const it of MENUS[perfil]) {
      const atual = porChave.get(it.chave);
      if (!atual) {
        porChave.set(it.chave, { ...it });
        continue;
      }
      const estado = atual.estado === 'em_breve' && it.estado === 'em_breve' ? 'em_breve' : 'ativo';
      if (it.acesso === 'total' && atual.acesso !== 'total') {
        porChave.set(it.chave, { ...it, estado });
      } else {
        atual.estado = estado;
      }
    }
  }
  return ORDEM.filter((c) => porChave.has(c)).map((c) => {
    const it = porChave.get(c);
    return modoEntrega && FORA_DA_ENTREGA.includes(c) ? { ...it, estado: 'em_breve' } : it;
  });
}
