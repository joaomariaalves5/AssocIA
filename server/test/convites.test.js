import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { hashToken } from '../src/convites.js';
import { criarEnviadorResend, formatarData } from '../src/email.js';

const A = '44444444-4444-4444-8444-4444444444a1'; // plano Normal
const B = '44444444-4444-4444-8444-4444444444b2'; // plano Premium
const C = '44444444-4444-4444-8444-4444444444c3'; // outra associação (Normal)

const PLANOS = {
  normal: { nome: 'Normal', perfis_permitidos: ['direcao'], max_contas: 3 },
  premium: { nome: 'Premium', perfis_permitidos: ['direcao', 'mesa_ag', 'colaborador'], max_contas: null },
};
const uid = (n) => `11111111-1111-4111-8111-1111111111${String(n).padStart(2, '0')}`;
const U = {
  ines: { id: uid(1), email: 'ines.martins@exemplo.pt', nome: 'Inês Martins' }, // admin A
  dir: { id: uid(2), email: 'dir@exemplo.pt', nome: 'Diana Reis' }, // direção não admin A
  marta: { id: uid(3), email: 'marta.sousa@exemplo.pt', nome: 'Marta Sousa' }, // colaborador A
  carla: { id: uid(4), email: 'carla.ribeiro@exemplo.pt', nome: 'Carla Ribeiro' }, // admin B
  pedro: { id: uid(5), email: 'pedro.nunes@exemplo.pt', nome: 'Pedro Nunes' }, // sem associação
  rita: { id: uid(6), email: 'rita@exemplo.pt', nome: 'Rita Lopes' }, // admin C
};
const tk = (k) => `token-${k}`;
const LIVRE = 'a'.repeat(43);

let tabelas;
let enviados;
let falhaEmail;
let enviarEmail;

function reiniciar() {
  tabelas = {
    associacao: [
      { id: A, nome: 'Associação A', estado: 'ativa', fim_experimental: null, plano: PLANOS.normal },
      { id: B, nome: 'Associação B', estado: 'ativa', fim_experimental: null, plano: PLANOS.premium },
      { id: C, nome: 'Associação C', estado: 'ativa', fim_experimental: null, plano: PLANOS.normal },
    ],
    utilizador: Object.values(U).map((u) => ({ id: u.id, nome: u.nome, email: u.email })),
    membro: [
      { utilizador_id: U.ines.id, associacao_id: A, perfis: ['direcao'], admin_conta: true, acesso_financas: true },
      { utilizador_id: U.dir.id, associacao_id: A, perfis: ['direcao'], admin_conta: false, acesso_financas: false },
      { utilizador_id: U.marta.id, associacao_id: A, perfis: ['colaborador'], admin_conta: false, acesso_financas: false },
      { utilizador_id: U.carla.id, associacao_id: B, perfis: ['direcao'], admin_conta: true, acesso_financas: true },
      { utilizador_id: U.rita.id, associacao_id: C, perfis: ['direcao'], admin_conta: true, acesso_financas: true },
    ],
    convite: [],
  };
  enviados = [];
  falhaEmail = false;
  enviarEmail = vi.fn(async (msg) => {
    if (falhaEmail) throw new Error('rede');
    enviados.push(msg);
  });
}

const embutir = (tabela, l) => {
  if (tabela === 'membro') {
    const u = tabelas.utilizador.find((x) => x.id === l.utilizador_id);
    return { ...l, utilizador: u && { nome: u.nome, email: u.email }, associacao: tabelas.associacao.find((x) => x.id === l.associacao_id) };
  }
  if (tabela === 'convite') return { ...l, associacao: tabelas.associacao.find((x) => x.id === l.associacao_id) };
  return l;
};

