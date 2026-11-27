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
  duarte: { id: uuid(15), email: 'duarte@exemplo.pt' }, // Mesa da AG + Colaborador A
  diana: { id: uuid(16), email: 'diana@exemplo.pt' }, // Direção + Mesa da AG A
  semperfil: { id: uuid(17), email: 'sem@exemplo.pt' }, // membro A sem perfis
};
const tk = (k) => `token-${k}`;
const em = (dias) => new Date(Date.UTC(2026, 10, 1 + dias)).toISOString().slice(0, 10);

let tabelas;
let consultadas;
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
const man = (assoc, descricao, data, area = 'legal') => {
  const p = { id: uuid(7000 + ++seq), associacao_id: assoc, descricao, data, area };
  tabelas.prazo_manual.push(p);
  return p;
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
      consultadas.push(tabela);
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
  consultadas = [];
  const m = (u, assoc, perfis) => ({ utilizador_id: U[u].id, associacao_id: assoc, perfis });
  tabelas = {
    associacao: [
      { id: A, nome: 'Associação A', estado: 'ativa', fim_experimental: null },
      { id: B, nome: 'Associação B', estado: 'ativa', fim_experimental: null },
    ],
    membro: [
      m('ines', A, ['direcao']),
      m('marta', A, ['colaborador']),
      m('mesa', A, ['mesa_ag']),
      m('carla', B, ['direcao']),
      m('duarte', A, ['mesa_ag', 'colaborador']),
      m('diana', A, ['direcao', 'mesa_ag']),
      m('semperfil', A, []),
    ],
    evento: [],
    tarefa_checklist: [],
    prazo_manual: [],
  };
  app = criarApp({ supabase: simulado(), hoje: () => HOJE });
});

const obter = (quem) => {
  const r = request(app).get('/api/painel/resumo');
  return quem ? r.set('Authorization', `Bearer ${tk(quem)}`) : r;
};
const resumo = async (quem) => (await obter(quem)).body;
const titulos = (lista) => lista.map((i) => i.titulo);

/** Um evento com uma tarefa e um prazo à mão de cada área. */
const cenario = () => {
  const e = ev(A, 'Festa', em(40), em(41));
  tar(e, 'Tarefa', em(3));
  man(A, 'Prazo AG', em(4), 'ag');
  man(A, 'Prazo legal', em(5), 'legal');
  return e;
};

describe('GET /api/painel/resumo: acesso', () => {
  it('sem sessão dá 401; sem perfil dá 403', async () => {
    expect((await obter(null)).status).toBe(401);
    const res = await obter('semperfil');
    expect(res.status).toBe(403);
    expect(res.body.codigo).toBe('sem_permissao');
  });

  it('os três perfis têm acesso', async () => {
    for (const quem of ['ines', 'mesa', 'marta']) expect((await obter(quem)).status).toBe(200);
  });

  it('a rota antiga já não existe', async () => {
    const res = await request(app).get('/api/painel/eventos').set('Authorization', `Bearer ${tk('ines')}`);
    expect(res.status).toBe(404);
  });

  it('sem dados devolve listas vazias e contadores a zero', async () => {
    expect(await resumo('ines')).toEqual({
      hoje: HOJE,
      proximos_eventos: [],
      tarefas_urgentes: [],
      proximos_prazos: [],
      contadores: {
        tarefas_por_tratar: 0,
        eventos_com_tarefas_por_tratar: 0,
        tarefas_atrasadas: 0,
        prazos_30_dias: 0,
        prazos_menos_15_dias: 0,
      },
    });
  });
});

