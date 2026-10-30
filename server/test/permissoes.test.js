import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { menuDosPerfis, perfilPrincipal } from '../src/menus.js';

const A = '44444444-4444-4444-8444-4444444444a1'; // Associação de Jovens do Sardoal
const B = '44444444-4444-4444-8444-4444444444b2'; // outra associação
const INEXISTENTE = '44444444-4444-4444-8444-4444444444c3';

const U = {
  ines: { id: '11111111-1111-4111-8111-111111111101', email: 'ines.martins@exemplo.pt', nome: 'Inês Martins' },
  rui: { id: '11111111-1111-4111-8111-111111111104', email: 'rui.fernandes@exemplo.pt', nome: 'Rui Fernandes' },
  marta: { id: '11111111-1111-4111-8111-111111111105', email: 'marta.sousa@exemplo.pt', nome: 'Marta Sousa' },
  carla: { id: '11111111-1111-4111-8111-111111111106', email: 'carla.ribeiro@exemplo.pt', nome: 'Carla Ribeiro' },
  duplo: { id: '11111111-1111-4111-8111-111111111107', email: 'duplo@exemplo.pt', nome: 'Duarte Pires' },
  misto: { id: '11111111-1111-4111-8111-111111111108', email: 'misto@exemplo.pt', nome: 'Mário Gomes' },
  sem: { id: '11111111-1111-4111-8111-111111111109', email: 'sem.assoc@exemplo.pt', nome: 'Sofia Dias' },
};
const token = (k) => `token-${k}`;

const ASSOC = {
  [A]: { id: A, nome: 'Associação de Jovens do Sardoal', estado: 'experimental', fim_experimental: '2026-11-30' },
  [B]: { id: B, nome: 'Associação Fictícia B', estado: 'ativa', fim_experimental: null },
};
const m = (u, assoc, perfis, extra = {}) => ({
  utilizador_id: U[u].id,
  associacao_id: assoc,
  perfis,
  cargo: null,
  admin_conta: false,
  acesso_financas: false,
  ...extra,
});
const MEMBROS = [
  m('ines', A, ['direcao'], { cargo: 'Presidente', admin_conta: true, acesso_financas: true }),
  m('rui', A, ['mesa_ag'], { cargo: 'Presidente da Mesa da AG' }),
  m('marta', A, ['colaborador']),
  m('misto', A, ['mesa_ag', 'colaborador']),
  m('duplo', A, ['direcao', 'colaborador'], { acesso_financas: true }),
  m('carla', B, ['direcao'], { admin_conta: true }),
  // quem tem duas associações
  m('duplo', B, ['colaborador']),
];

/** Supabase simulado com filtros .eq reais sobre as linhas. */
function simulado({ erroMembro = false } = {}) {
  const chamadas = [];
  const porToken = Object.fromEntries(Object.keys(U).map((k) => [token(k), U[k]]));
  return {
    chamadas,
    auth: {
      admin: { listUsers: async () => ({ data: {}, error: null }) },
      getUser: async (t) =>
        porToken[t]
          ? { data: { user: { id: porToken[t].id, email: porToken[t].email, user_metadata: {} } }, error: null }
          : { data: { user: null }, error: { status: 401, message: 'invalid JWT' } },
    },
    from: (tabela) => {
      const filtros = [];
      const linhas = () => {
        let base;
        if (tabela === 'membro') {
          base = MEMBROS.map((x) => ({
            ...x,
            associacao: ASSOC[x.associacao_id],
            utilizador: Object.values(U).find((u) => u.id === x.utilizador_id) && {
              nome: Object.values(U).find((u) => u.id === x.utilizador_id).nome,
              email: Object.values(U).find((u) => u.id === x.utilizador_id).email,
            },
          }));
        } else if (tabela === 'utilizador') {
          base = Object.values(U).map((u) => ({ id: u.id, nome: u.nome }));
        } else base = [];
        return base.filter((r) => filtros.every(([c, v]) => r[c] === v));
      };
      const resultado = () =>
        tabela === 'membro' && erroMembro
          ? { data: null, error: { message: 'segredo interno', code: 'XX000' } }
          : { data: linhas(), error: null };
      const q = {
        select: () => q,
        eq: (coluna, valor) => {
          filtros.push([coluna, valor]);
          chamadas.push([tabela, coluna, valor]);
          return Object.assign(Promise.resolve(resultado()), {
            maybeSingle: async () => {
              const r = resultado();
              return { data: r.data?.[0] ?? null, error: r.error };
            },
          });
        },
      };
      return q;
    },
  };
}
const app = (opcoes) => {
  const sb = simulado(opcoes);
  return { sb, app: criarApp({ supabase: sb }) };
};
const pedir = (a, caminho, quem, cab = {}) => {
  let r = request(a).get(caminho);
  if (quem) r = r.set('Authorization', `Bearer ${token(quem)}`);
  for (const [k, v] of Object.entries(cab)) r = r.set(k, v);
  return r;
};