function rpcAceitar({ p_token_hash, p_utilizador_id }) {
  const e = (m) => ({ data: null, error: { code: 'P0001', message: m } });
  const c = tabelas.convite.find((x) => x.token_hash === p_token_hash);
  if (!c) return e('convite_inexistente');
  if (c.estado !== 'pendente') return e('convite_nao_pendente');
  if (new Date(c.expira_em) <= new Date()) return e('convite_expirado');
  const u = tabelas.utilizador.find((x) => x.id === p_utilizador_id);
  if (!u || u.email.toLowerCase() !== c.email) return e('email_diferente');
  if (tabelas.membro.some((m) => m.utilizador_id === p_utilizador_id && m.associacao_id === c.associacao_id)) {
    return e('ja_e_membro');
  }
  tabelas.membro.push({
    utilizador_id: p_utilizador_id,
    associacao_id: c.associacao_id,
    perfis: c.perfis,
    admin_conta: false,
    acesso_financas: false,
  });
  c.estado = 'aceite';
  return { data: 'membro-id', error: null };
}

function simulado() {
  const porToken = Object.fromEntries(Object.keys(U).map((k) => [tk(k), U[k]]));
  return {
    auth: {
      admin: { listUsers: async () => ({ data: {}, error: null }) },
      getUser: async (t) =>
        porToken[t]
          ? { data: { user: { id: porToken[t].id, email: porToken[t].email, user_metadata: {} } }, error: null }
          : { data: { user: null }, error: { status: 401, message: 'invalid JWT' } },
    },
    rpc: async (nome, args) => (nome === 'aceitar_convite' ? rpcAceitar(args) : { data: null, error: { message: 'x' } }),
    from: (tabela) => {
      const filtros = [];
      let modo = 'select';
      let patch;
      let novo;
      let ordem;
      let max;
      const executar = () => {
        if (modo === 'insert') {
          const linha = {
            id: crypto.randomUUID(),
            estado: 'pendente',
            criado_em: new Date().toISOString(),
            ...novo,
          };
          if (
            tabelas.convite.some(
              (x) => x.associacao_id === linha.associacao_id && x.email === linha.email && x.estado === 'pendente',
            )
          ) {
            return { data: null, error: { code: '23505', message: 'duplicate key' } };
          }
          tabelas.convite.push(linha);
          return { data: [linha], error: null };
        }
        let linhas = tabelas[tabela].filter((l) => filtros.every((f) => f(l)));
        if (modo === 'update') {
          linhas.forEach((l) => Object.assign(l, patch));
          return { data: linhas, error: null };
        }
        if (ordem) linhas = [...linhas].sort((a, b) => String(b[ordem]).localeCompare(String(a[ordem])));
        if (max) linhas = linhas.slice(0, max);
        return { data: linhas.map((l) => embutir(tabela, l)), error: null };
      };
      const q = {
        select: () => q,
        insert: (v) => ((modo = 'insert'), (novo = v), q),
        update: (v) => ((modo = 'update'), (patch = v), q),
        eq: (c, v) => (filtros.push((l) => l[c] === v), q),
        gt: (c, v) => (filtros.push((l) => String(l[c]) > v), q),
        lt: (c, v) => (filtros.push((l) => String(l[c]) < v), q),
        order: (c) => ((ordem = c), q),
        limit: (n) => ((max = n), q),
        maybeSingle: async () => {
          const r = executar();
          return { data: r.data?.[0] ?? null, error: r.error };
        },
        single: async () => {
          const r = executar();
          return { data: r.data?.[0] ?? null, error: r.error };
        },
        then: (ok, ko) => Promise.resolve(executar()).then(ok, ko),
      };
      return q;
    },
  };
}

let app;
beforeEach(() => {
  reiniciar();
  app = criarApp({ supabase: simulado(), enviarEmail, urlCliente: 'https://app.exemplo.pt/' });
});

const com = (r, quem, assoc) => {
  if (quem) r = r.set('Authorization', `Bearer ${tk(quem)}`);
  if (assoc) r = r.set('X-Associacao-Id', assoc);
  return r;
};
const convidar = (quem, corpo, assoc) => com(request(app).post('/api/convites'), quem, assoc).send(corpo);
const tokenDoEmail = () => /\/convite\/([A-Za-z0-9_-]+)/.exec(enviados.at(-1).texto)[1];
const pendente = (assoc, email, extra = {}) => {
  const c = {
    id: crypto.randomUUID(),
    associacao_id: assoc,
    email,
    perfis: ['direcao'],
    estado: 'pendente',
    expira_em: new Date(Date.now() + 86400000).toISOString(),
    criado_em: new Date().toISOString(),
    convidado_por: U.ines.id,
    token_hash: hashToken(`t-${email}`.padEnd(40, 'x')),
    ...extra,
  };
  tabelas.convite.push(c);
  return c;
};

