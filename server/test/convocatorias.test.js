import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { enviarAte } from '../src/convocatorias.js';

const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const A = uuid(1001);
const B = uuid(1002);
const U = {
  direcao: { id: uuid(11), email: 'direcao@ficticio.pt', nome: 'Inês Fictícia' },
  mesa: { id: uuid(12), email: 'mesa@ficticio.pt', nome: 'Rui Fictício' },
  colaborador: { id: uuid(13), email: 'colab@ficticio.pt', nome: 'Marta Fictícia' },
  acumula: { id: uuid(14), email: 'acumula@ficticio.pt', nome: 'Alda Fictícia' }, // Mesa da AG + Direção
  mesaColab: { id: uuid(15), email: 'mesacolab@ficticio.pt', nome: 'Duarte Fictício' }, // Mesa + Colaborador
  outra: { id: uuid(16), email: 'outra@ficticio.pt', nome: 'Carla Fictícia' }, // Direção + Mesa de B
};
const tk = (k) => `token-${k}`;
const C1 = uuid(3001);
const C2 = uuid(3002);
const C_B = uuid(3003);

let tabelas;
let consultadas;
let contagens;

const convocatoria = (id, associacao_id, data, quem, perfil) => ({
  id, associacao_id, orgao: 'assembleia_geral', data, hora: '21:00:00', local: `Sede ${id.slice(-4)}`,
  ordem_trabalhos: ['Aprovação de contas'], estado: 'rascunho', criado_por: quem.id, criado_perfil: perfil,
  criado_em: '2026-11-01T10:00:00Z', atualizado_em: '2026-11-01T10:00:00Z',
});

beforeEach(() => {
  const m = (u, associacao_id, perfis) => ({ utilizador_id: U[u].id, associacao_id, perfis });
  const votante = (n, associacao_id) => ({ id: uuid(4000 + n), associacao_id });
  tabelas = {
    associacao: [
      { id: A, nome: 'Associação A', antecedencia_convocatoria_dias: 8, concelho: { nome: 'Sardoal' } },
      { id: B, nome: 'Associação B', antecedencia_convocatoria_dias: 15, concelho: null },
    ],
    membro: [
      m('direcao', A, ['direcao']),
      m('mesa', A, ['mesa_ag']),
      m('colaborador', A, ['colaborador']),
      m('acumula', A, ['mesa_ag', 'direcao']),
      m('mesaColab', A, ['mesa_ag', 'colaborador']),
      m('outra', B, ['direcao', 'mesa_ag']),
    ],
    utilizador: Object.values(U),
    convocatoria: [
      convocatoria(C1, A, '2026-03-20', U.direcao, 'direcao'),
      convocatoria(C2, A, '2027-03-31', U.mesa, 'mesa_ag'),
      convocatoria(C_B, B, '2027-01-10', U.outra, 'direcao'),
    ],
    // Linhas da vista: só os sócios com direito a voto (a regra em si testa-se com a base de dados).
    socio_com_voto: [votante(1, A), votante(2, A), votante(3, A), votante(4, B)],
  };
  consultadas = [];
  contagens = [];
});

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
      const ordens = [];
      let modo = 'select';
      let novo;
      let opcoes;
      const executar = () => {
        if (!tabelas[tabela]) return { data: null, count: null, error: { message: 'relation does not exist' } };
        if (modo === 'insert') {
          const linha = {
            id: crypto.randomUUID(), orgao: 'assembleia_geral', estado: 'rascunho',
            criado_em: '2026-11-27T10:00:00Z', atualizado_em: '2026-11-27T10:00:00Z', ...novo,
          };
          if (linha.hora.length === 5) linha.hora += ':00';
          tabelas[tabela].push(linha);
          return { data: [{ ...linha }], error: null };
        }
        const linhas = tabelas[tabela].filter((l) => filtros.every((f) => f(l)));
        if (opcoes?.head) {
          contagens.push({ tabela, opcoes });
          return { data: null, count: linhas.length, error: null };
        }
        if (modo === 'update') {
          for (const l of linhas) {
            Object.assign(l, novo);
            if (l.hora?.length === 5) l.hora += ':00';
          }
        }
        const ordenadas = [...linhas].sort((a, b) => {
          for (const [c, asc] of ordens) {
            if (a[c] !== b[c]) return (a[c] < b[c] ? -1 : 1) * (asc ? 1 : -1);
          }
          return 0;
        });
        const data = ordenadas.map((l) =>
          tabela === 'membro' ? { ...l, associacao: tabelas.associacao.find((a) => a.id === l.associacao_id) } : { ...l },
        );
        return { data, error: null };
      };
      const um = async () => {
        const r = executar();
        return { data: r.data?.[0] ?? null, error: r.error };
      };
      const q = {
        select: (_c, o) => ((opcoes = o), q),
        insert: (v) => ((modo = 'insert'), (novo = v), q),
        update: (v) => ((modo = 'update'), (novo = v), q),
        eq: (c, v) => (filtros.push((l) => l[c] === v), q),
        in: (c, vs) => (filtros.push((l) => vs.includes(l[c])), q),
        order: (c, o) => (ordens.push([c, o.ascending]), q),
        maybeSingle: um,
        single: um,
        then: (ok, ko) => Promise.resolve(executar()).then(ok, ko),
      };
      return q;
    },
  };
}

