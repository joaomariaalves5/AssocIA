import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { enderecoPermitido, montarEmailLembreteQuota } from '../src/email.js';

const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const A = uuid(1001);
const B = uuid(1002);
const U = {
  tesoureira: { id: uuid(11), email: 'tesoureira@exemplo.pt' }, // Direção A com finanças
  presidente: { id: uuid(12), email: 'presidente@exemplo.pt' }, // Direção A sem finanças
  mesa: { id: uuid(13), email: 'mesa@exemplo.pt' },
  marta: { id: uuid(14), email: 'marta@exemplo.pt' },
};
const tk = (k) => `token-${k}`;
const INICIO = '2025-03-15';
const FIM = '2027-03-15';

const ANA = uuid(5001); // paga
const BRUNO = uuid(5002); // ativo, em atraso, com email
const CARLOS = uuid(5003); // inativo
const DIOGO = uuid(5004); // ativo, em atraso, sem email
const DE_B = uuid(5005);

let tabelas;
let enviarEmail;
const s = (id, assoc, numero, nome, email, estado = 'ativo') => ({
  id, associacao_id: assoc, numero, nome, email, telemovel: null,
  data_entrada: '2020-05-01', estado, criado_em: 'x', atualizado_em: 'x',
});
const m = (u, assoc, perfis, financas) => ({
  utilizador_id: U[u].id, associacao_id: assoc, perfis, admin_conta: false, acesso_financas: financas,
});

function reiniciar() {
  tabelas = {
    associacao: [
      { id: A, nome: 'Associação Fictícia <A>', inicio_mandato: INICIO, fim_mandato: FIM, valor_quota: 10 },
      { id: B, nome: 'Outra', inicio_mandato: INICIO, fim_mandato: FIM, valor_quota: 10 },
    ],
    membro: [
      m('tesoureira', A, ['direcao'], true),
      m('presidente', A, ['direcao'], false),
      m('mesa', A, ['mesa_ag'], false),
      m('marta', A, ['colaborador'], false),
    ],
    socio: [
      s(ANA, A, 1, 'Ana Conceição', 'ana@ficticio.pt'),
      s(BRUNO, A, 2, 'Bruno Alves', 'bruno@ficticio.pt'),
      s(CARLOS, A, 3, 'Carlos Sá', 'carlos@ficticio.pt', 'inativo'),
      s(DIOGO, A, 4, 'Diogo Reis', null),
      s(DE_B, B, 1, 'Sócio de B', 'b@ficticio.pt'),
    ],
    pagamento_quota: [
      { associacao_id: A, socio_id: ANA, inicio_mandato: INICIO, valor: 10, data_pagamento: '2025-04-10' },
    ],
    lembrete_quota: [],
  };
}