describe('POST /api/convites: permissões e validação', () => {
  it('sem sessão dá 401', async () => {
    expect((await request(app).post('/api/convites').send({})).status).toBe(401);
  });
  it('Colaborador recebe 403', async () => {
    const r = await convidar('marta', { email: 'a@exemplo.pt', perfis: ['direcao'] });
    expect(r.status).toBe(403);
    expect(r.body.mensagem).toBe('Não tem permissão para esta ação.');
    expect(enviados).toHaveLength(0);
  });
  it('Direção que não é administradora recebe 403', async () => {
    const r = await convidar('dir', { email: 'a@exemplo.pt', perfis: ['direcao'] });
    expect(r.status).toBe(403);
    expect(tabelas.convite).toHaveLength(0);
  });
  it('valida email e perfis', async () => {
    for (const corpo of [
      { email: 'x', perfis: ['direcao'] },
      { email: 'a@exemplo.pt', perfis: [] },
      { email: 'a@exemplo.pt' },
      { email: 'a@exemplo.pt', perfis: ['admin'] },
      { email: 'a@exemplo.pt', perfis: ['direcao', 'direcao'] },
    ]) {
      const r = await convidar('ines', corpo);
      expect(r.status).toBe(400);
      expect(r.body.campos).toBeTruthy();
    }
  });
});