const pedir = (metodo, caminho, quem, corpo, modoEntrega = false) => {
  const app = criarApp({ supabase: simulado(), modoEntrega });
  let r = request(app)[metodo](caminho);
  if (quem) r = r.set('Authorization', `Bearer ${tk(quem)}`);
  return corpo === undefined ? r : r.send(corpo);
};
const BASE = '/api/convocatorias';
const listar = (quem, modo) => pedir('get', BASE, quem, undefined, modo);
const ver = (quem, id, modo) => pedir('get', `${BASE}/${id}`, quem, undefined, modo);
const criar = (quem, corpo, modo) => pedir('post', BASE, quem, corpo, modo);
const editar = (quem, id, corpo, modo) => pedir('patch', `${BASE}/${id}`, quem, corpo, modo);
const antecedencia = (quem, corpo, modo) => pedir('put', `${BASE}/antecedencia`, quem, corpo, modo);
const nova = (extra = {}) => ({
  data: '2026-11-07', hora: '20:30', local: 'Sede social',
  ordem_trabalhos: ['Aprovação do relatório', 'Outros assuntos'], ...extra,
});
const guardada = (id) => tabelas.convocatoria.find((c) => c.id === id);
const assoc = (id) => tabelas.associacao.find((a) => a.id === id);

const SEM_PERMISSAO = { estado: 'erro', mensagem: 'Não tem permissão para esta ação.', codigo: 'sem_permissao' };
const INEXISTENTE = { estado: 'erro', mensagem: 'Esta convocatória não existe.', codigo: 'convocatoria_nao_encontrada' };