describe('GET /api/painel/resumo: o que cada perfil vê', () => {
  it('Direção: tarefas e prazos à mão de todas as áreas', async () => {
    cenario();
    const body = await resumo('ines');
    expect(titulos(body.proximos_prazos)).toEqual(['Tarefa', 'Prazo AG', 'Prazo legal']);
    expect(body.contadores.prazos_30_dias).toBe(3);
    expect(body.contadores.tarefas_por_tratar).toBe(1);
  });

  it('Colaborador: só tarefas, sem consultar os prazos à mão', async () => {
    cenario();
    const body = await resumo('marta');
    expect(titulos(body.proximos_prazos)).toEqual(['Tarefa']);
    expect(body.contadores.prazos_30_dias).toBe(1);
    expect(body.proximos_eventos).toHaveLength(1);
    expect(consultadas).not.toContain('prazo_manual');
    expect(consultadas).not.toContain('prazo_documento');
  });

  it('Mesa da AG: só prazos à mão da AG, sem consultar eventos nem tarefas', async () => {
    cenario();
    const body = await resumo('mesa');
    expect(titulos(body.proximos_prazos)).toEqual(['Prazo AG']);
    expect(body.proximos_eventos).toEqual([]);
    expect(body.tarefas_urgentes).toEqual([]);
    expect(body.contadores).toEqual({
      tarefas_por_tratar: 0,
      eventos_com_tarefas_por_tratar: 0,
      tarefas_atrasadas: 0,
      prazos_30_dias: 1,
      prazos_menos_15_dias: 1,
    });
    expect(consultadas).not.toContain('evento');
    expect(consultadas).not.toContain('tarefa_checklist');
    expect(consultadas).not.toContain('prazo_documento');
  });

  it('Mesa da AG + Colaborador: união (tarefas e prazos da AG)', async () => {
    cenario();
    const body = await resumo('duarte');
    expect(titulos(body.proximos_prazos)).toEqual(['Tarefa', 'Prazo AG']);
    expect(body.contadores.prazos_30_dias).toBe(2);
  });

  it('Direção + Mesa da AG: vê tudo, sem repetidos', async () => {
    cenario();
    const body = await resumo('diana');
    expect(titulos(body.proximos_prazos)).toEqual(['Tarefa', 'Prazo AG', 'Prazo legal']);
  });
});

