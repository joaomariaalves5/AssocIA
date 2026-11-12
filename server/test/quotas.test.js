import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { criarApp } from '../src/app.js';

const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const A = uuid(1001);
const B = uuid(1002);
const C = uuid(1003); // sem mandato definido
const D = uuid(1004); // mandato definido, sem valor de quota

const U = {
  tesoureira: { id: uuid(11), email: 'tesoureira@exemplo.pt' }, // Direção A com finanças
  presidente: { id: uuid(12), email: 'presidente@exemplo.pt' }, // Direção A sem finanças
  mesa: { id: uuid(13), email: 'mesa@exemplo.pt' }, // Mesa da AG A
  marta: { id: uuid(14), email: 'marta@exemplo.pt' }, // Colaborador A
  carla: { id: uuid(15), email: 'carla@exemplo.pt' }, // Direção B com finanças
  rui: { id: uuid(16), email: 'rui@exemplo.pt' }, // Direção C com finanças
  duarte: { id: uuid(17), email: 'duarte@exemplo.pt' }, // Direção D com finanças
};
const tk = (k) => `token-${k}`;
const INICIO = '2026-01-01';
const FIM = '2027-12-31';
const HOJE = '2026-11-20';

const ANA = uuid(5001); // paga
const BRUNO = uuid(5002); // ativo, em atraso
const CARLOS = uuid(5003); // inativo, em atraso
const DE_B = uuid(5004);
const DE_C = uuid(5005);
const DE_D = uuid(5006);

let tabelas;
const s = (id, assoc, numero, nome, estado = 'ativo') => ({
  id, associacao_id: assoc, numero, nome, email: null, telemovel: null,
  data_entrada: '2020-05-01', estado, criado_em: 'x', atualizado_em: 'x',
});
const m = (u, assoc, perfis, financas) => ({
  utilizador_id: U[u].id, associacao_id: assoc, perfis, admin_conta: false, acesso_financas: financas,
});

function reiniciar() {
  tabelas = {
    associacao: [
      { id: A, inicio_mandato: INICIO, fim_mandato: FIM, valor_quota: 10 },
      { id: B, inicio_mandato: INICIO, fim_mandato: FIM, valor_quota: 10 },
      { id: C, inicio_mandato: null, fim_mandato: null, valor_quota: 10 },
      { id: D, inicio_mandato: INICIO, fim_mandato: FIM, valor_quota: null },
    ],
    membro: [
      m('tesoureira', A, ['direcao'], true),
      m('presidente', A, ['direcao'], false),
      m('mesa', A, ['mesa_ag'], false),
      m('marta', A, ['colaborador'], false),
      m('carla', B, ['direcao'], true),
      m('rui', C, ['direcao'], true),
      m('duarte', D, ['direcao'], true),
    ],
    socio: [
      s(ANA, A, 1, 'Ana Conceição'),
      s(BRUNO, A, 2, 'Bruno Alves'),
      s(CARLOS, A, 3, 'Carlos Sá', 'inativo'),
      s(DE_B, B, 1, 'Sócio de B'),
      s(DE_C, C, 1, 'Sócio de C'),
      s(DE_D, D, 1, 'Sócio de D'),
    ],
    pagamento_quota: [
      { associacao_id: A, socio_id: ANA, inicio_mandato: INICIO, valor: 10, data_pagamento: '2026-02-10' },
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
      let alteracao = null;
      let novo = null;
      const executar = () => {
        if (novo) {
          if (
            tabela === 'pagamento_quota' &&
            tabelas[tabela].some((l) => l.socio_id === novo.socio_id && l.inicio_mandato === novo.inicio_mandato)
          ) {
            return { data: [], error: { code: '23505' } };
          }
          const linha = { id: crypto.randomUUID(), ...novo };
          tabelas[tabela].push(linha);
          return { data: [linha], error: null };
        }
        const linhas = tabelas[tabela].filter((l) => filtros.every((f) => f(l)));
        if (alteracao) linhas.forEach((l) => Object.assign(l, alteracao));
        return { data: linhas.map((l) => ({ ...l })), error: null };
      };
      const q = {
        select: () => q,
        insert: (v) => ((novo = v), q),
        update: (v) => ((alteracao = v), q),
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
  app = criarApp({ supabase: simulado(), hoje: () => HOJE });
});

const com = (req, quem) => (quem ? req.set('Authorization', `Bearer ${tk(quem)}`) : req);
const ler = (quem) => com(request(app).get('/api/quotas'), quem);
const pagar = (quem, corpo) => com(request(app).post('/api/quotas/pagamentos'), quem).send(corpo);
const mandato = (quem, corpo) => com(request(app).put('/api/quotas/mandato'), quem).send(corpo);
const socios = (quem, qs = '') => com(request(app).get(`/api/socios${qs}`), quem);

const MANDATO = { inicio_mandato: INICIO, fim_mandato: '2028-06-30', valor_quota: 12.5 };

describe('permissões', () => {
  it('sem sessão dá 401 em todas as rotas', async () => {
    expect((await ler(null)).status).toBe(401);
    expect((await pagar(null, { socio_id: BRUNO })).status).toBe(401);
    expect((await mandato(null, MANDATO)).status).toBe(401);
  });

  for (const quem of ['presidente', 'mesa', 'marta']) {
    it(`${quem}: 403 a registar pagamento e a editar mandato, sem gravar nada`, async () => {
      const antes = JSON.stringify(tabelas);
      for (const res of [await pagar(quem, { socio_id: BRUNO }), await mandato(quem, MANDATO)]) {
        expect(res.status).toBe(403);
        expect(res.body.codigo).toBe('sem_permissao');
      }
      expect(JSON.stringify(tabelas)).toBe(antes);
    });
  }

  for (const quem of ['mesa', 'marta']) {
    it(`${quem}: 403 a ler as quotas`, async () => {
      expect((await ler(quem)).status).toBe(403);
    });
  }

  it('Direção sem finanças pode ler, com pode_editar falso', async () => {
    const res = await ler('presidente');
    expect(res.status).toBe(200);
    expect(res.body.pode_editar).toBe(false);
  });
});

describe('GET /api/quotas', () => {
  it('devolve mandato, valor e só os sócios ativos em atraso', async () => {
    const res = await ler('tesoureira');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      mandato: { inicio: INICIO, fim: FIM },
      mandato_definido: true,
      valor_quota: 10,
      pode_editar: true,
      total_em_atraso: 1,
    });
    expect(res.body.socios_em_atraso).toEqual([
      { id: BRUNO, numero: 2, nome: 'Bruno Alves', ultimo_lembrete: null, tem_email: false },
    ]);
  });

  it('sem datas de mandato: mandato_definido falso e lista vazia', async () => {
    const res = await ler('rui');
    expect(res.body).toMatchObject({ mandato_definido: false, socios_em_atraso: [], total_em_atraso: 0 });
  });
});