describe.each([false, true])('convocatórias, modo de entrega %s', (modo) => {
  it.each([
    ['direcao', 'direcao', 'Direção'],
    ['mesa', 'mesa_ag', 'Mesa da AG'],
    ['mesaColab', 'mesa_ag', 'Mesa da AG'],
    ['acumula', 'direcao', 'Direção'],
  ])('%s cria um rascunho', async (quem, perfil, rotulo) => {
    const res = await criar(quem, nova(), modo);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      convocatoria: {
        id: expect.any(String), orgao: 'assembleia_geral', data: '2026-11-07', hora: '20:30', local: 'Sede social',
        ordem_trabalhos: ['Aprovação do relatório', 'Outros assuntos'], estado: 'rascunho', enviar_ate: '2026-10-30',
        criado_por_nome: U[quem].nome, criado_perfil: perfil, criado_perfil_rotulo: rotulo,
        criado_em: expect.any(String), atualizado_em: expect.any(String),
      },
      antecedencia_dias: 8,
      socios_com_voto: 3,
    });
    expect(guardada(res.body.convocatoria.id)).toMatchObject({
      associacao_id: A, criado_por: U[quem].id, criado_perfil: perfil,
    });
  });

  it.each(['direcao', 'mesa'])('%s lista, consulta, edita e altera a antecedência', async (quem) => {
    const lista = await listar(quem, modo);
    expect(lista.status).toBe(200);
    expect(lista.body).toMatchObject({
      antecedencia_dias: 8, socios_com_voto: 3, associacao: { nome: 'Associação A', concelho: 'Sardoal' },
    });
    expect(lista.body.convocatorias.map((c) => c.id)).toEqual([C2, C1]);
    expect(lista.body.convocatorias[0]).toMatchObject({
      hora: '21:00', enviar_ate: '2027-03-23', criado_por_nome: 'Rui Fictício', criado_perfil_rotulo: 'Mesa da AG',
    });
    expect(lista.body.convocatorias[1]).toMatchObject({ criado_por_nome: 'Inês Fictícia', criado_perfil_rotulo: 'Direção' });

    const uma = await ver(quem, C1, modo);
    expect(uma.status).toBe(200);
    expect(uma.body).toMatchObject({
      convocatoria: { id: C1, enviar_ate: '2026-03-12', hora: '21:00' }, antecedencia_dias: 8, socios_com_voto: 3,
    });

    const alterada = await editar(quem, C1, { local: 'Salão' }, modo);
    expect(alterada.status).toBe(200);
    expect(alterada.body).toMatchObject({
      convocatoria: { id: C1, local: 'Salão', enviar_ate: '2026-03-12' }, antecedencia_dias: 8, socios_com_voto: 3,
    });

    const prazo = await antecedencia(quem, { dias: 20 }, modo);
    expect(prazo.status).toBe(200);
    expect(prazo.body).toEqual({ antecedencia_dias: 20 });
    expect(assoc(A).antecedencia_convocatoria_dias).toBe(20);
    expect(assoc(B).antecedencia_convocatoria_dias).toBe(15);
    expect((await ver(quem, C1, modo)).body).toMatchObject({
      convocatoria: { enviar_ate: '2026-02-28' }, antecedencia_dias: 20,
    });
  });

  it.each([
    ['listar', () => listar('colaborador', modo)],
    ['consultar', () => ver('colaborador', C1, modo)],
    ['consultar de outra associação', () => ver('colaborador', C_B, modo)],
    ['criar', () => criar('colaborador', nova(), modo)],
    ['criar com corpo inválido', () => criar('colaborador', {}, modo)],
    ['editar', () => editar('colaborador', C1, { local: 'X' }, modo)],
    ['alterar a antecedência', () => antecedencia('colaborador', { dias: 10 }, modo)],
  ])('Colaborador: 403 ao %s, sem tocar nos dados', async (_nome, fazer) => {
    const antes = structuredClone(tabelas);
    const res = await fazer();
    expect(res.status).toBe(403);
    expect(res.body).toEqual(SEM_PERMISSAO);
    expect(consultadas).toEqual(['membro']);
    expect(tabelas).toEqual(antes);
  });
});

describe('convocatórias: sessão e isolamento', () => {
  it('sem sessão dá 401 em todas as rotas', async () => {
    for (const res of [
      await listar(null),
      await ver(null, C1),
      await criar(null, nova()),
      await editar(null, C1, { local: 'X' }),
      await antecedencia(null, { dias: 10 }),
    ]) {
      expect(res.status).toBe(401);
    }
  });

  it('cada associação vê só as suas convocatórias, votantes e antecedência', async () => {
    const res = await listar('outra');
    expect(res.body.convocatorias.map((c) => c.id)).toEqual([C_B]);
    expect(res.body).toMatchObject({
      antecedencia_dias: 15, socios_com_voto: 1, associacao: { nome: 'Associação B', concelho: null },
    });
  });

  it.each(['direcao', 'mesa'])('%s: convocatória de outra associação dá 404', async (quem) => {
    const antes = structuredClone(tabelas.convocatoria);
    for (const res of [await ver(quem, C_B), await editar(quem, C_B, { local: 'X' })]) {
      expect(res.status).toBe(404);
      expect(res.body).toEqual(INEXISTENTE);
    }
    expect(tabelas.convocatoria).toEqual(antes);
  });

  it.each(['abc', '123', uuid(9999)])('id %s dá 404', async (id) => {
    for (const res of [await ver('direcao', id), await editar('direcao', id, { local: 'X' })]) {
      expect(res.status).toBe(404);
      expect(res.body).toEqual(INEXISTENTE);
    }
  });

  it('X-Associacao-Id de uma associação a que não pertence dá 403', async () => {
    const res = await antecedencia('direcao', { dias: 30 }).set('X-Associacao-Id', B);
    expect(res.status).toBe(403);
    expect(res.body.codigo).toBe('associacao_invalida');
    expect(assoc(B).antecedencia_convocatoria_dias).toBe(15);
  });

  it('ignora associação, autor, perfil, estado e id vindos do cliente', async () => {
    const intrusos = {
      associacao_id: B, criado_por: U.outra.id, criado_perfil: 'direcao', estado: 'enviada', id: C_B,
    };
    const res = await criar('mesa', nova(intrusos));
    expect(res.status).toBe(201);
    const { id } = res.body.convocatoria;
    expect(id).not.toBe(C_B);
    expect(guardada(id)).toMatchObject({ associacao_id: A, criado_por: U.mesa.id, criado_perfil: 'mesa_ag', estado: 'rascunho' });

    expect((await editar('mesa', C1, { ...intrusos, local: 'Y' })).status).toBe(200);
    expect(guardada(C1)).toMatchObject({
      associacao_id: A, criado_por: U.direcao.id, criado_perfil: 'direcao', estado: 'rascunho', local: 'Y',
    });

    const so = await editar('mesa', C1, intrusos);
    expect(so.status).toBe(400);
    expect(so.body.codigo).toBe('pedido_invalido');

    await antecedencia('mesa', { dias: 12, associacao_id: B, id: B });
    expect(assoc(A).antecedencia_convocatoria_dias).toBe(12);
    expect(assoc(B).antecedencia_convocatoria_dias).toBe(15);
  });
});