describe('POST /api/convites: criar', () => {
  it('admin convida, grava só o hash e envia email com o link', async () => {
    tabelas.membro = tabelas.membro.filter((m) => m.utilizador_id !== U.marta.id); // abre vaga em A
    const r = await convidar('ines', { email: '  Novo@Exemplo.PT ', perfis: ['direcao'] });
    expect(r.status).toBe(201);
    expect(r.body.convite).toMatchObject({ email: 'novo@exemplo.pt', perfis: ['direcao'], estado: 'pendente' });
    expect(JSON.stringify(r.body)).not.toMatch(/token/);
    expect(enviados).toHaveLength(1);
    const msg = enviados[0];
    expect(msg.para).toBe('novo@exemplo.pt');
    const token = tokenDoEmail();
    expect(token.length).toBeGreaterThanOrEqual(43);
    expect(msg.texto).toContain(`https://app.exemplo.pt/convite/${token}`);
    expect(msg.assunto).toContain('Associação A');
    expect(msg.texto).toContain('Inês Martins');
    expect(msg.texto).toContain('Direção');
    const guardado = tabelas.convite[0];
    expect(guardado.token_hash).toBe(hashToken(token));
    expect(JSON.stringify(guardado)).not.toContain(token);
    const dias = (new Date(guardado.expira_em) - Date.now()) / 86400000;
    expect(dias).toBeGreaterThan(6.9);
    expect(dias).toBeLessThanOrEqual(7);
  });
  it('plano Normal bloqueia mesa_ag e colaborador', async () => {
    for (const p of ['mesa_ag', 'colaborador']) {
      const r = await convidar('ines', { email: 'a@exemplo.pt', perfis: [p] });
      expect(r.status).toBe(403);
      expect(r.body.codigo).toBe('perfil_fora_do_plano');
      expect(r.body.mensagem).toMatch(/plano/);
    }
    expect(enviados).toHaveLength(0);
  });
  it('plano Normal bloqueia a 4.ª conta (membros + pendentes)', async () => {
    // A tem 3 membros: já está no limite
    let r = await convidar('ines', { email: 'a@exemplo.pt', perfis: ['direcao'] });
    expect(r.status).toBe(403);
    expect(r.body.codigo).toBe('limite_de_contas');
    // Rita (C) tem 1 membro: 2 convites cabem, o 3.º não
    expect((await convidar('rita', { email: 'a@exemplo.pt', perfis: ['direcao'] })).status).toBe(201);
    expect((await convidar('rita', { email: 'b@exemplo.pt', perfis: ['direcao'] })).status).toBe(201);
    r = await convidar('rita', { email: 'c@exemplo.pt', perfis: ['direcao'] });
    expect(r.status).toBe(403);
    expect(r.body.codigo).toBe('limite_de_contas');
  });
  it('convite expirado deixa de ocupar vaga', async () => {
    tabelas.membro = tabelas.membro.filter((m) => m.utilizador_id !== U.marta.id); // A com 2 membros
    pendente(A, 'velho@exemplo.pt', { expira_em: new Date(Date.now() - 1000).toISOString() });
    expect((await convidar('ines', { email: 'velho@exemplo.pt', perfis: ['direcao'] })).status).toBe(201);
  });
  it('plano Premium aceita todos os perfis e contas ilimitadas', async () => {
    const r = await convidar('carla', { email: 'a@exemplo.pt', perfis: ['mesa_ag', 'colaborador'] });
    expect(r.status).toBe(201);
    for (let i = 0; i < 5; i++) {
      expect((await convidar('carla', { email: `p${i}@exemplo.pt`, perfis: ['colaborador'] })).status).toBe(201);
    }
  });
  it('bloqueia quem já é membro (qualquer capitalização)', async () => {
    const r = await convidar('carla', { email: 'CARLA.ribeiro@exemplo.pt', perfis: ['direcao'] });
    expect(r.status).toBe(409);
    expect(r.body.mensagem).toBe('Esta pessoa já faz parte da associação.');
  });
  it('bloqueia convite pendente duplicado', async () => {
    expect((await convidar('carla', { email: 'a@exemplo.pt', perfis: ['direcao'] })).status).toBe(201);
    const r = await convidar('carla', { email: 'A@exemplo.pt', perfis: ['colaborador'] });
    expect(r.status).toBe(409);
    expect(r.body.codigo).toBe('convite_pendente');
    expect(tabelas.convite).toHaveLength(1);
  });
  it('falha do email: cancela o convite e dá 502', async () => {
    falhaEmail = true;
    const r = await convidar('carla', { email: 'a@exemplo.pt', perfis: ['direcao'] });
    expect(r.status).toBe(502);
    expect(r.body.mensagem).toMatch(/email/);
    expect(JSON.stringify(r.body)).not.toMatch(/rede/);
    expect(tabelas.convite[0].estado).toBe('cancelado');
    falhaEmail = false;
    expect((await convidar('carla', { email: 'a@exemplo.pt', perfis: ['direcao'] })).status).toBe(201);
  });
  it('sem URL_CLIENTE configurado dá 502 e não cria convite', async () => {
    const a = criarApp({ supabase: simulado(), enviarEmail, urlCliente: () => undefined });
    const r = await com(request(a).post('/api/convites'), 'carla').send({ email: 'a@exemplo.pt', perfis: ['direcao'] });
    expect(r.status).toBe(502);
    expect(tabelas.convite).toHaveLength(0);
  });
});

