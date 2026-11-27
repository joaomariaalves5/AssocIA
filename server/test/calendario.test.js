import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { criarApp } from '../src/app.js';

const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const A = uuid(1001);
const B = uuid(1002);
const HOJE = '2026-11-01';
const U = {
  ines: { id: uuid(11), email: 'ines@exemplo.pt', nome: 'Inês Fictícia' }, // Direção A
  marta: { id: uuid(12), email: 'marta@exemplo.pt', nome: 'Marta Fictícia' }, // Colaborador A
  mesa: { id: uuid(13), email: 'mesa@exemplo.pt', nome: 'Rui Fictício' }, // Mesa da AG A
  dupla: { id: uuid(14), email: 'dupla@exemplo.pt', nome: 'Duarte Fictício' }, // Mesa da AG + Colaborador A
  carla: { id: uuid(15), email: 'carla@exemplo.pt', nome: 'Carla Fictícia' }, // Direção B
};
const tk = (k) => `token-${k}`;
const em = (dias) => new Date(Date.UTC(2026, 10, 1 + dias)).toISOString().slice(0, 10);

let tabelas;
let seq;
const ev = (assoc, nome) => {
  const e = { id: uuid(5000 + ++seq), associacao_id: assoc, nome };
  tabelas.evento.push(e);
  return e;
};
const tar = (evento, tarefa, prazo, tratada = false) => {
  const t = { id: uuid(6000 + ++seq), evento_id: evento.id, associacao_id: evento.associacao_id, tarefa, prazo, tratada };
  tabelas.tarefa_checklist.push(t);
  return t;
};
const doc = (assoc, titulo) => {
  const d = { id: uuid(7000 + ++seq), associacao_id: assoc, titulo };
  tabelas.documento.push(d);
  return d;
};
const prz = (documento, descricao, data, quem = U.ines, perfil = 'direcao') => {
  const p = {
    id: uuid(8000 + ++seq), associacao_id: documento.associacao_id, documento_id: documento.id,
    descricao, data, trecho_origem: `Trecho de ${descricao}`, confirmado_por: quem.id, confirmado_perfil: perfil,
  };
  tabelas.prazo_documento.push(p);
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
      const filtros = [];
      const q = {
        select: () => q,
        eq: (c, v) => (filtros.push((l) => l[c] === v), q),
        in: (c, vs) => (filtros.push((l) => vs.includes(l[c])), q),
        then: (ok, ko) =>
          Promise.resolve({
            data: tabelas[tabela]
              .filter((l) => filtros.every((f) => f(l)))
              .map((l) =>
                tabela === 'membro' ? { ...l, associacao: tabelas.associacao.find((x) => x.id === l.associacao_id) } : l,
              ),
            error: null,
          }).then(ok, ko),
      };
      return q;
    },
  };
}

let app;
let evA;
let docA;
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
      { utilizador_id: U.dupla.id, associacao_id: A, perfis: ['mesa_ag', 'colaborador'] },
      { utilizador_id: U.carla.id, associacao_id: B, perfis: ['direcao'] },
    ],
    utilizador: Object.values(U).map((u) => ({ id: u.id, nome: u.nome })),
    evento: [],
    tarefa_checklist: [],
    documento: [],
    prazo_documento: [],
    prazo_manual: [],
  };
  evA = ev(A, 'Festa');
  docA = doc(A, 'Ata fictícia');
  tar(evA, 'Pedir licença', em(5));
  prz(docA, 'Convocar assembleia', em(10), U.mesa, 'mesa_ag');
  app = criarApp({ supabase: simulado(), hoje: () => HOJE });
});

const obter = (quem, qs = '') => {
  const r = request(app).get(`/api/calendario${qs}`);
  return quem ? r.set('Authorization', `Bearer ${tk(quem)}`) : r;
};
const tipos = (body) => body.itens.map((i) => i.tipo);

describe('GET /api/calendario', () => {
  it('sem sessão dá 401', async () => {
    expect((await obter(null)).status).toBe(401);
  });

  it('filtro por perfil: Direção vê tudo; Mesa da AG só documentos; Colaborador só tarefas', async () => {
    expect(tipos((await obter('ines')).body)).toEqual(['evento', 'documento']);
    expect(tipos((await obter('mesa')).body)).toEqual(['documento']);
    expect(tipos((await obter('marta')).body)).toEqual(['evento']);
  });

  it('vários perfis veem a união', async () => {
    expect(tipos((await obter('dupla')).body)).toEqual(['evento', 'documento']);
  });

  it('item de evento traz evento_id; item de documento traz origem, quem confirmou e perfil', async () => {
    const { body } = await obter('ines');
    expect(body.hoje).toBe(HOJE);
    expect(body.itens[0]).toMatchObject({
      tipo: 'evento', titulo: 'Pedir licença', data: em(5), urgencia: 'urgente', dias: 5,
      evento_id: evA.id, evento_nome: 'Festa',
    });
    expect(body.itens[1]).toMatchObject({
      tipo: 'documento', titulo: 'Convocar assembleia', data: em(10), documento_id: docA.id,
      documento_titulo: 'Ata fictícia', trecho_origem: 'Trecho de Convocar assembleia',
      confirmado_por_nome: 'Rui Fictício', confirmado_perfil: 'mesa_ag', confirmado_perfil_rotulo: 'Mesa da AG',
    });
  });

  it('urgência por cor e ordenação por data', async () => {
    tar(evA, 'Atrasada', em(-2));
    tar(evA, 'Próxima', em(20));
    tar(evA, 'Distante', em(40));
    const { body } = await obter('marta');
    expect(body.itens.map((i) => [i.titulo, i.urgencia])).toEqual([
      ['Atrasada', 'atrasado'],
      ['Pedir licença', 'urgente'],
      ['Próxima', 'proximo'],
      ['Distante', 'distante'],
    ]);
  });

  it('tarefas tratadas e sem prazo ficam de fora', async () => {
    tar(evA, 'Feita', em(3), true);
    tar(evA, 'Sem prazo', null);
    expect((await obter('marta')).body.itens.map((i) => i.titulo)).toEqual(['Pedir licença']);
  });

  it('isolamento por associação', async () => {
    const eB = ev(B, 'Evento de B');
    tar(eB, 'Tarefa de B', em(2));
    prz(doc(B, 'Doc B'), 'Prazo de B', em(3), U.carla, 'direcao');
    const b = (await obter('carla')).body.itens.map((i) => i.titulo);
    expect(b).toEqual(['Tarefa de B', 'Prazo de B']);
    const a = (await obter('ines')).body.itens.map((i) => i.titulo);
    expect(a).toEqual(['Pedir licença', 'Convocar assembleia']);
  });

  it('intervalo de/ate filtra e valida', async () => {
    expect((await obter('ines', `?de=${em(6)}`)).body.itens.map((i) => i.tipo)).toEqual(['documento']);
    expect((await obter('ines', `?ate=${em(6)}`)).body.itens.map((i) => i.tipo)).toEqual(['evento']);
    const mau = await obter('ines', '?de=ontem');
    expect(mau.status).toBe(400);
    expect(mau.body.mensagem).toMatch(/inválido/);
  });
});
