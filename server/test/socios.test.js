import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { criarApp } from '../src/app.js';

const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const A = uuid(1001);
const B = uuid(1002);
const C = uuid(1003); // sem datas de mandato

const U = {
  ines: { id: uuid(11), email: 'ines@exemplo.pt' }, // Direção A
  marta: { id: uuid(12), email: 'marta@exemplo.pt' }, // Colaborador A
  mesa: { id: uuid(13), email: 'mesa@exemplo.pt' }, // Mesa da AG A
  carla: { id: uuid(14), email: 'carla@exemplo.pt' }, // Direção B
  rui: { id: uuid(15), email: 'rui@exemplo.pt' }, // Direção C
};
const tk = (k) => `token-${k}`;
const INICIO = '2026-01-01';
const FIM = '2027-12-31';

let tabelas;
function reiniciar() {
  tabelas = {
    associacao: [
      { id: A, inicio_mandato: INICIO, fim_mandato: FIM },
      { id: B, inicio_mandato: INICIO, fim_mandato: FIM },
      { id: C, inicio_mandato: null, fim_mandato: null },
    ],
    membro: [
      { utilizador_id: U.ines.id, associacao_id: A, perfis: ['direcao'] },
      { utilizador_id: U.marta.id, associacao_id: A, perfis: ['colaborador'] },
      { utilizador_id: U.mesa.id, associacao_id: A, perfis: ['mesa_ag'] },
      { utilizador_id: U.carla.id, associacao_id: B, perfis: ['direcao'] },
      { utilizador_id: U.rui.id, associacao_id: C, perfis: ['direcao'] },
    ],
    socio: [
      s(1, A, 1, 'Ana Conceição', 'ativo'),
      s(2, A, 2, 'Bruno Alves', 'ativo'),
      s(3, A, 3, 'Carlos Sá', 'inativo'),
      s(4, B, 1, 'Sócio de B', 'ativo'),
      s(5, C, 1, 'Sócio de C', 'ativo'),
    ],
    pagamento_quota: [
      pg(A, 1, INICIO),
      pg(A, 3, INICIO), // inativo: paga mas não vota
      pg(A, 2, '2024-01-01'), // mandato antigo
      pg(C, 5, INICIO),
    ],
  };
}
function s(n, assoc, numero, nome, estado) {
  return {
    id: uuid(5000 + n), associacao_id: assoc, numero, nome, email: null, telemovel: null,
    data_entrada: '2020-05-01', estado, criado_em: 'x', atualizado_em: 'x',
  };
}
function pg(assoc, n, inicio) {
  return { associacao_id: assoc, socio_id: uuid(5000 + n), inicio_mandato: inicio, valor: 10, data_pagamento: '2026-02-10' };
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
          const repetido = tabelas[tabela].some(
            (l) => l.associacao_id === novo.associacao_id && l.numero === novo.numero,
          );
          if (repetido) return { data: [], error: { code: '23505' } };
          const linha = { id: crypto.randomUUID(), criado_em: 'agora', atualizado_em: 'agora', ...novo };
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
  app = criarApp({ supabase: simulado() });
});

const com = (req, quem) => (quem ? req.set('Authorization', `Bearer ${tk(quem)}`) : req);
const listar = (quem, qs = '') => com(request(app).get(`/api/socios${qs}`), quem);
const obter = (quem, id) => com(request(app).get(`/api/socios/${id}`), quem);
const criar = (quem, corpo) => com(request(app).post('/api/socios'), quem).send(corpo);
const editar = (quem, id, corpo) => com(request(app).put(`/api/socios/${id}`), quem).send(corpo);

const NOVO = {
  numero: 10, nome: 'Daniela Reis', email: 'daniela@exemplo.pt', telemovel: '912 345 678',
  data_entrada: '2026-03-01', estado: 'ativo',
};

