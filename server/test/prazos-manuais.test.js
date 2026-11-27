import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { correrAlertas } from '../src/alertas.js';

const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const A = uuid(1001);
const B = uuid(1002);
const HOJE = '2026-11-27';
const em = (dias) => new Date(Date.parse(HOJE) + dias * 86400000).toISOString().slice(0, 10);
const U = {
  direcao: { id: uuid(11), email: 'direcao@ficticio.pt', nome: 'Inês Fictícia' },
  mesa: { id: uuid(12), email: 'mesa@ficticio.pt', nome: 'Rui Fictício' },
  colaborador: { id: uuid(13), email: 'colab@ficticio.pt', nome: 'Marta Fictícia' },
  acumula: { id: uuid(14), email: 'acumula@ficticio.pt', nome: 'Alda Fictícia' }, // Direção + Mesa da AG
  mesaColab: { id: uuid(15), email: 'mesacolab@ficticio.pt', nome: 'Duarte Fictício' }, // Mesa + Colaborador
  outra: { id: uuid(16), email: 'outra@ficticio.pt', nome: 'Carla Fictícia' }, // Direção + Mesa de B
};
const tk = (k) => `token-${k}`;
const P_AG = uuid(2001);
const P_LEGAL = uuid(2002);
const P_B_AG = uuid(2003);
const P_B_LEGAL = uuid(2004);

let tabelas;
let consultadas;
let enviados;
let falhaPara;
let enviarEmail;
let antesDeEscrever;

const prazo = (id, associacao_id, area, data, quem, perfil) => ({
  id, associacao_id, descricao: `Prazo ${area} ${id.slice(-4)}`, data, area,
  criado_por: quem.id, criado_perfil: perfil,
  criado_em: '2026-11-01T10:00:00Z', atualizado_em: '2026-11-01T10:00:00Z',
});

beforeEach(() => {
  const m = (u, associacao_id, perfis) => ({ utilizador_id: U[u].id, associacao_id, perfis });
  tabelas = {
    associacao: [
      { id: A, nome: 'Associação A' },
      { id: B, nome: 'Associação B' },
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
    evento: [],
    tarefa_checklist: [],
    documento: [],
    prazo_documento: [],
    alerta_enviado: [],
    alerta_prazo_documento_enviado: [],
    prazo_manual: [
      prazo(P_AG, A, 'ag', em(15), U.direcao, 'direcao'),
      prazo(P_LEGAL, A, 'legal', em(30), U.direcao, 'direcao'),
      prazo(P_B_AG, B, 'ag', em(60), U.outra, 'direcao'),
      prazo(P_B_LEGAL, B, 'legal', em(61), U.outra, 'direcao'),
    ],
    alerta_prazo_manual_enviado: [],
  };
  consultadas = [];
  enviados = [];
  falhaPara = null;
  antesDeEscrever = null;
  enviarEmail = vi.fn(async (msg) => {
    if (msg.para === falhaPara) throw new Error('rede');
    enviados.push(msg);
  });
});

const embutir = (tabela, l) => {
  if (tabela !== 'membro') return { ...l };
  return {
    ...l,
    utilizador: tabelas.utilizador.find((u) => u.id === l.utilizador_id),
    associacao: tabelas.associacao.find((a) => a.id === l.associacao_id),
  };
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
      let modo = 'select';
      let novo;
      let conflito;
      const executar = () => {
        if (modo !== 'select') antesDeEscrever?.();
        if (modo === 'insert') {
          const linha = { id: crypto.randomUUID(), ...novo };
          tabelas[tabela].push(linha);
          return { data: [{ ...linha }], error: null };
        }
        if (modo === 'upsert') {
          if (tabelas[tabela].some((x) => conflito.every((c) => x[c] === novo[c]))) return { data: [], error: null };
          tabelas[tabela].push({ id: crypto.randomUUID(), ...novo });
          return { data: [{ id: 'novo' }], error: null };
        }
        const linhas = tabelas[tabela].filter((l) => filtros.every((f) => f(l)));
        if (modo === 'update') for (const l of linhas) Object.assign(l, novo);
        if (modo === 'delete') tabelas[tabela] = tabelas[tabela].filter((l) => !linhas.includes(l));
        return { data: linhas.map((l) => embutir(tabela, l)), error: null };
      };
      const um = async () => ({ data: executar().data[0] ?? null, error: null });
      const q = {
        select: () => q,
        insert: (v) => ((modo = 'insert'), (novo = v), q),
        update: (v) => ((modo = 'update'), (novo = v), q),
        upsert: (v, op) => ((modo = 'upsert'), (novo = v), (conflito = op.onConflict.split(',')), q),
        delete: () => ((modo = 'delete'), q),
        eq: (c, v) => (filtros.push((l) => l[c] === v), q),
        in: (c, vs) => (filtros.push((l) => vs.includes(l[c])), q),
        match: (o) => (filtros.push((l) => Object.entries(o).every(([c, v]) => l[c] === v)), q),
        maybeSingle: um,
        single: um,
        then: (ok, ko) => Promise.resolve(executar()).then(ok, ko),
      };
      return q;
    },
  };
}