describe('menus (funções puras)', () => {
  const chaves = (p) => menuDosPerfis(p).map((i) => i.chave);
  it('Direção tem 10 itens, com Tesouraria e Assistente em breve', () => {
    const menu = menuDosPerfis(['direcao']);
    expect(menu).toHaveLength(10);
    expect(menu.filter((i) => i.estado === 'em_breve').map((i) => i.chave)).toEqual(['tesouraria', 'assistente']);
    expect(menu.find((i) => i.chave === 'socios')).toEqual({
      chave: 'socios', rotulo: 'Sócios e quotas', estado: 'ativo', acesso: 'total',
    });
  });
  it('Mesa da AG tem 6 itens e Colaborador 4', () => {
    expect(chaves(['mesa_ag'])).toEqual(['painel', 'calendario', 'documentos', 'ag', 'socios', 'burocracias']);
    expect(menuDosPerfis(['mesa_ag']).find((i) => i.chave === 'burocracias').acesso).toBe('leitura');
    expect(chaves(['colaborador'])).toEqual(['painel', 'calendario', 'eventos', 'socios']);
    expect(menuDosPerfis(['colaborador']).find((i) => i.chave === 'socios')).toMatchObject({
      rotulo: 'Sócios', acesso: 'leitura',
    });
  });
  it('união ordenada, sem duplicados, com o nível mais alto', () => {
    expect(chaves(['colaborador', 'mesa_ag'])).toEqual([
      'painel', 'calendario', 'documentos', 'ag', 'eventos', 'socios', 'burocracias',
    ]);
    const u = menuDosPerfis(['colaborador', 'direcao']);
    expect(u).toHaveLength(10);
    expect(u.find((i) => i.chave === 'socios')).toMatchObject({ rotulo: 'Sócios e quotas', acesso: 'total' });
    expect(menuDosPerfis(['mesa_ag', 'direcao']).find((i) => i.chave === 'burocracias').acesso).toBe('total');
  });
  it('perfilPrincipal segue direcao > mesa_ag > colaborador', () => {
    expect(perfilPrincipal(['colaborador', 'direcao'])).toBe('direcao');
    expect(perfilPrincipal(['colaborador', 'mesa_ag'])).toBe('mesa_ag');
    expect(perfilPrincipal(['colaborador'])).toBe('colaborador');
    expect(perfilPrincipal([])).toBeNull();
  });
});