function simulado() {
  const porToken = Object.fromEntries(Object.keys(U).map((k) => [tk(k), U[k]]));
  return {
    auth: {
      getUser: async (t) =>
        porToken[t]
          ? { data: { user: { id: porToken[t].id, email: porToken[t].email, user_metadata: {} } }, error: null }
          : { data: { user: null }, error: { status: 401, message: 'invalid JWT' } },
    },
    from: (tabela) => {
      const filtros = [];
      let novo = null;
      const executar = () => {
        if (novo) {
          const linha = { id: crypto.randomUUID(), ...novo };
          tabelas[tabela].push(linha);
          return { data: [linha], error: null };
        }
        const linhas = tabelas[tabela].filter((l) => filtros.every((f) => f(l)));
        return { data: linhas.map((l) => ({ ...l })), error: null };
      };
      const q = {
        select: () => q,
        insert: (v) => ((novo = v), q),
        eq: (c, v) => (filtros.push((l) => l[c] === v), q),
        maybeSingle: async () => {
          const x = executar();
          return { data: x.data[0] ?? null, error: x.error };
        },
        single: async () => {
          const x = executar();
          return { data: x.data[0] ?? null, error: x.error };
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
  enviarEmail = vi.fn(async () => {});
  app = criarApp({ supabase: simulado(), enviarEmail, hoje: () => '2026-11-20' });
});

const com = (req, quem) => (quem ? req.set('Authorization', `Bearer ${tk(quem)}`) : req);
const lembrar = (quem, corpo) => com(request(app).post('/api/quotas/lembretes'), quem).send(corpo);
const ler = (quem) => com(request(app).get('/api/quotas'), quem);

describe('permissões', () => {
  it('sem sessão dá 401', async () => {
    expect((await lembrar(null, { socio_id: BRUNO })).status).toBe(401);
  });

  for (const quem of ['presidente', 'mesa', 'marta']) {
    it(`${quem}: 403, nada enviado nem gravado`, async () => {
      const res = await lembrar(quem, { socio_id: BRUNO });
      expect(res.status).toBe(403);
      expect(res.body.codigo).toBe('sem_permissao');
      expect(enviarEmail).not.toHaveBeenCalled();
      expect(tabelas.lembrete_quota).toHaveLength(0);
    });
  }
});

describe('POST /api/quotas/lembretes', () => {
  it('envia 1 email com o conteúdo certo e grava quem enviou e quando', async () => {
    const res = await lembrar('tesoureira', { socio_id: BRUNO });
    expect(res.status).toBe(201);
    expect(res.body.lembrete.socio_id).toBe(BRUNO);
    expect(res.body.lembrete.enviado_em).toBeTruthy();
    expect(enviarEmail).toHaveBeenCalledTimes(1);
    const msg = enviarEmail.mock.calls[0][0];
    expect(msg.para).toBe('bruno@ficticio.pt');
    expect(msg.assunto).toContain('Quota de sócio em atraso');
    expect(msg.texto).toContain('Bruno');
    expect(msg.texto).toContain('10,00 €');
    expect(msg.texto).toContain('15 mar 2025 a 15 mar 2027');
    expect(msg.texto).toContain('Associação Fictícia <A>');
    expect(msg.html).toContain('Associação Fictícia &lt;A&gt;');
    expect(msg.texto).not.toMatch(/https?:\/\//);
    expect(msg.texto).not.toContain('Ana');
    expect(tabelas.lembrete_quota).toHaveLength(1);
    expect(tabelas.lembrete_quota[0]).toMatchObject({
      associacao_id: A, socio_id: BRUNO, inicio_mandato: INICIO, enviado_por: U.tesoureira.id,
    });
    expect(tabelas.lembrete_quota[0].enviado_em).toBeTruthy();
  });

  it('sócio em dia dá 409 quota_em_dia, sem envio', async () => {
    const res = await lembrar('tesoureira', { socio_id: ANA });
    expect(res.status).toBe(409);
    expect(res.body.codigo).toBe('quota_em_dia');
    expect(enviarEmail).not.toHaveBeenCalled();
  });

  it('sócio sem email dá 409 socio_sem_email, sem envio', async () => {
    const res = await lembrar('tesoureira', { socio_id: DIOGO });
    expect(res.status).toBe(409);
    expect(res.body.codigo).toBe('socio_sem_email');
    expect(enviarEmail).not.toHaveBeenCalled();
  });

  it('sócio inativo dá 409, sem envio', async () => {
    const res = await lembrar('tesoureira', { socio_id: CARLOS });
    expect(res.status).toBe(409);
    expect(res.body.codigo).toBe('socio_inativo');
    expect(enviarEmail).not.toHaveBeenCalled();
  });

  it('sócio de outra associação, inexistente ou id inválido dá 404, sem envio', async () => {
    for (const id of [DE_B, uuid(9999), 'nao-e-uuid', undefined]) {
      expect((await lembrar('tesoureira', { socio_id: id })).status).toBe(404);
    }
    expect(enviarEmail).not.toHaveBeenCalled();
    expect(tabelas.lembrete_quota).toHaveLength(0);
  });

  it('sem mandato ou sem valor dá 409', async () => {
    tabelas.associacao[0].inicio_mandato = null;
    tabelas.associacao[0].fim_mandato = null;
    expect((await lembrar('tesoureira', { socio_id: BRUNO })).body.codigo).toBe('mandato_nao_definido');
    tabelas.associacao[0].inicio_mandato = INICIO;
    tabelas.associacao[0].fim_mandato = FIM;
    tabelas.associacao[0].valor_quota = null;
    expect((await lembrar('tesoureira', { socio_id: BRUNO })).body.codigo).toBe('valor_quota_nao_definido');
    expect(enviarEmail).not.toHaveBeenCalled();
  });

  it('se o envio falhar devolve erro e não grava nada', async () => {
    enviarEmail.mockRejectedValueOnce(new Error('segredo interno'));
    const res = await lembrar('tesoureira', { socio_id: BRUNO });
    expect(res.status).toBe(502);
    expect(res.body.codigo).toBe('envio_falhou');
    expect(JSON.stringify(res.body)).not.toContain('segredo');
    expect(tabelas.lembrete_quota).toHaveLength(0);
  });

  it('permite reenviar', async () => {
    expect((await lembrar('tesoureira', { socio_id: BRUNO })).status).toBe(201);
    expect((await lembrar('tesoureira', { socio_id: BRUNO })).status).toBe(201);
    expect(enviarEmail).toHaveBeenCalledTimes(2);
    expect(tabelas.lembrete_quota).toHaveLength(2);
  });
});

describe('GET /api/quotas com lembretes', () => {
  it('devolve ultimo_lembrete só do mandato atual e tem_email, sem o email', async () => {
    tabelas.lembrete_quota.push(
      { associacao_id: A, socio_id: BRUNO, inicio_mandato: '2023-03-15', enviado_por: U.tesoureira.id, enviado_em: '2024-01-01T10:00:00.000Z' },
      { associacao_id: A, socio_id: BRUNO, inicio_mandato: INICIO, enviado_por: U.tesoureira.id, enviado_em: '2026-05-01T10:00:00.000Z' },
      { associacao_id: A, socio_id: BRUNO, inicio_mandato: INICIO, enviado_por: U.tesoureira.id, enviado_em: '2026-06-01T10:00:00.000Z' },
      { associacao_id: A, socio_id: DIOGO, inicio_mandato: '2023-03-15', enviado_por: U.tesoureira.id, enviado_em: '2024-01-01T10:00:00.000Z' },
    );
    const res = await ler('tesoureira');
    expect(res.status).toBe(200);
    const [bruno, diogo] = res.body.socios_em_atraso;
    expect(bruno).toMatchObject({ id: BRUNO, ultimo_lembrete: '2026-06-01T10:00:00.000Z', tem_email: true });
    expect(diogo).toMatchObject({ id: DIOGO, ultimo_lembrete: null, tem_email: false });
    expect(JSON.stringify(res.body)).not.toContain('@ficticio.pt');
  });

  it('GET não envia nada', async () => {
    await ler('tesoureira');
    await ler('presidente');
    expect(enviarEmail).not.toHaveBeenCalled();
  });

  it('outras rotas de quotas não enviam nada', async () => {
    await com(request(app).post('/api/quotas/pagamentos'), 'tesoureira').send({ socio_id: BRUNO });
    await com(request(app).put('/api/quotas/mandato'), 'tesoureira').send({ inicio_mandato: INICIO, fim_mandato: '2028-01-01', valor_quota: 12 });
    expect(enviarEmail).not.toHaveBeenCalled();
  });
});

describe('guarda de domínios reservados', () => {
  it('recusa domínios reservados, em qualquer ambiente', () => {
    for (const e of ['a@example.org', 'a@example.com', 'a@EXAMPLE.net', 'a@exemplo.pt', 'a@sub.exemplo.pt', 'a@x.test', 'a@x.invalid', 'a@localhost', 'a@sub.example.com']) {
      expect(enderecoPermitido(e)).toBe(false);
    }
    expect(enderecoPermitido('a@ficticio.pt')).toBe(true);
  });

  for (const dominio of ['example.org', 'exemplo.pt']) {
    it(`a rota devolve 409 para @${dominio} fora de produção, sem enviar nem gravar`, async () => {
      vi.stubEnv('NODE_ENV', 'test');
      tabelas.socio.find((x) => x.id === BRUNO).email = `bruno@${dominio}`;
      const res = await lembrar('tesoureira', { socio_id: BRUNO });
      expect(res.status).toBe(409);
      expect(res.body.codigo).toBe('email_nao_permitido');
      expect(enviarEmail).not.toHaveBeenCalled();
      expect(tabelas.lembrete_quota).toHaveLength(0);
      vi.unstubAllEnvs();
    });
  }
});

describe('falha a gravar depois de enviar', () => {
  it('regista log próprio sem dados pessoais e devolve erro genérico', async () => {
    const base = simulado();
    const falhaInsert = {
      ...base,
      from: (t) => {
        const q = base.from(t);
        if (t !== 'lembrete_quota') return q;
        return { ...q, insert: () => ({ select: () => ({ single: async () => ({ data: null, error: new Error('detalhe interno') }) }) }) };
      },
    };
    const app2 = criarApp({ supabase: falhaInsert, enviarEmail, hoje: () => '2026-11-20' });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await com(request(app2).post('/api/quotas/lembretes'), 'tesoureira').send({ socio_id: BRUNO });
    expect(res.status).toBeGreaterThanOrEqual(500);
    expect(enviarEmail).toHaveBeenCalledTimes(1);
    const textoLog = log.mock.calls.map((c) => c.join(' ')).join(' | ');
    expect(textoLog).toContain('email já saiu');
    expect(textoLog).not.toContain('bruno@');
    expect(textoLog).not.toContain('Bruno');
    expect(JSON.stringify(res.body)).not.toContain('detalhe interno');
    log.mockRestore();
  });
});

describe('montarEmailLembreteQuota', () => {
  it('escapa HTML no nome do sócio', () => {
    const r = montarEmailLembreteQuota({
      nomeSocio: '<b>X</b>', associacao: 'A', valor: 10, inicioMandato: INICIO, fimMandato: FIM,
    });
    expect(r.html).not.toContain('<b>X');
  });
});