describe('POST /api/quotas/pagamentos', () => {
  it('regista com o valor da quota, quem registou e a data de hoje por omissão', async () => {
    const res = await pagar('tesoureira', { socio_id: BRUNO });
    expect(res.status).toBe(201);
    expect(res.body.pagamento).toMatchObject({ socio_id: BRUNO, inicio_mandato: INICIO, valor: 10, data_pagamento: HOJE });
    const p = tabelas.pagamento_quota.find((x) => x.socio_id === BRUNO);
    expect(p).toMatchObject({ associacao_id: A, registado_por: U.tesoureira.id, inicio_mandato: INICIO, valor: 10 });
    expect(p.registado_em).toBeTruthy();
  });

  it('ignora o valor enviado pelo cliente', async () => {
    const res = await pagar('tesoureira', { socio_id: BRUNO, valor: 0.01, registado_por: U.marta.id, inicio_mandato: '2000-01-01' });
    expect(res.status).toBe(201);
    const p = tabelas.pagamento_quota.find((x) => x.socio_id === BRUNO);
    expect(p).toMatchObject({ valor: 10, registado_por: U.tesoureira.id, inicio_mandato: INICIO });
  });

  it('aceita data passada e recusa data futura ou inválida', async () => {
    expect((await pagar('tesoureira', { socio_id: BRUNO, data_pagamento: '2026-03-05' })).status).toBe(201);
    const futura = await pagar('tesoureira', { socio_id: CARLOS, data_pagamento: '2026-11-21' });
    expect(futura.status).toBe(400);
    expect(futura.body.campos.data_pagamento).toMatch(/futuro/);
    expect((await pagar('tesoureira', { socio_id: CARLOS, data_pagamento: '2026-02-30' })).status).toBe(400);
    expect(tabelas.pagamento_quota).toHaveLength(2);
  });

  it('segundo pagamento no mesmo mandato dá 409', async () => {
    expect((await pagar('tesoureira', { socio_id: BRUNO })).status).toBe(201);
    const res = await pagar('tesoureira', { socio_id: BRUNO });
    expect(res.status).toBe(409);
    expect(res.body.codigo).toBe('pagamento_duplicado');
    expect((await pagar('tesoureira', { socio_id: ANA })).status).toBe(409);
    expect(tabelas.pagamento_quota.filter((p) => p.socio_id === BRUNO)).toHaveLength(1);
  });

  it('sócio de outra associação ou inexistente dá 404', async () => {
    for (const id of [DE_B, uuid(9999), 'nao-e-uuid', undefined]) {
      const res = await pagar('tesoureira', { socio_id: id });
      expect(res.status).toBe(404);
    }
    expect(tabelas.pagamento_quota).toHaveLength(1);
  });

  it('sem mandato definido dá 409 com mensagem clara', async () => {
    const res = await pagar('rui', { socio_id: DE_C });
    expect(res.status).toBe(409);
    expect(res.body.codigo).toBe('mandato_nao_definido');
    expect(res.body.mensagem).toMatch(/mandato/);
  });

  it('sem valor da quota dá 409', async () => {
    const res = await pagar('duarte', { socio_id: DE_D });
    expect(res.status).toBe(409);
    expect(res.body.codigo).toBe('valor_quota_nao_definido');
  });
});