describe('criar sócio', () => {
  it('sem sessão dá 401', async () => {
    expect((await criar(null, NOVO)).status).toBe(401);
  });
  it('Direção cria', async () => {
    const res = await criar('ines', NOVO);
    expect(res.status).toBe(201);
    expect(res.body.socio).toMatchObject({ numero: 10, nome: 'Daniela Reis', estado: 'ativo' });
    expect(tabelas.socio.find((x) => x.numero === 10).associacao_id).toBe(A);
  });
  it('estado omitido fica ativo; email e telemóvel são opcionais', async () => {
    const res = await criar('ines', { numero: 11, nome: 'Eva', data_entrada: '2026-03-01' });
    expect(res.status).toBe(201);
    expect(res.body.socio).toMatchObject({ estado: 'ativo', email: null, telemovel: null });
  });
  it('Mesa da AG e Colaborador recebem 403 e nada é gravado', async () => {
    for (const quem of ['mesa', 'marta']) {
      const res = await criar(quem, NOVO);
      expect(res.status).toBe(403);
      expect(res.body.codigo).toBe('sem_permissao');
    }
    expect(tabelas.socio).toHaveLength(5);
  });
  it('número repetido na associação dá 409; noutra associação é aceite', async () => {
    const res = await criar('ines', { ...NOVO, numero: 1 });
    expect(res.status).toBe(409);
    expect(res.body.mensagem).toBe('Já existe um sócio com este número.');
    expect(res.body.codigo).toBe('numero_repetido');
    expect((await criar('carla', { ...NOVO, numero: 2 })).status).toBe(201);
  });
  it('validações', async () => {
    const invalido = async (alt, campo) => {
      const res = await criar('ines', { ...NOVO, ...alt });
      expect(res.status).toBe(400);
      expect(res.body.codigo).toBe('dados_invalidos');
      expect(Object.keys(res.body.campos)).toContain(campo);
    };
    await invalido({ nome: '  ' }, 'nome');
    for (const numero of [0, -1, 1.5, 'abc', null]) await invalido({ numero }, 'numero');
    await invalido({ email: 'sem-arroba' }, 'email');
    await invalido({ telemovel: 'abc' }, 'telemovel');
    await invalido({ data_entrada: '2026-02-30' }, 'data_entrada');
    await invalido({ data_entrada: undefined }, 'data_entrada');
    await invalido({ estado: 'suspenso' }, 'estado');
    expect((await com(request(app).post('/api/socios'), 'ines').send([1])).status).toBe(400);
    expect(tabelas.socio).toHaveLength(5);
  });
});

describe('editar sócio', () => {
  it('Direção edita e passa a inativo', async () => {
    const res = await editar('ines', uuid(5002), { ...NOVO, numero: 2, nome: 'Bruno Alves Jr', estado: 'inativo' });
    expect(res.status).toBe(200);
    expect(res.body.socio).toMatchObject({ nome: 'Bruno Alves Jr', estado: 'inativo' });
  });
  it('mantém o próprio número, mas não pode usar o de outro sócio', async () => {
    expect((await editar('ines', uuid(5002), { ...NOVO, numero: 2 })).status).toBe(200);
    expect((await editar('ines', uuid(5002), { ...NOVO, numero: 1 })).status).toBe(409);
  });
  it('Mesa da AG e Colaborador recebem 403 e nada muda', async () => {
    for (const quem of ['mesa', 'marta']) {
      const res = await editar(quem, uuid(5002), { ...NOVO, numero: 2, nome: 'Alterado' });
      expect(res.status).toBe(403);
      expect(res.body.codigo).toBe('sem_permissao');
    }
    expect(tabelas.socio.find((x) => x.id === uuid(5002)).nome).toBe('Bruno Alves');
  });
  it('validação e inexistente', async () => {
    const r1 = await editar('ines', uuid(5002), { ...NOVO, numero: 2, estado: undefined });
    expect(r1.status).toBe(400);
    expect((await editar('ines', uuid(9999), NOVO)).status).toBe(404);
    expect((await editar('ines', 'x', NOVO)).status).toBe(404);
  });
  it('não há DELETE', async () => {
    const res = await com(request(app).delete(`/api/socios/${uuid(5002)}`), 'ines');
    expect(res.status).toBe(404);
    expect(tabelas.socio).toHaveLength(5);
  });
});