describe('convocatórias: validação', () => {
  const pontos = (n) => Array.from({ length: n }, (_, i) => `Ponto ${i + 1}`);
  const INVALIDOS = [
    ['orgao', 'direcao'], ['orgao', null],
    ['data', undefined], ['data', ''], ['data', '2026-02-30'], ['data', '07/11/2026'], ['data', '1999-12-31'],
    ['data', '2101-01-01'], ['data', 20261107],
    ['hora', undefined], ['hora', ''], ['hora', '24:00'], ['hora', '23:60'], ['hora', '9:00'], ['hora', '21:00:00'],
    ['hora', 2100],
    ['local', undefined], ['local', ''], ['local', '   '], ['local', 5], ['local', 'a'.repeat(201)],
    ['ordem_trabalhos', undefined], ['ordem_trabalhos', []], ['ordem_trabalhos', 'Contas'],
    ['ordem_trabalhos', ['Contas', '  ']], ['ordem_trabalhos', ['Contas', 5]], ['ordem_trabalhos', [['Contas']]],
    ['ordem_trabalhos', ['a'.repeat(301)]], ['ordem_trabalhos', pontos(31)],
  ];

  it.each(INVALIDOS)('criar: %s = %j dá 400 no campo', async (campo, valor) => {
    const res = await criar('direcao', { ...nova(), [campo]: valor });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ estado: 'erro', codigo: 'dados_invalidos' });
    expect(Object.keys(res.body.campos)).toEqual([campo]);
    expect(tabelas.convocatoria).toHaveLength(3);
  });

  it.each(INVALIDOS.filter(([, v]) => v !== undefined))('editar: %s = %j dá 400 no campo', async (campo, valor) => {
    const antes = { ...guardada(C1) };
    const res = await editar('mesa', C1, { [campo]: valor });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.campos)).toEqual([campo]);
    expect(guardada(C1)).toEqual(antes);
  });

  it('corpo vazio ao criar assinala os quatro campos obrigatórios', async () => {
    const res = await criar('direcao', {});
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.campos)).toEqual(['data', 'hora', 'local', 'ordem_trabalhos']);
  });

  it('aceita os limites e tira os espaços nas pontas', async () => {
    const ordem = [...pontos(29), ` ${'b'.repeat(300)} `];
    const res = await criar('direcao', nova({
      orgao: 'assembleia_geral', hora: '00:00', local: `  ${'a'.repeat(200)}  `, ordem_trabalhos: ordem,
    }));
    expect(res.status).toBe(201);
    expect(res.body.convocatoria.local).toBe('a'.repeat(200));
    expect(res.body.convocatoria.ordem_trabalhos[29]).toBe('b'.repeat(300));
    expect(res.body.convocatoria.hora).toBe('00:00');
    expect((await editar('direcao', C1, { hora: '23:59' })).body.convocatoria.hora).toBe('23:59');
  });

  it.each(['2000-01-01', '2100-12-31', '2020-05-05'])('aceita a data %s (mesmo passada)', async (data) => {
    expect((await criar('direcao', nova({ data }))).status).toBe(201);
  });

  it('PATCH altera só o campo enviado', async () => {
    const antes = { ...guardada(C1) };
    const res = await editar('direcao', C1, { data: '2027-01-03' });
    expect(res.status).toBe(200);
    expect(res.body.convocatoria.enviar_ate).toBe('2026-12-26');
    expect(guardada(C1)).toEqual({ ...antes, data: '2027-01-03' });
  });

  it('PATCH sem nada para alterar, corpo em lista ou JSON mal formado dá 400', async () => {
    for (const corpo of ['{}', '[]', '{mau', '{"orgao":"assembleia_geral"}']) {
      const res = await pedir('patch', `${BASE}/${C1}`, 'direcao').set('Content-Type', 'application/json').send(corpo);
      expect(res.status).toBe(400);
      expect(res.body.estado).toBe('erro');
    }
  });

  it('POST e PUT com corpo em lista dão 400', async () => {
    for (const res of [await criar('direcao', []), await antecedencia('direcao', [8])]) {
      expect(res.status).toBe(400);
      expect(res.body.codigo).toBe('pedido_invalido');
    }
  });
});