const pedir = (metodo, caminho, quem, corpo, modoEntrega = false) => {
  const app = criarApp({ supabase: simulado(), enviarEmail, hoje: () => HOJE, modoEntrega });
  let r = request(app)[metodo](caminho);
  if (quem) r = r.set('Authorization', `Bearer ${tk(quem)}`);
  return corpo === undefined ? r : r.send(corpo);
};
const criar = (quem, corpo, modo) => pedir('post', '/api/prazos', quem, corpo, modo);
const editar = (quem, id, corpo, modo) => pedir('patch', `/api/prazos/${id}`, quem, corpo, modo);
const apagar = (quem, id, modo) => pedir('delete', `/api/prazos/${id}`, quem, undefined, modo);
const novo = (area, extra = {}) => ({ descricao: 'Entregar relatório', data: em(40), area, ...extra });
const guardado = (id) => tabelas.prazo_manual.find((p) => p.id === id);

const SEM_PERMISSAO = { estado: 'erro', mensagem: 'Não tem permissão para esta ação.', codigo: 'sem_permissao' };
const INEXISTENTE = { estado: 'erro', mensagem: 'Este prazo não existe.', codigo: 'prazo_nao_encontrado' };

describe('prazos à mão: Direção', () => {
  it.each(['ag', 'legal'])('cria um prazo %s, com autor e perfil', async (area) => {
    const res = await criar('direcao', novo(area, { descricao: '  Entregar relatório  ' }));
    expect(res.status).toBe(201);
    expect(res.body.prazo).toMatchObject({
      descricao: 'Entregar relatório', data: em(40), area,
      criado_por_nome: 'Inês Fictícia', criado_perfil: 'direcao', criado_perfil_rotulo: 'Direção',
    });
    expect(guardado(res.body.prazo.id)).toMatchObject({
      associacao_id: A, criado_por: U.direcao.id, criado_perfil: 'direcao',
    });
  });

  it.each([['ag', P_AG], ['legal', P_LEGAL]])('edita um prazo %s', async (_area, id) => {
    const res = await editar('direcao', id, { descricao: 'Nova', data: em(90) });
    expect(res.status).toBe(200);
    expect(res.body.prazo).toMatchObject({ id, descricao: 'Nova', data: em(90) });
    expect(guardado(id)).toMatchObject({ descricao: 'Nova', data: em(90) });
  });

  it.each([[P_AG, 'legal'], [P_LEGAL, 'ag']])('muda a área do prazo %s para %s', async (id, area) => {
    expect((await editar('direcao', id, { area })).status).toBe(200);
    expect(guardado(id).area).toBe(area);
  });

  it.each([['ag', P_AG], ['legal', P_LEGAL]])('apaga um prazo %s', async (_area, id) => {
    const res = await apagar('direcao', id);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ estado: 'ok', prazo_id: id });
    expect(guardado(id)).toBeUndefined();
    expect(tabelas.prazo_manual).toHaveLength(3);
  });

  it('quem acumula Direção e Mesa da AG cria como Direção, nas duas áreas', async () => {
    for (const area of ['ag', 'legal']) {
      const res = await criar('acumula', novo(area));
      expect(res.status).toBe(201);
      expect(res.body.prazo.criado_perfil).toBe('direcao');
    }
  });
});

