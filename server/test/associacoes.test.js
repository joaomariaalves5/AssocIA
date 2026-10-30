import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { nifValido } from '../src/nif.js';

const TOKEN = 'token-ficticio-abc123';
const INES = { id: '11111111-1111-4111-8111-111111111101', email: 'ines.martins@exemplo.pt' };
const OUTRO = '99999999-9999-4999-8999-999999999999';
const CONCELHO = '22222222-2222-4222-8222-2222222222aa';
const PLANO = '33333333-3333-4333-8333-3333333333bb';
const ASSOC_ID = '44444444-4444-4444-8444-444444444444';

const BOM = {
  nome: '  Associação Fictícia  ',
  nif: '501234560',
  concelho_id: CONCELHO,
  plano_id: PLANO,
  inicio_mandato: '2026-01-01',
  fim_mandato: '2028-12-31',
};

/** Supabase simulado: cada tabela devolve as linhas dadas; regista chamadas. */
function simulado({ tabelas = {}, rpc = { data: ASSOC_ID, error: null }, erroTabela = null } = {}) {
  const chamadas = { filtros: [], rpc: [] };
  return {
    chamadas,
    auth: {
      admin: { listUsers: async () => ({ data: {}, error: null }) },
      getUser: async (t) =>
        t === TOKEN
          ? { data: { user: { ...INES, user_metadata: {} } }, error: null }
          : { data: { user: null }, error: { status: 401, message: 'invalid JWT' } },
    },
    rpc: async (nome, args) => {
      chamadas.rpc.push([nome, args]);
      return rpc;
    },
    from: (tabela) => {
      const resultado = erroTabela
        ? { data: null, error: erroTabela }
        : { data: tabelas[tabela] ?? null, error: null };
      const q = {
        select: () => q,
        order: () => Promise.resolve(resultado),
        eq: (coluna, valor) => {
          chamadas.filtros.push([tabela, coluna, valor]);
          return Object.assign(Promise.resolve(resultado), {
            maybeSingle: async () => resultado,
            single: async () => resultado,
          });
        },
      };
      return q;
    },
  };
}
const auth = (r) => r.set('Authorization', `Bearer ${TOKEN}`);
const post = (app, corpo) => auth(request(app).post('/api/associacoes')).send(corpo);
const assocCriada = { id: ASSOC_ID, nome: 'Associação Fictícia', estado: 'experimental', fim_experimental: '2026-11-30' };

describe('NIF', () => {
  it.each(['501234560', '509999999'])('%s é válido', (n) => expect(nifValido(n)).toBe(true));
  it.each(['501234561', '12345678', '5012345600', 'abcdefghi', '50123456a', '', null, 501234560])(
    '%s é inválido',
    (n) => expect(nifValido(n)).toBe(false),
  );
  it('resto menor que 2 dá controlo 0', () => {
    expect(nifValido('200000020')).toBe(true);
    expect(nifValido('200000021')).toBe(false);
  });
});

describe('sem sessão', () => {
  it.each([
    ['get', '/api/planos'],
    ['get', '/api/concelhos'],
    ['get', '/api/eu'],
    ['post', '/api/associacoes'],
  ])('%s %s devolve 401', async (metodo, caminho) => {
    const res = await request(criarApp({ supabase: simulado() }))[metodo](caminho).send({});
    expect(res.status).toBe(401);
  });
});