describe('antecedência dos estatutos', () => {
  it.each([0, 61, -1, 1.5, '8', null, undefined, true, [8]])('recusa %j', async (dias) => {
    const res = await antecedencia('direcao', { dias });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      estado: 'erro', mensagem: 'Corrija os campos assinalados.', codigo: 'dados_invalidos',
      campos: { dias: 'Indique um número inteiro de dias entre 1 e 60.' },
    });
    expect(assoc(A).antecedencia_convocatoria_dias).toBe(8);
  });

  it.each([1, 60])('aceita %i', async (dias) => {
    const res = await antecedencia('mesa', { dias });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ antecedencia_dias: dias });
    expect(assoc(A).antecedencia_convocatoria_dias).toBe(dias);
  });
});

describe('enviar até e sócios com direito a voto', () => {
  it.each([
    ['2026-11-07', 8, '2026-10-30'],
    ['2027-01-05', 8, '2026-12-28'],
    ['2027-03-01', 1, '2027-02-28'],
    ['2028-03-01', 1, '2028-02-29'],
    ['2026-03-30', 2, '2026-03-28'], // mudança da hora
    ['2026-10-26', 2, '2026-10-24'],
    ['2027-03-31', 60, '2027-01-30'],
  ])('AG a %s com %i dias: enviar até %s', (data, dias, esperado) => {
    expect(enviarAte(data, dias)).toBe(esperado);
  });

  it('conta na vista, sem trazer linhas, no momento de cada pedido', async () => {
    expect((await ver('direcao', C1)).body.socios_com_voto).toBe(3);
    expect(contagens).toEqual([{ tabela: 'socio_com_voto', opcoes: { count: 'exact', head: true } }]);
    tabelas.socio_com_voto = tabelas.socio_com_voto.filter((s) => s.associacao_id === B);
    expect((await ver('direcao', C1)).body.socios_com_voto).toBe(0);
    expect(guardada(C1)).not.toHaveProperty('socios_com_voto');
    expect(guardada(C1)).not.toHaveProperty('enviar_ate');
  });

  it('lista vazia traz a antecedência, os votantes e a associação', async () => {
    tabelas.convocatoria = [];
    const res = await listar('mesa');
    expect(res.body).toEqual({
      convocatorias: [], antecedencia_dias: 8, socios_com_voto: 3,
      associacao: { nome: 'Associação A', concelho: 'Sardoal' },
    });
    expect(consultadas).not.toContain('utilizador');
  });

  it('erro da base de dados dá 500 sem detalhes internos', async () => {
    delete tabelas.socio_com_voto;
    const res = await listar('direcao');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ estado: 'erro', mensagem: 'Ocorreu um erro inesperado. Tente novamente.' });
  });
});