describe('prazos à mão: Mesa da AG', () => {
  it.each(['mesa', 'mesaColab'])('%s cria um prazo AG', async (quem) => {
    const res = await criar(quem, novo('ag'));
    expect(res.status).toBe(201);
    expect(res.body.prazo).toMatchObject({ area: 'ag', criado_perfil: 'mesa_ag', criado_perfil_rotulo: 'Mesa da AG' });
    expect(guardado(res.body.prazo.id).criado_por).toBe(U[quem].id);
  });

  it('edita um prazo AG criado pela Direção, sem mudar o autor', async () => {
    const res = await editar('mesa', P_AG, { descricao: 'Convocar' });
    expect(res.status).toBe(200);
    expect(guardado(P_AG)).toMatchObject({ descricao: 'Convocar', criado_por: U.direcao.id, criado_perfil: 'direcao' });
  });

  it('apaga um prazo AG criado pela Direção', async () => {
    expect((await apagar('mesa', P_AG)).status).toBe(200);
    expect(guardado(P_AG)).toBeUndefined();
  });

  it('403 ao criar um prazo legal, mesmo com outros campos inválidos', async () => {
    for (const corpo of [novo('legal'), { area: 'legal' }]) {
      const res = await criar('mesa', corpo);
      expect(res.status).toBe(403);
      expect(res.body).toEqual(SEM_PERMISSAO);
    }
    expect(tabelas.prazo_manual).toHaveLength(4);
  });

  it('403 ao editar um prazo legal, mesmo ao mudá-lo para AG', async () => {
    const antes = { ...guardado(P_LEGAL) };
    for (const corpo of [{ descricao: 'X' }, { area: 'ag' }, {}]) {
      const res = await editar('mesa', P_LEGAL, corpo);
      expect(res.status).toBe(403);
      expect(res.body).toEqual(SEM_PERMISSAO);
    }
    expect(guardado(P_LEGAL)).toEqual(antes);
  });

  it('403 ao apagar um prazo legal', async () => {
    const res = await apagar('mesa', P_LEGAL);
    expect(res.status).toBe(403);
    expect(res.body).toEqual(SEM_PERMISSAO);
    expect(guardado(P_LEGAL)).toBeDefined();
  });

  it('403 ao mudar a área de um prazo AG para legal', async () => {
    const res = await editar('mesa', P_AG, { area: 'legal', descricao: 'X' });
    expect(res.status).toBe(403);
    expect(res.body).toEqual(SEM_PERMISSAO);
    expect(guardado(P_AG)).toMatchObject({ area: 'ag', descricao: 'Prazo ag 2001' });
  });

  it.each(['patch', 'delete'])('se a área mudar para legal entre a leitura e a escrita, %s não altera', async (metodo) => {
    antesDeEscrever = () => (guardado(P_AG).area = 'legal');
    const res = await pedir(metodo, `/api/prazos/${P_AG}`, 'mesa', metodo === 'patch' ? { descricao: 'X' } : undefined);
    expect(res.status).toBe(404);
    expect(guardado(P_AG).descricao).toBe('Prazo ag 2001');
  });
});

describe('prazos à mão: Colaborador e sessão', () => {
  const PEDIDOS = [
    ['criar AG', () => criar('colaborador', novo('ag'))],
    ['criar legal', () => criar('colaborador', novo('legal'))],
    ['criar com corpo inválido', () => criar('colaborador', {})],
    ['editar AG', () => editar('colaborador', P_AG, { descricao: 'X' })],
    ['editar legal', () => editar('colaborador', P_LEGAL, { descricao: 'X' })],
    ['editar id mal formado', () => editar('colaborador', 'abc', {})],
    ['apagar AG', () => apagar('colaborador', P_AG)],
    ['apagar legal', () => apagar('colaborador', P_LEGAL)],
    ['apagar de outra associação', () => apagar('colaborador', P_B_AG)],
  ];

  it.each(PEDIDOS)('Colaborador: 403 ao %s, sem tocar nos prazos', async (_nome, fazer) => {
    const antes = structuredClone(tabelas.prazo_manual);
    const res = await fazer();
    expect(res.status).toBe(403);
    expect(res.body).toEqual(SEM_PERMISSAO);
    expect(consultadas).not.toContain('prazo_manual');
    expect(tabelas.prazo_manual).toEqual(antes);
  });

  it('sem sessão dá 401 em todas as operações', async () => {
    expect((await criar(null, novo('ag'))).status).toBe(401);
    expect((await editar(null, P_AG, { descricao: 'X' })).status).toBe(401);
    expect((await apagar(null, P_AG)).status).toBe(401);
  });

  it('X-Associacao-Id de uma associação a que não pertence dá 403', async () => {
    const res = await apagar('direcao', P_B_AG).set('X-Associacao-Id', B);
    expect(res.status).toBe(403);
    expect(res.body.codigo).toBe('associacao_invalida');
    expect(guardado(P_B_AG)).toBeDefined();
  });
});