describe('PUT /api/quotas/mandato', () => {
  it('com pagamentos: muda fim e valor, mantendo o início', async () => {
    const res = await mandato('tesoureira', MANDATO);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ mandato: { inicio: INICIO, fim: '2028-06-30' }, valor_quota: 12.5 });
    expect(tabelas.associacao.find((a) => a.id === A)).toMatchObject({ fim_mandato: '2028-06-30', valor_quota: 12.5 });
  });

  it('com pagamentos: mudar o início dá 409 e não grava', async () => {
    const res = await mandato('tesoureira', { ...MANDATO, inicio_mandato: '2027-01-01' });
    expect(res.status).toBe(409);
    expect(res.body.codigo).toBe('mandato_com_pagamentos');
    expect(tabelas.associacao.find((a) => a.id === A)).toMatchObject({ inicio_mandato: INICIO, fim_mandato: FIM, valor_quota: 10 });
  });

  it('com pagamentos: início igual ou posterior ao fim do atual abre um mandato novo', async () => {
    const res = await mandato('tesoureira', { inicio_mandato: FIM, fim_mandato: '2029-12-31', valor_quota: 15 });
    expect(res.status).toBe(200);
    expect(tabelas.pagamento_quota).toHaveLength(1);
  });

  it('sem pagamentos no mandato atual: pode mudar o início', async () => {
    tabelas.pagamento_quota.length = 0;
    const res = await mandato('tesoureira', { ...MANDATO, inicio_mandato: '2027-01-01', fim_mandato: '2028-12-31' });
    expect(res.status).toBe(200);
    expect(tabelas.associacao.find((a) => a.id === A).inicio_mandato).toBe('2027-01-01');
  });

  it('define o mandato de uma associação que ainda não o tinha', async () => {
    const res = await mandato('rui', { inicio_mandato: '2026-05-01', fim_mandato: '2028-05-01', valor_quota: 12.5 });
    expect(res.status).toBe(200);
    expect(tabelas.associacao.find((a) => a.id === C)).toMatchObject({ inicio_mandato: '2026-05-01', valor_quota: 12.5 });
  });

  it('valida datas e valor', async () => {
    const maus = [
      { ...MANDATO, fim_mandato: INICIO },
      { ...MANDATO, fim_mandato: '2025-01-01' },
      { ...MANDATO, inicio_mandato: 'ontem' },
      { ...MANDATO, valor_quota: -1 },
      { ...MANDATO, valor_quota: 0 },
      { ...MANDATO, valor_quota: '10' },
      { ...MANDATO, valor_quota: 10.123 },
      { ...MANDATO, valor_quota: undefined },
    ];
    for (const corpo of maus) {
      const res = await mandato('tesoureira', corpo);
      expect(res.status).toBe(400);
      expect(res.body.codigo).toBe('dados_invalidos');
    }
    expect(tabelas.associacao.find((a) => a.id === A).valor_quota).toBe(10);
  });

  it('só altera a associação de quem pede', async () => {
    await mandato('tesoureira', MANDATO);
    expect(tabelas.associacao.find((a) => a.id === B)).toMatchObject({ fim_mandato: FIM, valor_quota: 10 });
  });

  it('o novo valor só vale para pagamentos futuros', async () => {
    await mandato('tesoureira', MANDATO);
    expect(tabelas.pagamento_quota.find((p) => p.socio_id === ANA).valor).toBe(10);
    await pagar('tesoureira', { socio_id: BRUNO });
    expect(tabelas.pagamento_quota.find((p) => p.socio_id === BRUNO).valor).toBe(12.5);
  });
});

describe('fluxo 4 de ponta a ponta', () => {
  it('registar pagamento dá direito a voto; mudar o mandato volta a pôr em atraso', async () => {
    let votam = (await socios('tesoureira', '?com_voto=true')).body.socios.map((x) => x.id);
    expect(votam).toEqual([ANA]);

    expect((await pagar('tesoureira', { socio_id: BRUNO })).status).toBe(201);
    votam = (await socios('tesoureira', '?com_voto=true')).body.socios.map((x) => x.id);
    expect(votam).toEqual([ANA, BRUNO]);
    expect((await ler('tesoureira')).body.total_em_atraso).toBe(0);

    // Novo mandato a começar quando o atual acaba: os pagamentos antigos ficam guardados.
    expect((await mandato('tesoureira', { inicio_mandato: '2028-01-01', fim_mandato: '2029-12-31', valor_quota: 15 })).status).toBe(200);
    expect(tabelas.pagamento_quota).toHaveLength(2);
    expect((await socios('tesoureira', '?com_voto=true')).body.socios).toEqual([]);
    const lista = (await socios('tesoureira')).body.socios;
    expect(lista.every((x) => x.quota_em_dia === false && x.com_voto === false)).toBe(true);
    const q = (await ler('tesoureira')).body;
    expect(q.socios_em_atraso.map((x) => x.id)).toEqual([ANA, BRUNO]);
    expect(q.valor_quota).toBe(15);
  });
});