describe('lista', () => {
  it('todos os perfis leem; ordenada por número, só da própria associação', async () => {
    for (const quem of ['ines', 'mesa', 'marta']) {
      const res = await listar(quem);
      expect(res.status).toBe(200);
      expect(res.body.socios.map((x) => x.numero)).toEqual([1, 2, 3]);
      expect(res.body.total).toBe(3);
    }
  });
  it('quota_em_dia e com_voto', async () => {
    const { socios } = (await listar('ines')).body;
    expect(socios.map((x) => [x.quota_em_dia, x.com_voto])).toEqual([
      [true, true],
      [false, false], // só pagou um mandato antigo
      [true, false], // inativo
    ]);
  });
  it('pesquisa por nome (sem acentos nem maiúsculas) e por número', async () => {
    expect((await listar('marta', '?pesquisa=conceicao')).body.socios.map((x) => x.numero)).toEqual([1]);
    expect((await listar('marta', '?pesquisa=BRUNO')).body.socios.map((x) => x.numero)).toEqual([2]);
    expect((await listar('marta', '?pesquisa=3')).body.socios.map((x) => x.numero)).toEqual([3]);
    expect((await listar('marta', '?pesquisa=zzz')).body.socios).toEqual([]);
  });
  it('filtro com_voto=true', async () => {
    const res = await listar('mesa', '?com_voto=true');
    expect(res.body.socios.map((x) => x.numero)).toEqual([1]);
    expect((await listar('mesa', '?com_voto=true&pesquisa=bruno')).body.socios).toEqual([]);
  });
  it('sem datas de mandato ninguém conta como pago', async () => {
    const { socios } = (await listar('rui')).body;
    expect(socios).toHaveLength(1);
    expect(socios[0]).toMatchObject({ quota_em_dia: false, com_voto: false });
    expect((await listar('rui', '?com_voto=true')).body.socios).toEqual([]);
  });
});

describe('ficha', () => {
  it('mostra a quota paga do mandato atual', async () => {
    const res = await obter('marta', uuid(5001));
    expect(res.status).toBe(200);
    expect(res.body.socio).toMatchObject({ numero: 1, nome: 'Ana Conceição', com_voto: true });
    expect(res.body.quota).toEqual({
      mandato: { inicio: INICIO, fim: FIM }, paga: true, valor: 10, data_pagamento: '2026-02-10',
    });
  });
  it('quota em falta (pagamento só de mandato antigo)', async () => {
    const res = await obter('ines', uuid(5002));
    expect(res.body.quota).toMatchObject({ paga: false, valor: null, data_pagamento: null });
    expect(res.body.socio.com_voto).toBe(false);
  });
  it('associação sem datas do mandato', async () => {
    const res = await obter('rui', uuid(5005));
    expect(res.body.quota).toEqual({ mandato: null, paga: false, valor: null, data_pagamento: null });
  });
  it('sócio de outra associação ou inexistente dá 404', async () => {
    const res = await obter('ines', uuid(5004));
    expect(res.status).toBe(404);
    expect(res.body.codigo).toBe('socio_nao_encontrado');
    expect((await obter('ines', 'x')).status).toBe(404);
  });
});

describe('isolamento por associação', () => {
  it('B não edita nem vê sócios de A', async () => {
    expect((await editar('carla', uuid(5001), { ...NOVO, numero: 1, nome: 'Roubado' })).status).toBe(404);
    expect(tabelas.socio.find((x) => x.id === uuid(5001)).nome).toBe('Ana Conceição');
    expect((await listar('carla')).body.socios.map((x) => x.nome)).toEqual(['Sócio de B']);
  });
});