describe('prazos à mão: isolamento e ids', () => {
  it.each(['direcao', 'mesa'])('%s: prazo de outra associação dá 404 (qualquer área)', async (quem) => {
    const antes = structuredClone(tabelas.prazo_manual);
    for (const id of [P_B_AG, P_B_LEGAL]) {
      for (const res of [await editar(quem, id, { descricao: 'X' }), await apagar(quem, id)]) {
        expect(res.status).toBe(404);
        expect(res.body).toEqual(INEXISTENTE);
      }
    }
    expect(tabelas.prazo_manual).toEqual(antes);
  });

  it.each(['abc', '123', uuid(9999)])('id %s dá 404', async (id) => {
    for (const res of [await editar('direcao', id, { descricao: 'X' }), await apagar('direcao', id)]) {
      expect(res.status).toBe(404);
      expect(res.body).toEqual(INEXISTENTE);
    }
  });

  it('ignora associação, autor, perfil e id vindos do cliente', async () => {
    const intrusos = { associacao_id: B, criado_por: U.outra.id, criado_perfil: 'direcao', id: P_B_AG };
    const res = await criar('mesa', novo('ag', intrusos));
    expect(res.status).toBe(201);
    expect(res.body.prazo.id).not.toBe(P_B_AG);
    expect(guardado(res.body.prazo.id)).toMatchObject({ associacao_id: A, criado_por: U.mesa.id, criado_perfil: 'mesa_ag' });

    expect((await editar('mesa', P_AG, { ...intrusos, descricao: 'Y' })).status).toBe(200);
    expect(guardado(P_AG)).toMatchObject({ associacao_id: A, criado_por: U.direcao.id, criado_perfil: 'direcao' });

    const so = await editar('mesa', P_AG, intrusos);
    expect(so.status).toBe(400);
    expect(so.body.codigo).toBe('pedido_invalido');
  });
});

describe('prazos à mão: validação', () => {
  const INVALIDOS = [
    ['descricao', undefined], ['descricao', ''], ['descricao', '   '], ['descricao', 5], ['descricao', 'a'.repeat(201)],
    ['data', undefined], ['data', ''], ['data', '2026-02-30'], ['data', '27/11/2026'], ['data', '0000-01-01'], ['data', 20261127],
    ['data', '0026-11-27'], ['data', '1999-12-31'], ['data', '2101-01-01'],
    ['area', undefined], ['area', 'AG'], ['area', 'outra'],
  ];

  it.each(INVALIDOS)('criar: %s = %j dá 400 no campo', async (campo, valor) => {
    const res = await criar('direcao', { ...novo('ag'), [campo]: valor });
    expect(res.status).toBe(400);
    expect(res.body.codigo).toBe('dados_invalidos');
    expect(Object.keys(res.body.campos)).toEqual([campo]);
    expect(tabelas.prazo_manual).toHaveLength(4);
  });

  it.each(INVALIDOS.filter(([, v]) => v !== undefined))('editar: %s = %j dá 400 no campo', async (campo, valor) => {
    const antes = { ...guardado(P_AG) };
    const res = await editar('direcao', P_AG, { [campo]: valor });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.campos)).toEqual([campo]);
    expect(guardado(P_AG)).toEqual(antes);
  });

  it('aceita 200 carateres e datas passadas', async () => {
    const res = await criar('direcao', { descricao: 'a'.repeat(200), data: '2020-01-31', area: 'legal' });
    expect(res.status).toBe(201);
  });

  it('PATCH altera só o campo enviado', async () => {
    const antes = { ...guardado(P_AG) };
    expect((await editar('direcao', P_AG, { data: em(3) })).status).toBe(200);
    expect(guardado(P_AG)).toEqual({ ...antes, data: em(3) });
  });

  it('PATCH sem campos, corpo em lista ou JSON mal formado dá 400', async () => {
    for (const corpo of [{}, [], '{mau']) {
      const res = await pedir('patch', `/api/prazos/${P_AG}`, 'direcao')
        .set('Content-Type', 'application/json')
        .send(typeof corpo === 'string' ? corpo : JSON.stringify(corpo));
      expect(res.status).toBe(400);
      expect(res.body.estado).toBe('erro');
    }
  });

  it('erro da base de dados dá 500 sem detalhes internos', async () => {
    delete tabelas.prazo_manual;
    const res = await apagar('direcao', P_AG);
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ estado: 'erro', mensagem: 'Ocorreu um erro inesperado. Tente novamente.' });
  });
});