describe('GET /api/planos e /api/concelhos', () => {
  it('lista planos com preço numérico', async () => {
    const linhas = [
      { id: 'a', nome: 'Normal', preco_anual: '60.00', perfis_permitidos: ['direcao'], max_contas: 3 },
      { id: 'b', nome: 'Premium', preco_anual: 120, perfis_permitidos: ['direcao', 'tesouraria'], max_contas: null, extra: 1 },
    ];
    const res = await auth(request(criarApp({ supabase: simulado({ tabelas: { plano: linhas } }) })).get('/api/planos'));
    expect(res.status).toBe(200);
    expect(res.body.planos[0]).toEqual({ id: 'a', nome: 'Normal', preco_anual: 60, perfis_permitidos: ['direcao'], max_contas: 3 });
    expect(res.body.planos[1].max_contas).toBeNull();
    expect(res.body.planos[1]).not.toHaveProperty('extra');
  });

  it('lista concelhos', async () => {
    const linhas = [{ id: 'c', nome: 'Sardoal', distrito: 'Santarém' }];
    const res = await auth(request(criarApp({ supabase: simulado({ tabelas: { concelho: linhas } }) })).get('/api/concelhos'));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ concelhos: linhas });
  });

  it('erro da base de dados devolve 500 sem detalhes', async () => {
    const erroTabela = { message: 'relation "plano" does not exist', code: '42P01' };
    const res = await auth(request(criarApp({ supabase: simulado({ erroTabela }) })).get('/api/planos'));
    expect(res.status).toBe(500);
    expect(JSON.stringify(res.body)).not.toMatch(/relation|42P01/);
  });
});

describe('GET /api/eu', () => {
  it('sem associações devolve lista vazia', async () => {
    const res = await auth(request(criarApp({ supabase: simulado({ tabelas: { utilizador: { nome: 'Inês' }, membro: [] } }) })).get('/api/eu'));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: INES.id, email: INES.email, nome: 'Inês', associacoes: [] });
  });

  it('com associação filtra pelo utilizador da sessão', async () => {
    const membro = [{ perfis: ['direcao'], admin_conta: true, associacao: assocCriada }];
    const sb = simulado({ tabelas: { utilizador: { nome: 'Inês' }, membro } });
    const res = await auth(request(criarApp({ supabase: sb })).get('/api/eu'));
    expect(res.body.associacoes).toEqual([
      { id: ASSOC_ID, nome: 'Associação Fictícia', estado: 'experimental', fim_experimental: '2026-11-30', perfis: ['direcao'], admin_conta: true },
    ]);
    expect(sb.chamadas.filtros).toContainEqual(['membro', 'utilizador_id', INES.id]);
  });
});