describe('GET /api/convites e DELETE', () => {
  it('lista só os convites da própria associação, sem token_hash, com vagas', async () => {
    pendente(C, 'outra@exemplo.pt');
    pendente(A, 'x@exemplo.pt');
    const r = await com(request(app).get('/api/convites'), 'rita');
    expect(r.status).toBe(200);
    expect(r.body.convites.map((c) => c.email)).toEqual(['outra@exemplo.pt']);
    expect(JSON.stringify(r.body)).not.toMatch(/token_hash|hash/);
    expect(r.body.plano).toMatchObject({
      nome: 'Normal', max_contas: 3, contas_membros: 1, convites_pendentes: 1, vagas_disponiveis: 1,
    });
    const p = await com(request(app).get('/api/convites'), 'carla');
    expect(p.body.plano.vagas_disponiveis).toBeNull();
  });
  it('não-administrador recebe 403 na listagem e no cancelamento', async () => {
    const c = pendente(A, 'x@exemplo.pt');
    expect((await com(request(app).get('/api/convites'), 'dir')).status).toBe(403);
    expect((await com(request(app).delete(`/api/convites/${c.id}`), 'marta')).status).toBe(403);
    expect(c.estado).toBe('pendente');
  });
  it('cancela convite pendente', async () => {
    const c = pendente(A, 'x@exemplo.pt');
    const r = await com(request(app).delete(`/api/convites/${c.id}`), 'ines');
    expect(r.status).toBe(200);
    expect(c.estado).toBe('cancelado');
    const outra = await com(request(app).delete(`/api/convites/${c.id}`), 'ines');
    expect(outra.status).toBe(409);
  });
  it('isolamento: não cancela convite de outra associação', async () => {
    const c = pendente(C, 'x@exemplo.pt');
    const r = await com(request(app).delete(`/api/convites/${c.id}`), 'ines');
    expect(r.status).toBe(404);
    expect(c.estado).toBe('pendente');
    expect((await com(request(app).delete('/api/convites/nao-uuid'), 'ines')).status).toBe(404);
  });
  it('não se convida para outra associação através do cabeçalho', async () => {
    const r = await convidar('ines', { email: 'a@exemplo.pt', perfis: ['direcao'] }, B);
    expect(r.status).toBe(403);
  });
});

describe('GET /api/convites/:token (público)', () => {
  it('devolve dados mínimos sem sessão', async () => {
    const t = 'b'.repeat(43);
    pendente(A, 'pedro.nunes@exemplo.pt', { token_hash: hashToken(t), perfis: ['direcao'] });
    const r = await request(app).get(`/api/convites/${t}`);
    expect(r.status).toBe(200);
    expect(r.body.convite).toEqual({
      associacao_nome: 'Associação A',
      convidado_por_nome: 'Inês Martins',
      email: 'pedro.nunes@exemplo.pt',
      perfis: ['direcao'],
      estado: 'pendente',
      expira_em: expect.any(String),
    });
  });
  it('mostra expirado, aceite e cancelado; 404 se não existir ou formato inválido', async () => {
    const t = 'c'.repeat(43);
    pendente(A, 'x@exemplo.pt', { token_hash: hashToken(t), expira_em: new Date(Date.now() - 5).toISOString() });
    expect((await request(app).get(`/api/convites/${t}`)).body.convite.estado).toBe('expirado');
    expect((await request(app).get(`/api/convites/${LIVRE}`)).status).toBe(404);
    expect((await request(app).get('/api/convites/curto')).status).toBe(404);
  });
});