describe('calendário com prazos à mão', () => {
  const ver = async (quem, qs = '', modo = false) =>
    (await pedir('get', `/api/calendario${qs}`, quem, undefined, modo)).body.itens;

  describe.each([false, true])('modo de entrega %s', (modo) => {
    it.each(['direcao', 'acumula'])('%s vê as duas áreas, só da sua associação', async (quem) => {
      expect((await ver(quem, '', modo)).map((i) => i.id)).toEqual([P_AG, P_LEGAL]);
    });

    it.each(['mesa', 'mesaColab'])('%s vê só os da AG', async (quem) => {
      const itens = await ver(quem, '', modo);
      expect(itens.map((i) => i.id)).toEqual([P_AG]);
      expect(itens[0].pode_editar).toBe(true);
    });

    it('o Colaborador não vê nenhum e a tabela não é consultada', async () => {
      expect(await ver('colaborador', '', modo)).toEqual([]);
      expect(consultadas).not.toContain('prazo_manual');
    });
  });

  it('o item traz todos os campos', async () => {
    const [item] = await ver('direcao');
    expect(item).toEqual({
      tipo: 'manual', id: P_AG, titulo: 'Prazo ag 2001', data: em(15), urgencia: 'proximo', dias: 15, area: 'ag',
      criado_por_nome: 'Inês Fictícia', criado_perfil: 'direcao', criado_perfil_rotulo: 'Direção', pode_editar: true,
    });
  });

  it('respeita de e ate', async () => {
    expect((await ver('direcao', `?de=${em(16)}`)).map((i) => i.id)).toEqual([P_LEGAL]);
    expect((await ver('direcao', `?ate=${em(15)}`)).map((i) => i.id)).toEqual([P_AG]);
  });
});