describe('sessão e associação', () => {
  it.each(['/api/painel', '/api/membros'])('%s sem token devolve 401', async (c) => {
    expect((await pedir(app().app, c, null)).status).toBe(401);
  });

  it('sem associação devolve 403 sem_associacao', async () => {
    const res = await pedir(app().app, '/api/painel', 'sem');
    expect(res.status).toBe(403);
    expect(res.body).toEqual({ estado: 'erro', mensagem: 'Ainda não tem uma associação.', codigo: 'sem_associacao' });
  });

  it('associação alheia e inexistente dão o mesmo 403', async () => {
    const a = app().app;
    const alheia = await pedir(a, '/api/painel', 'ines', { 'X-Associacao-Id': B });
    const inexistente = await pedir(a, '/api/painel', 'ines', { 'X-Associacao-Id': INEXISTENTE });
    expect(alheia.status).toBe(403);
    expect(alheia.body).toEqual({ estado: 'erro', mensagem: 'Não pertence a esta associação.', codigo: 'associacao_invalida' });
    expect(inexistente.status).toBe(403);
    expect(inexistente.body).toEqual(alheia.body);
  });

  it('cabeçalho mal formado devolve 400', async () => {
    const res = await pedir(app().app, '/api/painel', 'ines', { 'X-Associacao-Id': 'nao-e-uuid' });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ estado: 'erro', mensagem: 'Associação inválida.', codigo: 'associacao_invalida' });
  });

  it('duas associações sem cabeçalho devolve 400 escolha_associacao', async () => {
    const res = await pedir(app().app, '/api/painel', 'duplo');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ estado: 'erro', mensagem: 'Escolha uma associação.', codigo: 'escolha_associacao' });
  });

  it('duas associações com cabeçalho certo usam a escolhida', async () => {
    const a = app().app;
    const ra = await pedir(a, '/api/painel', 'duplo', { 'X-Associacao-Id': A });
    expect(ra.status).toBe(200);
    expect(ra.body.associacao.id).toBe(A);
    expect(ra.body.perfis).toEqual(['direcao', 'colaborador']);
    const rb = await pedir(a, '/api/painel', 'duplo', { 'X-Associacao-Id': B });
    expect(rb.body.associacao.id).toBe(B);
    expect(rb.body.painel).toBe('colaborador');
  });

  it('erro da base de dados não revela detalhes', async () => {
    const res = await pedir(app({ erroMembro: true }).app, '/api/painel', 'ines');
    expect(res.status).toBe(500);
    expect(JSON.stringify(res.body)).not.toMatch(/segredo|XX000/);
  });

  it('o utilizador vem sempre do token, nunca do cabeçalho nem do corpo', async () => {
    const { sb, app: a } = app();
    const res = await request(a)
      .get('/api/painel')
      .set('Authorization', `Bearer ${token('marta')}`)
      .set('X-Utilizador-Id', U.ines.id)
      .send({ utilizador_id: U.ines.id });
    expect(res.status).toBe(200);
    expect(res.body.utilizador.id).toBe(U.marta.id);
    expect(res.body.painel).toBe('colaborador');
    const ids = sb.chamadas.filter(([, c]) => c === 'utilizador_id' || c === 'id').map(([, , v]) => v);
    expect(ids.every((v) => v === U.marta.id)).toBe(true);
  });
});

