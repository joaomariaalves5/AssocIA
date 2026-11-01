import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { criarApp } from '../src/app.js';

const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const A = uuid(1001);
const B = uuid(1002);
const HOJE = '2026-11-01';
const U = {
  ines: { id: uuid(11), email: 'ines@exemplo.pt' }, // Direção A
  marta: { id: uuid(12), email: 'marta@exemplo.pt' }, // Colaborador A
  mesa: { id: uuid(13), email: 'mesa@exemplo.pt' }, // Mesa da AG A
  carla: { id: uuid(14), email: 'carla@exemplo.pt' }, // Direção B
};
const tk = (k) => `token-${k}`;
const em = (dias) => new Date(Date.UTC(2026, 10, 1 + dias)).toISOString().slice(0, 10);

let tabelas;
let seq;
const ev = (assoc, nome, inicio, fim) => {
  const e = { id: uuid(5000 + ++seq), associacao_id: assoc, nome, local: 'Local fictício', inicio, fim };
  tabelas.evento.push(e);
  return e;
};
const tar = (evento, tarefa, prazo, tratada = false) => {
  const t = {
    id: uuid(6000 + ++seq), evento_id: evento.id, associacao_id: evento.associacao_id,
    entidade: 'Entidade fictícia', tarefa, prazo, tratada,
  };
  tabelas.tarefa_checklist.push(t);
  return t;
};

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
      let ordem;
      const executar = () => {
        let linhas = tabelas[tabela].filter((l) => filtros.every((f) => f(l)));
        if (ordem) linhas = [...linhas].sort((a, b) => String(a[ordem]).localeCompare(String(b[ordem])));
        return {
          data: linhas.map((l) =>
            tabela === 'membro' ? { ...l, associacao: tabelas.associacao.find((x) => x.id === l.associacao_id) } : l,
          ),
          error: null,
        };
      };
      const q = {
        select: () => q,
        eq: (c, v) => (filtros.push((l) => l[c] === v), q),
        order: (c) => ((ordem = c), q),
        then: (ok, ko) => Promise.resolve(executar()).then(ok, ko),
      };
      return q;
    },
  };
}

let app;
beforeEach(() => {
  seq = 0;
  tabelas = {
    associacao: [
      { id: A, nome: 'Associação A', estado: 'ativa', fim_experimental: null },
      { id: B, nome: 'Associação B', estado: 'ativa', fim_experimental: null },
    ],
    membro: [
      { utilizador_id: U.ines.id, associacao_id: A, perfis: ['direcao'] },
      { utilizador_id: U.marta.id, associacao_id: A, perfis: ['colaborador'] },
      { utilizador_id: U.mesa.id, associacao_id: A, perfis: ['mesa_ag'] },
      { utilizador_id: U.carla.id, associacao_id: B, perfis: ['direcao'] },
    ],
    evento: [],
    tarefa_checklist: [],
  };
  app = criarApp({ supabase: simulado(), hoje: () => HOJE });
});

const obter = (quem) => {
  const r = request(app).get('/api/painel/eventos');
  return quem ? r.set('Authorization', `Bearer ${tk(quem)}`) : r;
};

describe('GET /api/painel/eventos', () => {
  it('sem sessão dá 401; Mesa da AG dá 403', async () => {
    expect((await obter(null)).status).toBe(401);
    const res = await obter('mesa');
    expect(res.status).toBe(403);
    expect(res.body.codigo).toBe('sem_permissao');
  });

  it('Direção e Colaborador têm acesso', async () => {
    expect((await obter('ines')).status).toBe(200);
    expect((await obter('marta')).status).toBe(200);
  });

  it('sem eventos devolve listas vazias e contadores a zero', async () => {
    const { body } = await obter('ines');
    expect(body.proximos_eventos).toEqual([]);
    expect(body.tarefas_urgentes).toEqual([]);
    expect(body.proximos_prazos).toEqual([]);
    expect(Object.values(body.contadores)).toEqual([0, 0, 0, 0, 0]);
  });

  it('próximos eventos: só os que ainda não acabaram, por início, com progresso', async () => {
    ev(A, 'Já passou', em(-10), em(-9));
    const emCurso = ev(A, 'A decorrer', em(-1), em(0));
    const futuro = ev(A, 'Mais tarde', em(20), em(21));
    tar(emCurso, 'T1', em(5), true);
    tar(emCurso, 'T2', em(6));
    const { body } = await obter('ines');
    expect(body.proximos_eventos.map((e) => e.nome)).toEqual(['A decorrer', 'Mais tarde']);
    expect(body.proximos_eventos[0]).toEqual({
      id: emCurso.id, nome: 'A decorrer', local: 'Local fictício', inicio: em(-1), fim: em(0),
      total_tarefas: 2, tarefas_tratadas: 1,
    });
    expect(body.proximos_eventos[1].id).toBe(futuro.id);
    expect(body.proximos_eventos[1].total_tarefas).toBe(0);
  });

  it('tarefas urgentes: atrasadas e <15 dias por prazo; tratadas e distantes ficam de fora', async () => {
    const e = ev(A, 'Festa', em(40), em(41));
    tar(e, 'Urgente 14', em(14));
    tar(e, 'Atrasada', em(-3));
    tar(e, 'Próxima 15', em(15));
    tar(e, 'Distante', em(31));
    tar(e, 'Atrasada mas tratada', em(-8), true);
    tar(e, 'Sem prazo', null);
    const { body } = await obter('marta');
    expect(body.tarefas_urgentes.map((t) => [t.tarefa, t.dias, t.nivel])).toEqual([
      ['Atrasada', -3, 'atrasado'],
      ['Urgente 14', 14, 'urgente'],
    ]);
    expect(body.tarefas_urgentes[0]).toMatchObject({
      evento: { id: e.id, nome: 'Festa' }, entidade: 'Entidade fictícia', prazo: em(-3),
    });
    expect(body.proximos_prazos.map((t) => t.tarefa)).toEqual(['Atrasada', 'Urgente 14', 'Próxima 15']);
    expect(body.contadores).toEqual({
      tarefas_por_tratar: 5,
      eventos_com_tarefas_por_tratar: 1,
      tarefas_atrasadas: 1,
      prazos_30_dias: 2,
      prazos_menos_15_dias: 1,
    });
  });

  it('próximos prazos têm limite de 5', async () => {
    const e = ev(A, 'Festa', em(10), em(11));
    for (let i = 0; i < 8; i++) tar(e, `T${i}`, em(i + 1));
    const { body } = await obter('ines');
    expect(body.proximos_prazos).toHaveLength(5);
    expect(body.contadores.prazos_30_dias).toBe(8);
  });

  it('isolamento: não mostra dados de outra associação', async () => {
    const eB = ev(B, 'Evento de B', em(3), em(4));
    tar(eB, 'Tarefa de B', em(2));
    const eA = ev(A, 'Evento de A', em(3), em(4));
    tar(eA, 'Tarefa de A', em(2));
    const a = (await obter('ines')).body;
    expect(a.proximos_eventos.map((e) => e.nome)).toEqual(['Evento de A']);
    expect(a.tarefas_urgentes.map((t) => t.tarefa)).toEqual(['Tarefa de A']);
    const b = (await obter('carla')).body;
    expect(b.proximos_eventos.map((e) => e.nome)).toEqual(['Evento de B']);
    expect(b.contadores.tarefas_por_tratar).toBe(1);
  });
});