describe('alertas dos prazos à mão', () => {
  const correr = (hoje = HOJE, modoEntrega = false) =>
    correrAlertas({ supabase: simulado(), enviarEmail, urlCliente: 'https://app.ficticio.pt/', hoje, modoEntrega });
  const so = (area, data) => {
    tabelas.prazo_manual = [prazo(P_AG, A, area, data, U.direcao, 'direcao')];
  };
  const para = () => enviados.map((e) => e.para).sort();
  const ZERO = { enviados: 0, ignorados: 0, falhas: 0, reservasPorLimpar: 0 };
  const DESTINOS = {
    ag: [U.acumula.email, U.mesa.email, U.mesaColab.email].sort(),
    legal: [U.acumula.email, U.direcao.email].sort(),
  };

  describe.each(['ag', 'legal'])('área %s', (area) => {
    it.each([30, 15, 7])('envia a %i dias aos destinatários certos', async (n) => {
      so(area, em(n));
      expect(await correr()).toEqual({ ...ZERO, enviados: DESTINOS[area].length });
      expect(para()).toEqual(DESTINOS[area]);
      expect(tabelas.alerta_prazo_manual_enviado).toHaveLength(DESTINOS[area].length);
      for (const r of tabelas.alerta_prazo_manual_enviado) {
        expect(r).toMatchObject({ associacao_id: A, prazo_manual_id: P_AG, antecedencia_dias: n, data_prazo: em(n) });
      }
    });
  });

  it.each([31, 29, 14, 8, 6, 0, -7])('não envia a %i dias', async (n) => {
    so('ag', em(n));
    expect(await correr()).toEqual(ZERO);
    expect(enviarEmail).not.toHaveBeenCalled();
  });

  it('correr duas vezes no mesmo dia não repete emails', async () => {
    so('ag', em(15));
    await correr();
    expect(await correr()).toEqual({ ...ZERO, ignorados: 3 });
    expect(enviarEmail).toHaveBeenCalledTimes(3);
  });

  it('com a data simulada, envia aos 30, 15 e 7 dias uma só vez cada', async () => {
    so('legal', em(30));
    for (const dia of [0, 15, 23]) {
      await correr(em(dia));
      await correr(em(dia));
    }
    expect(enviarEmail).toHaveBeenCalledTimes(6);
    expect(tabelas.alerta_prazo_manual_enviado.map((r) => r.antecedencia_dias)).toEqual([30, 30, 15, 15, 7, 7]);
  });

  it('mudar a data volta a avisar para a nova data, uma só vez', async () => {
    so('legal', em(15));
    await correr();
    expect((await editar('direcao', P_AG, { data: em(16) })).status).toBe(200);
    expect(await correr(em(1))).toEqual({ ...ZERO, enviados: 2 });
    expect(await correr(em(1))).toEqual({ ...ZERO, ignorados: 2 });
    expect(tabelas.alerta_prazo_manual_enviado.map((r) => r.data_prazo)).toEqual([em(15), em(15), em(16), em(16)]);
  });

  it('envio falhado liberta só a reserva dessa data e é repetido', async () => {
    so('legal', em(15));
    const antiga = {
      associacao_id: A, prazo_manual_id: P_AG, utilizador_id: U.direcao.id, antecedencia_dias: 15, data_prazo: em(1),
    };
    tabelas.alerta_prazo_manual_enviado.push(antiga);
    falhaPara = U.direcao.email;
    expect(await correr()).toEqual({ ...ZERO, enviados: 1, falhas: 1 });
    const daDirecao = () => tabelas.alerta_prazo_manual_enviado.filter((r) => r.utilizador_id === U.direcao.id);
    expect(daDirecao()).toEqual([antiga]);
    falhaPara = null;
    expect(await correr()).toEqual({ ...ZERO, enviados: 1, ignorados: 1 });
    expect(daDirecao()).toHaveLength(2);
  });

  it('cada associação só alerta os seus membros', async () => {
    tabelas.prazo_manual = [prazo(P_B_LEGAL, B, 'legal', em(7), U.outra, 'direcao')];
    await correr();
    expect(para()).toEqual([U.outra.email]);
  });

  it('corre em modo de entrega', async () => {
    so('ag', em(7));
    expect(await correr(HOJE, true)).toEqual({ ...ZERO, enviados: 3 });
  });

  it.each([
    ['ag', 'Assembleia Geral', 'Mesa da AG', U.mesa],
    ['legal', 'Prazo legal', 'Direção', U.direcao],
  ])('email da área %s', async (area, rotulo, perfil, quem) => {
    so(area, em(15));
    tabelas.prazo_manual[0].descricao = 'Aprovar <contas> & "orçamento"';
    await correr();
    const e = enviados.find((x) => x.para === quem.email);
    expect(e.assunto).toBe('Faltam 15 dias: Aprovar <contas> & "orçamento"');
    for (const c of [e.texto, e.html]) {
      expect(c).toContain('12 dez 2026');
      expect(c.toLowerCase()).toContain('faltam 15 dias');
      expect(c).toContain(rotulo);
      expect(c).toContain(`perfil ${perfil} na associação Associação A`);
      expect(c).toContain('https://app.ficticio.pt/calendario');
      expect(c.toLowerCase()).not.toContain('documento');
    }
    expect(e.texto).toContain(`Olá ${quem.nome.split(' ')[0]},`);
    expect(e.html).toContain('Aprovar &lt;contas&gt; &amp; &quot;orçamento&quot;');
    expect(e.html).not.toContain('<contas>');
    expect(e.html).toContain('href="https://app.ficticio.pt/calendario"');
  });
});