describe('GET /api/painel', () => {
  it('Direção: associação, utilizador, perfis, painel e menu', async () => {
    const res = await pedir(app().app, '/api/painel', 'ines');
    expect(res.status).toBe(200);
    expect(res.body.associacao).toEqual(ASSOC[A]);
    expect(res.body.utilizador).toEqual({ id: U.ines.id, nome: 'Inês Martins', email: U.ines.email });
    expect(res.body.perfis).toEqual(['direcao']);
    expect(res.body.painel).toBe('direcao');
    expect(res.body.menu).toHaveLength(10);
    expect(res.body.perfis_detalhe).toEqual([{ chave: 'direcao', rotulo: 'Direção' }]);
    expect(res.body.painel_titulo).toBe('Painel da Direção');
  });
  it('Mesa da AG', async () => {
    const res = await pedir(app().app, '/api/painel', 'rui');
    expect(res.body.painel).toBe('mesa_ag');
    expect(res.body.perfis_detalhe).toEqual([{ chave: 'mesa_ag', rotulo: 'Mesa da AG' }]);
    expect(res.body.painel_titulo).toBe('Painel da Mesa da AG');
    expect(res.body.menu).toHaveLength(6);
  });
  it('Colaborador', async () => {
    const res = await pedir(app().app, '/api/painel', 'marta');
    expect(res.body.painel).toBe('colaborador');
    expect(res.body.menu).toHaveLength(4);
    expect(res.body.perfis_detalhe).toEqual([{ chave: 'colaborador', rotulo: 'Colaborador' }]);
    expect(res.body.painel_titulo).toBe('Painel do Colaborador');
  });
  it('vários perfis: detalhe na ordem Direção, Mesa da AG, Colaborador', async () => {
    const res = await pedir(app().app, '/api/painel', 'duplo', { 'X-Associacao-Id': A });
    expect(res.body.perfis_detalhe).toEqual([
      { chave: 'direcao', rotulo: 'Direção' },
      { chave: 'colaborador', rotulo: 'Colaborador' },
    ]);
    expect(res.body.painel_titulo).toBe('Painel da Direção');
  });
  it('Mesa da AG + Colaborador: união e painel mesa_ag', async () => {
    const res = await pedir(app().app, '/api/painel', 'misto');
    expect(res.body.painel).toBe('mesa_ag');
    expect(res.body.menu.map((i) => i.chave)).toEqual([
      'painel', 'calendario', 'documentos', 'ag', 'eventos', 'socios', 'burocracias',
    ]);
  });
  it('Direção + Colaborador: Sócios e quotas total, painel direcao', async () => {
    const res = await pedir(app().app, '/api/painel', 'duplo', { 'X-Associacao-Id': A });
    expect(res.body.painel).toBe('direcao');
    expect(res.body.menu.find((i) => i.chave === 'socios')).toMatchObject({ rotulo: 'Sócios e quotas', acesso: 'total' });
  });
});

describe('GET /api/membros', () => {
  it.each(['marta', 'rui'])('%s recebe 403 sem_permissao', async (quem) => {
    const res = await pedir(app().app, '/api/membros', quem);
    expect(res.status).toBe(403);
    expect(res.body).toEqual({ estado: 'erro', mensagem: 'Não tem permissão para esta ação.', codigo: 'sem_permissao' });
  });

  it('a Direção vê só os membros da sua associação, por nome', async () => {
    const { sb, app: a } = app();
    const res = await pedir(a, '/api/membros', 'ines');
    expect(res.status).toBe(200);
    expect(res.body.membros.map((x) => x.nome)).toEqual([
      'Duarte Pires', 'Inês Martins', 'Marta Sousa', 'Mário Gomes', 'Rui Fernandes',
    ].sort((x, y) => x.localeCompare(y, 'pt')));
    expect(res.body.membros.map((x) => x.utilizador_id)).not.toContain(U.carla.id);
    expect(res.body.membros.find((x) => x.nome === 'Inês Martins')).toEqual({
      utilizador_id: U.ines.id,
      nome: 'Inês Martins',
      email: U.ines.email,
      perfis: ['direcao'],
      cargo: 'Presidente',
      admin_conta: true,
      acesso_financas: true,
    });
    expect(sb.chamadas).toContainEqual(['membro', 'associacao_id', A]);
  });

  it('Direção de uma associação não lê a outra mesmo com cabeçalho', async () => {
    const res = await pedir(app().app, '/api/membros', 'ines', { 'X-Associacao-Id': B });
    expect(res.status).toBe(403);
    expect(res.body.codigo).toBe('associacao_invalida');
  });

  it('a Carla (outra associação) só vê a sua', async () => {
    const res = await pedir(app().app, '/api/membros', 'carla');
    expect(res.body.membros.map((x) => x.utilizador_id).sort()).toEqual([U.carla.id, U.duplo.id].sort());
  });
});
