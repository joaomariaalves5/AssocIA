import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { criarApp } from '../src/app.js';

const ERRO_SESSAO = { estado: 'erro', mensagem: 'Sessão em falta ou expirada. Entre novamente.' };
const ERRO_INDISPONIVEL = { estado: 'erro', mensagem: 'Serviço indisponível. Tente mais tarde.' };
const ERRO_LIMITE = {
  estado: 'erro',
  mensagem: 'Demasiados pedidos. Tente novamente dentro de alguns minutos.',
};
const TOKEN = 'token-fictício-abc123';
const INES = { id: '11111111-1111-4111-8111-111111111101', email: 'ines.martins@exemplo.pt' };

function simulado({ user = INES, userMeta = {}, erroAuth = null, linha = null, erroBd = null } = {}) {
  return {
    auth: {
      admin: { listUsers: async () => ({ data: {}, error: null }) },
      getUser: async (t) =>
        t === TOKEN && !erroAuth
          ? { data: { user: { ...user, user_metadata: userMeta } }, error: null }
          : { data: { user: null }, error: erroAuth ?? { status: 401, message: 'invalid JWT' } },
    },
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: linha, error: erroBd }) }),
      }),
    }),
  };
}
const comToken = (app, caminho = '/api/eu') =>
  request(app).get(caminho).set('Authorization', `Bearer ${TOKEN}`);

describe('sessão na API', () => {
  it('sem cabeçalho devolve 401', async () => {
    const res = await request(criarApp({ supabase: simulado() })).get('/api/eu');
    expect(res.status).toBe(401);
    expect(res.body).toEqual(ERRO_SESSAO);
  });

  it('cabeçalho mal formado devolve 401', async () => {
    const res = await request(criarApp({ supabase: simulado() })).get('/api/eu').set('Authorization', 'Basic x');
    expect(res.status).toBe(401);
    expect(res.body).toEqual(ERRO_SESSAO);
  });

  it('token inválido devolve 401 sem expor o token', async () => {
    const res = await request(criarApp({ supabase: simulado() }))
      .get('/api/eu')
      .set('Authorization', 'Bearer outro-token-secreto');
    expect(res.status).toBe(401);
    expect(res.body).toEqual(ERRO_SESSAO);
    expect(JSON.stringify(res.body)).not.toContain('outro-token-secreto');
  });

  it.each([
    ['falha de ligação (status 0)', { status: 0, name: 'AuthRetryableFetchError', message: 'detalhe interno' }],
    ['falha de ligação sem status', { name: 'AuthRetryableFetchError', message: 'detalhe interno' }],
    ['erro 5xx', { status: 502, message: 'detalhe interno' }],
    ['erro desconhecido', { status: 418, message: 'detalhe interno' }],
    ['erro sem forma conhecida', { message: 'detalhe interno' }],
  ])('%s devolve 503 sem detalhes', async (_nome, erroAuth) => {
    const res = await comToken(criarApp({ supabase: simulado({ erroAuth }) }));
    expect(res.status).toBe(503);
    expect(res.body).toEqual(ERRO_INDISPONIVEL);
    expect(JSON.stringify(res.body)).not.toContain('detalhe interno');
    expect(JSON.stringify(res.body)).not.toContain(TOKEN);
  });

  it('exceção ao chamar o Auth devolve 503', async () => {
    const sb = simulado();
    sb.auth.getUser = async () => {
      throw new Error('rede em baixo');
    };
    const res = await comToken(criarApp({ supabase: sb }));
    expect(res.status).toBe(503);
    expect(res.body).toEqual(ERRO_INDISPONIVEL);
  });

  it.each([
    ['status 429', { status: 429, message: 'x' }],
    ['código over_request_rate_limit', { status: 400, code: 'over_request_rate_limit', message: 'x' }],
  ])('limite de pedidos (%s) devolve 429', async (_nome, erroAuth) => {
    const res = await comToken(criarApp({ supabase: simulado({ erroAuth }) }));
    expect(res.status).toBe(429);
    expect(res.body).toEqual(ERRO_LIMITE);
    expect(JSON.stringify(res.body)).not.toContain(TOKEN);
  });

  it.each([
    ['status 401', { status: 401, message: 'x' }],
    ['status 403', { status: 403, message: 'x' }],
    ['código bad_jwt', { status: 400, code: 'bad_jwt', message: 'x' }],
    ['código session_not_found', { status: 400, code: 'session_not_found', message: 'x' }],
    ['código user_not_found', { status: 400, code: 'user_not_found', message: 'x' }],
    ['mensagem de token inválido', { status: 400, message: 'invalid JWT: unable to parse' }],
  ])('erro de sessão (%s) devolve 401 sem expor o token', async (_nome, erroAuth) => {
    const res = await comToken(criarApp({ supabase: simulado({ erroAuth }) }));
    expect(res.status).toBe(401);
    expect(res.body).toEqual(ERRO_SESSAO);
    expect(JSON.stringify(res.body)).not.toContain(TOKEN);
  });

  it('token válido devolve 200 com o nome da tabela', async () => {
    const app = criarApp({ supabase: simulado({ linha: { nome: 'Inês Martins' } }) });
    const res = await comToken(app);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: INES.id, email: INES.email, nome: 'Inês Martins', associacoes: [] });
  });

  it('sem linha em utilizador usa o nome dos metadados', async () => {
    const app = criarApp({ supabase: simulado({ userMeta: { nome: 'Inês M.' } }) });
    expect((await comToken(app)).body.nome).toBe('Inês M.');
  });

  it('sem linha nem metadados usa a parte do email', async () => {
    const app = criarApp({ supabase: simulado() });
    expect((await comToken(app)).body.nome).toBe('ines.martins');
  });

  it('erro na consulta devolve 500 em português', async () => {
    const app = criarApp({ supabase: simulado({ erroBd: new Error('select falhou') }) });
    const res = await comToken(app);
    expect(res.status).toBe(500);
    expect(res.body.mensagem).toMatch(/erro inesperado/);
    expect(JSON.stringify(res.body)).not.toContain('select falhou');
  });

  it('sem supabase devolve 503', async () => {
    const res = await request(criarApp({ supabase: null })).get('/api/eu').set('Authorization', `Bearer ${TOKEN}`);
    expect(res.status).toBe(503);
    expect(res.body).toEqual(ERRO_INDISPONIVEL);
  });

  it('/api/saude continua pública', async () => {
    const res = await request(criarApp({ supabase: simulado() })).get('/api/saude');
    expect(res.status).toBe(200);
  });

  it('rota inexistente em /api é protegida por defeito', async () => {
    const app = criarApp({ supabase: simulado() });
    const sem = await request(app).get('/api/xpto');
    expect(sem.status).toBe(401);
    expect(sem.body).toEqual(ERRO_SESSAO);
    const com = await comToken(app, '/api/xpto');
    expect(com.status).toBe(404);
    expect(com.body.mensagem).toBe('Recurso não encontrado.');
  });
});