describe('GET /api/painel/resumo: dados', () => {
  it('próximos eventos: só os que ainda não acabaram, por início, com progresso', async () => {
    ev(A, 'Já passou', em(-10), em(-9));
    const emCurso = ev(A, 'A decorrer', em(-1), em(0));
    const futuro = ev(A, 'Mais tarde', em(20), em(21));
    tar(emCurso, 'T1', em(5), true);
    tar(emCurso, 'T2', em(6));
    const body = await resumo('ines');
    expect(body.proximos_eventos.map((e) => e.nome)).toEqual(['A decorrer', 'Mais tarde']);
    expect(body.proximos_eventos[0]).toEqual({
      id: emCurso.id, nome: 'A decorrer', local: 'Local fictício', inicio: em(-1), fim: em(0),
      total_tarefas: 2, tarefas_tratadas: 1,
    });
    expect(body.proximos_eventos[1].id).toBe(futuro.id);
    expect(body.proximos_eventos[1].total_tarefas).toBe(0);
  });

  it('formato dos itens, mistura e ordenação por data e título', async () => {
    const e = ev(A, 'Festa', em(40), em(41));
    const t = tar(e, 'Óleo', em(10));
    const p = man(A, 'Zona', em(10), 'ag');
    man(A, 'Abrir', em(10));
    man(A, 'Depois', em(20));
    tar(e, 'Antes', em(2));
    const body = await resumo('ines');
    expect(titulos(body.proximos_prazos)).toEqual(['Antes', 'Abrir', 'Óleo', 'Zona', 'Depois']);
    expect(body.proximos_prazos[2]).toEqual({
      tipo: 'evento', id: t.id, titulo: 'Óleo', data: em(10), dias: 10, urgencia: 'urgente',
      evento: { id: e.id, nome: 'Festa' }, entidade: 'Entidade fictícia',
    });
    expect(body.proximos_prazos[3]).toEqual({
      tipo: 'manual', id: p.id, titulo: 'Zona', data: em(10), dias: 10, urgencia: 'urgente', area: 'ag',
    });
  });

  it('entidade em falta vem a null', async () => {
    const e = ev(A, 'Festa', em(10), em(11));
    tar(e, 'T', em(2)).entidade = undefined;
    expect((await resumo('ines')).proximos_prazos[0].entidade).toBeNull();
  });

  it('prazos à mão: os passados não aparecem nem contam; os de hoje aparecem', async () => {
    man(A, 'Ontem', em(-1), 'ag');
    man(A, 'Hoje', em(0), 'ag');
    for (const quem of ['ines', 'mesa']) {
      const body = await resumo(quem);
      expect(titulos(body.proximos_prazos)).toEqual(['Hoje']);
      expect(body.proximos_prazos[0]).toMatchObject({ dias: 0, urgencia: 'urgente' });
      expect(body.tarefas_urgentes).toEqual([]);
      expect(body.contadores).toMatchObject({ tarefas_atrasadas: 0, prazos_30_dias: 1, prazos_menos_15_dias: 1 });
    }
  });

  it('próximos prazos: os 5 primeiros por data', async () => {
    const e = ev(A, 'Festa', em(10), em(11));
    for (let i = 0; i < 4; i++) tar(e, `T${i}`, em(2 * i + 1));
    for (let i = 0; i < 4; i++) man(A, `M${i}`, em(2 * i + 2));
    const body = await resumo('ines');
    expect(titulos(body.proximos_prazos)).toEqual(['T0', 'M0', 'T1', 'M1', 'T2']);
    expect(body.contadores.prazos_30_dias).toBe(8);
  });

  it('próximos prazos incluem os que passam dos 30 dias, com a urgência de cada um', async () => {
    const e = ev(A, 'Festa', em(90), em(91));
    tar(e, 'Tarefa longe', em(45));
    man(A, 'Mão longe', em(200), 'ag');
    man(A, 'Mão a 30', em(30), 'ag');
    const body = await resumo('ines');
    expect(body.proximos_prazos.map((i) => [i.titulo, i.dias, i.urgencia])).toEqual([
      ['Mão a 30', 30, 'proximo'],
      ['Tarefa longe', 45, 'distante'],
      ['Mão longe', 200, 'distante'],
    ]);
    expect(body.contadores.prazos_30_dias).toBe(1);
    expect(titulos((await resumo('mesa')).proximos_prazos)).toEqual(['Mão a 30', 'Mão longe']);
  });

  it('tarefas urgentes e contadores: limites, atrasadas, tratadas e sem prazo', async () => {
    const e = ev(A, 'Festa', em(40), em(41));
    tar(e, 'Urgente 14', em(14));
    tar(e, 'Atrasada', em(-3));
    tar(e, 'Próxima 15', em(15));
    tar(e, 'Distante', em(31));
    tar(e, 'Atrasada mas tratada', em(-8), true);
    tar(e, 'Sem prazo', null);
    man(A, 'Mão 14', em(14));
    man(A, 'Mão 15', em(15));
    man(A, 'Mão 30', em(30));
    man(A, 'Mão 31', em(31));
    man(A, 'Mão passada', em(-2));
    const body = await resumo('ines');
    expect(body.tarefas_urgentes.map((t) => [t.tipo, t.titulo, t.dias, t.urgencia])).toEqual([
      ['evento', 'Atrasada', -3, 'atrasado'],
      ['evento', 'Urgente 14', 14, 'urgente'],
    ]);
    expect(titulos(body.proximos_prazos)).toEqual(['Atrasada', 'Mão 14', 'Urgente 14', 'Mão 15', 'Próxima 15']);
    expect(body.contadores).toEqual({
      tarefas_por_tratar: 5,
      eventos_com_tarefas_por_tratar: 1,
      tarefas_atrasadas: 1,
      prazos_30_dias: 5,
      prazos_menos_15_dias: 2,
    });
  });

  it('tarefas urgentes não têm limite', async () => {
    const e = ev(A, 'Festa', em(10), em(11));
    for (let i = 0; i < 8; i++) tar(e, `T${i}`, em(i + 1));
    expect((await resumo('ines')).tarefas_urgentes).toHaveLength(8);
  });

  it('isolamento: não mostra dados de outra associação', async () => {
    const eB = ev(B, 'Evento de B', em(3), em(4));
    tar(eB, 'Tarefa de B', em(2));
    man(B, 'Mão de B', em(3), 'ag');
    const eA = ev(A, 'Evento de A', em(3), em(4));
    tar(eA, 'Tarefa de A', em(2));
    man(A, 'Mão de A', em(3), 'ag');
    const a = await resumo('ines');
    expect(a.proximos_eventos.map((e) => e.nome)).toEqual(['Evento de A']);
    expect(titulos(a.tarefas_urgentes)).toEqual(['Tarefa de A']);
    expect(titulos(a.proximos_prazos)).toEqual(['Tarefa de A', 'Mão de A']);
    expect(a.contadores.prazos_30_dias).toBe(2);
    expect(titulos((await resumo('mesa')).proximos_prazos)).toEqual(['Mão de A']);
    const b = await resumo('carla');
    expect(b.proximos_eventos.map((e) => e.nome)).toEqual(['Evento de B']);
    expect(titulos(b.proximos_prazos)).toEqual(['Tarefa de B', 'Mão de B']);
    expect(b.contadores.tarefas_por_tratar).toBe(1);
  });
});
