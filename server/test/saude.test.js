import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { criarApp } from '../src/app.js';

const simulado = (resultado) => ({
  auth: { admin: { listUsers: async () => resultado } },
});

describe('GET /api/saude', () => {
  it('devolve 200 quando a ligação funciona', async () => {
    const app = criarApp({ supabase: simulado({ data: {}, error: null }) });
    const res = await request(app).get('/api/saude');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ estado: 'ok', supabase: 'ligado' });
  });

  it('devolve 503 quando a ligação falha', async () => {
    const app = criarApp({ supabase: simulado({ data: null, error: new Error('x') }) });
    const res = await request(app).get('/api/saude');
    expect(res.status).toBe(503);
    expect(res.body.estado).toBe('erro');
    expect(res.body.mensagem).toMatch(/base de dados/);
  });

  it('devolve 503 quando falta configuração', async () => {
    const res = await request(criarApp({ supabase: null })).get('/api/saude');
    expect(res.status).toBe(503);
  });

  it('devolve 404 em português para rotas inexistentes', async () => {
    const res = await request(criarApp({ supabase: null })).get('/api/xpto');
    expect(res.status).toBe(404);
    expect(res.body.mensagem).toBe('Recurso não encontrado.');
  });
});