describe('POST /api/convites/:token/aceitar', () => {
  const comConvite = (extra = {}, email = 'pedro.nunes@exemplo.pt', assoc = B) => {
    const t = randomToken();
    pendente(assoc, email, { token_hash: hashToken(t), perfis: ['mesa_ag', 'colaborador'], ...extra });
    return t;
  };
  const randomToken = () => Buffer.from(crypto.randomUUID() + crypto.randomUUID()).toString('base64url').slice(0, 43);
  const aceitar = (t, quem = 'pedro') => com(request(app).post(`/api/convites/${t}/aceitar`), quem);

  it('exige sessão', async () => {
    expect((await request(app).post(`/api/convites/${LIVRE}/aceitar`)).status).toBe(401);
  });
  it('aceite feliz dá os perfis atribuídos', async () => {
    const t = comConvite();
    const r = await aceitar(t);
    expect(r.status).toBe(200);
    expect(r.body.associacao).toMatchObject({ id: B, nome: 'Associação B' });
    expect(r.body.perfis).toEqual(['mesa_ag', 'colaborador']);
    const m = tabelas.membro.find((x) => x.utilizador_id === U.pedro.id);
    expect(m).toMatchObject({ associacao_id: B, perfis: ['mesa_ag', 'colaborador'], admin_conta: false });
    expect((await aceitar(t)).status).toBe(410); // já usado
  });
  it('token inexistente dá 404', async () => {
    const r = await aceitar(LIVRE);
    expect(r.status).toBe(404);
    expect(r.body.mensagem).toBe('Este convite não existe.');
  });
  it('token expirado dá 410', async () => {
    const t = comConvite({ expira_em: new Date(Date.now() - 1000).toISOString() });
    const r = await aceitar(t);
    expect(r.status).toBe(410);
    expect(r.body.codigo).toBe('convite_expirado');
  });
  it('cancelado dá 410', async () => {
    const r = await aceitar(comConvite({ estado: 'cancelado' }));
    expect(r.status).toBe(410);
    expect(r.body.codigo).toBe('convite_nao_pendente');
  });
  it('email diferente dá 403 e não cria membro', async () => {
    const t = comConvite();
    const r = await aceitar(t, 'marta');
    expect(r.status).toBe(403);
    expect(r.body.codigo).toBe('email_diferente');
    expect(tabelas.membro.some((x) => x.utilizador_id === U.pedro.id)).toBe(false);
  });
  it('já membro dá 409', async () => {
    const t = comConvite({}, U.carla.email);
    const r = await aceitar(t, 'carla');
    expect(r.status).toBe(409);
    expect(r.body.codigo).toBe('ja_e_membro');
  });
  it('revalida o plano ao aceitar: perfis fora do plano', async () => {
    const t = comConvite({ perfis: ['colaborador'] }, 'pedro.nunes@exemplo.pt', A);
    tabelas.membro = tabelas.membro.filter((m) => m.utilizador_id !== U.marta.id);
    const r = await aceitar(t);
    expect(r.status).toBe(403);
    expect(r.body.codigo).toBe('perfil_fora_do_plano');
    expect(tabelas.membro.some((x) => x.utilizador_id === U.pedro.id)).toBe(false);
  });
  it('revalida o plano ao aceitar: limite de contas', async () => {
    const t = comConvite({ perfis: ['direcao'] }, 'pedro.nunes@exemplo.pt', A); // A já tem 3 membros
    const r = await aceitar(t);
    expect(r.status).toBe(403);
    expect(r.body.codigo).toBe('limite_de_contas');
  });
  it('aceita no plano Normal quando há vaga reservada pelo próprio convite', async () => {
    tabelas.membro = tabelas.membro.filter((m) => m.utilizador_id !== U.marta.id);
    const t = comConvite({ perfis: ['direcao'] }, 'pedro.nunes@exemplo.pt', A);
    expect((await aceitar(t)).status).toBe(200);
  });
});

describe('email', () => {
  it('formatarData usa o formato "31 dez 2026"', () => {
    expect(formatarData('2026-12-31T12:00:00Z')).toBe('31 dez 2026');
    expect(formatarData('2026-10-09T12:00:00Z')).toBe('9 out 2026');
  });
  it('enviador Resend chama a API com chave do ambiente e falha sem configuração', async () => {
    const fetchFn = vi.fn(async () => ({ ok: true }));
    const enviar = criarEnviadorResend({ fetchFn });
    const antes = { k: process.env.RESEND_API_KEY, r: process.env.EMAIL_REMETENTE };
    try {
      delete process.env.RESEND_API_KEY;
      await expect(enviar({ para: 'a@exemplo.pt', assunto: 's', texto: 't', html: 'h' })).rejects.toThrow();
      process.env.RESEND_API_KEY = 're_teste';
      process.env.EMAIL_REMETENTE = 'AssocIA <x@exemplo.pt>';
      await enviar({ para: 'a@exemplo.pt', assunto: 's', texto: 't', html: 'h' });
      const [url, opc] = fetchFn.mock.calls[0];
      expect(url).toBe('https://api.resend.com/emails');
      expect(opc.headers.Authorization).toBe('Bearer re_teste');
      expect(JSON.parse(opc.body)).toMatchObject({ to: ['a@exemplo.pt'], subject: 's' });
      fetchFn.mockResolvedValueOnce({ ok: false, status: 422 });
      await expect(enviar({ para: 'a@exemplo.pt', assunto: 's', texto: 't', html: 'h' })).rejects.toThrow();
    } finally {
      if (antes.k === undefined) delete process.env.RESEND_API_KEY;
      else process.env.RESEND_API_KEY = antes.k;
      if (antes.r === undefined) delete process.env.EMAIL_REMETENTE;
      else process.env.EMAIL_REMETENTE = antes.r;
    }
  });
});