describe('POST /api/associacoes', () => {
  it('regista, usa o id da sessão e ignora campos extra', async () => {
    const sb = simulado({ tabelas: { associacao: assocCriada } });
    const res = await post(criarApp({ supabase: sb }), { ...BOM, p_utilizador: OUTRO, utilizador_id: OUTRO, estado: 'ativa' });
    
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ associacao: assocCriada });
    expect(sb.chamadas.rpc).toEqual([
      [
        'registar_associacao',
        {
          p_utilizador: INES.id,
          p_nome: 'Associação Fictícia',
          p_nif: '501234560',
          p_concelho_id: CONCELHO,
          p_plano_id: PLANO,
          p_inicio_mandato: '2026-01-01',
          p_fim_mandato: '2028-12-31',
        },
      ],
    ]);
  });

  it.each([
    ['nome vazio', { nome: '   ' }, 'nome', 'Indique o nome da associação.'],
    ['nome de um carácter', { nome: 'a' }, 'nome', 'Indique o nome da associação.'],
    ['nome longo', { nome: 'a'.repeat(121) }, 'nome', 'O nome deve ter no máximo 120 caracteres.'],
    ['nome não texto', { nome: 5 }, 'nome', 'Indique o nome da associação.'],
    ['NIF curto', { nif: '50123456' }, 'nif', 'O NIF deve ter 9 dígitos.'],
    ['NIF com letras', { nif: '50123456a' }, 'nif', 'O NIF deve ter 9 dígitos.'],
    ['NIF número', { nif: 501234560 }, 'nif', 'O NIF deve ter 9 dígitos.'],
    ['NIF com dígito errado', { nif: '501234561' }, 'nif', 'O NIF não é válido.'],
    ['concelho em falta', { concelho_id: undefined }, 'concelho_id', 'Escolha um concelho.'],
    ['concelho não UUID', { concelho_id: 'abc' }, 'concelho_id', 'Escolha um concelho.'],
    ['plano em falta', { plano_id: undefined }, 'plano_id', 'Escolha um plano.'],
    ['início em falta', { inicio_mandato: undefined }, 'inicio_mandato', 'Indique a data de início do mandato.'],
    ['início 30 fev', { inicio_mandato: '2026-02-30' }, 'inicio_mandato', 'Indique a data de início do mandato.'],
    ['fim com formato errado', { fim_mandato: '31/12/2028' }, 'fim_mandato', 'Indique a data de fim do mandato.'],
    ['fim antes do início', { fim_mandato: '2025-12-31' }, 'fim_mandato', 'O fim do mandato tem de ser depois do início.'],
    ['fim igual ao início', { fim_mandato: '2026-01-01' }, 'fim_mandato', 'O fim do mandato tem de ser depois do início.'],
  ])('%s devolve 400 sem chamar a base de dados', async (_n, alteracao, campo, mensagem) => {
    const sb = simulado();
    const res = await post(criarApp({ supabase: sb }), { ...BOM, ...alteracao });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ estado: 'erro', mensagem: 'Corrija os campos assinalados.', campos: { [campo]: mensagem } });
    expect(sb.chamadas.rpc).toHaveLength(0);
  });

  it.each([
    ['array', '[1,2]'],
    ['texto JSON', '"x"'],
    ['JSON mal formado', '{nif'],
  ])('corpo %s devolve 400 Pedido inválido', async (_n, corpo) => {
    const res = await auth(request(criarApp({ supabase: simulado() })).post('/api/associacoes'))
      .set('Content-Type', 'application/json')
      .send(corpo);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ estado: 'erro', mensagem: 'Pedido inválido.' });
  });

  it('sem corpo devolve 400 Pedido inválido ou campos', async () => {
    const res = await auth(request(criarApp({ supabase: simulado() })).post('/api/associacoes'));
    expect(res.status).toBe(400);
  });

  const erroBd = (code, message, details = '') => simulado({ rpc: { data: null, error: { code, message, details } } });

  it('NIF duplicado devolve 409', async () => {
    const sb = erroBd('23505', 'duplicate key value violates unique constraint "associacao_nif_key"');
    const res = await post(criarApp({ supabase: sb }), BOM);
    const msg = 'Já existe uma associação registada com este NIF. Se a associação é sua, contacte a equipa AssocIA.';
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ estado: 'erro', mensagem: msg, campos: { nif: msg } });
  });

  it('já tem associação devolve 409', async () => {
    const res = await post(criarApp({ supabase: erroBd('P0001', 'ja_tem_associacao') }), BOM);
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ estado: 'erro', mensagem: 'Já tem uma associação registada.', codigo: 'ja_tem_associacao' });
  });

  it.each([
    ['23503', 'violates foreign key constraint "associacao_concelho_id_fkey"', { concelho_id: 'Escolha um concelho.' }],
    ['23503', 'violates foreign key constraint "associacao_plano_id_fkey"', { plano_id: 'Escolha um plano.' }],
    ['P0001', 'nome_invalido', { nome: 'Indique o nome da associação.' }],
    ['23514', 'new row violates check constraint "associacao_nif_check"', { nif: 'O NIF não é válido.' }],
    ['23514', 'new row for relation "associacao" violates check constraint "associacao_check"', { fim_mandato: 'O fim do mandato tem de ser depois do início.' }],
    ['23514', 'new row for relation "associacao" violates check constraint "outra_check"', {}],
  ])('erro %s da base de dados dá 400 por campo', async (code, message, campos) => {
    // details traz valores da linha (com "nif"): não pode influenciar o mapeamento
    const sb = simulado({ rpc: { data: null, error: { code, message, details: 'Failing row contains (nif, mandato)' } } });
    const res = await post(criarApp({ supabase: sb }), BOM);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ estado: 'erro', mensagem: 'Corrija os campos assinalados.', campos });
  });

  it('erro inesperado devolve 500 sem detalhes internos', async () => {
    const aviso = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await post(criarApp({ supabase: erroBd('XX000', 'segredo interno da bd') }), BOM);
    aviso.mockRestore();
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ estado: 'erro', mensagem: 'Ocorreu um erro inesperado. Tente novamente.' });
  });
});
