import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { criarApp } from '../src/app.js';

const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const A = uuid(1001); // associação A
const B = uuid(1002); // associação B
const SARDOAL = uuid(2001);
const OUTRO = uuid(2002);

const U = {
  ines: { id: uuid(11), email: 'ines@exemplo.pt' }, // Direção A
  marta: { id: uuid(12), email: 'marta@exemplo.pt' }, // Colaborador A
  mesa: { id: uuid(13), email: 'mesa@exemplo.pt' }, // Mesa da AG A
  carla: { id: uuid(14), email: 'carla@exemplo.pt' }, // Direção B
};
const tk = (k) => `token-${k}`;

const CAT = {
  igac: { nome: 'IGAC', ordem: 2 },
  spa: { nome: 'SPA', ordem: 3 },
  pass: { nome: 'Audiogest', ordem: 4 },
  seg: { nome: 'Seguradora', ordem: 5 },
  cam: { nome: 'Câmara municipal', ordem: 1 },
};
const FESTA = ['festa_baile_musica'];
const base = {
  concelho_id: null, antecedencia_valor: null, antecedencia_tipo: null, fonte: 'Fonte fictícia',
  data_verificacao: null, a_verificar: true, tipos_evento: null, condicao_inclui: {}, enquadramento_ambiguo: false,
  quem_perguntar: null, observacoes: null,
};
let seq = 0;
const r = (cat, extra) => ({ ...base, id: uuid(3000 + ++seq), categoria: cat, ...extra });
const REGRAS = [
  r(CAT.igac, { tarefa: 'Registo de promotor ocasional', tipos_evento: FESTA, fonte: null, enquadramento_ambiguo: true, quem_perguntar: 'IGAC', ordem: 10 }),
  r(CAT.spa, { tarefa: 'Licença de direitos de autor', antecedencia_valor: 7, antecedencia_tipo: 'corridos', tipos_evento: FESTA, ordem: 20 }),
  r(CAT.pass, { tarefa: 'Licença de direitos conexos', antecedencia_valor: 7, antecedencia_tipo: 'corridos', tipos_evento: FESTA, condicao_inclui: { musica_gravada: true }, ordem: 30 }),
  r(CAT.seg, { tarefa: 'Seguro de responsabilidade civil', antecedencia_valor: 15, antecedencia_tipo: 'corridos', ordem: 40 }),
  r(CAT.seg, { tarefa: 'Seguro de acidentes pessoais', ordem: 50 }),
  r(CAT.cam, { concelho_id: SARDOAL, tarefa: 'Pedido de cedência do Mercado Municipal', condicao_inclui: { espaco_municipal: true }, ordem: 10 }),
  r(CAT.cam, { concelho_id: SARDOAL, tarefa: 'Licença especial de ruído', antecedencia_valor: 15, antecedencia_tipo: 'corridos', tipos_evento: FESTA, ordem: 20 }),
  r(CAT.cam, { concelho_id: SARDOAL, tarefa: 'Licença de divertimento público', antecedencia_valor: 15, antecedencia_tipo: 'corridos', tipos_evento: FESTA, enquadramento_ambiguo: true, quem_perguntar: 'Serviços da câmara', ordem: 30 }),
  r(CAT.cam, { concelho_id: SARDOAL, tarefa: 'Comunicação da venda de bebidas', condicao_inclui: { venda_bebidas: true }, ordem: 40 }),
  r(CAT.cam, { concelho_id: SARDOAL, tarefa: 'Confirmar bombeiros ou GNR', ordem: 50 }),
  r(CAT.cam, { tarefa: 'Confirmar enquadramento', tipos_evento: ['concerto', 'feira', 'atividade_desportiva', 'outro'], fonte: null, enquadramento_ambiguo: true, quem_perguntar: 'Câmara', ordem: 60 }),
];
const FERIADOS = ['2026-10-05', '2026-11-01', '2026-12-01'].map((data) => ({ data, nome: 'Feriado', ambito: 'nacional' }));

const FESTA_CORPO = {
  tipo: 'festa_baile_musica',
  nome: 'Festa com 3 DJs',
  local: 'Mercado Municipal',
  concelho_id: SARDOAL,
  inicio: '2026-10-31',
  fim: '2026-11-01',
  hora_inicio: '22:00',
  hora_fim: '04:00',
  lotacao: 300,
  inclui: { musica_gravada: true, musica_ao_vivo: false, venda_bebidas: true, espaco_municipal: true },
};

let tabelas;

function reiniciar() {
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
    concelho: [
      { id: SARDOAL, nome: 'Sardoal', distrito: 'Santarém' },
      { id: OUTRO, nome: 'Concelho de teste', distrito: 'Distrito de teste' },
    ],
    regra_licenciamento: REGRAS,
    feriado: FERIADOS,
    utilizador: [
      { id: U.ines.id, nome: 'Inês Costa' },
      { id: U.marta.id, nome: 'Marta Sousa' },
    ],
    evento: [],
    tarefa_checklist: [],
  };
}


function embutir(tabela, l) {
  if (tabela === 'membro') return { ...l, associacao: tabelas.associacao.find((x) => x.id === l.associacao_id) };
  if (tabela === 'evento') return { ...l, concelho: tabelas.concelho.find((x) => x.id === l.concelho_id) };
  if (tabela === 'regra_licenciamento') return { ...l, categoria: l.categoria };
  if (tabela === 'tarefa_checklist') {
    const reg = tabelas.regra_licenciamento.find((x) => x.id === l.regra_id);
    return { ...l, regra: { categoria: reg?.categoria } };
  }
  return l;
}

/** Port em JS do que faz public.guardar_evento (a SQL é testada em eventos-rpc.test.js). */
function rpcGuardarEvento(a) {
  const d = a.p_dados;
  let ev;
  if (!a.p_evento_id) {
    ev = { id: crypto.randomUUID(), associacao_id: a.p_associacao_id, criado_por: a.p_utilizador_id, criado_em: new Date().toISOString(), ...d };
    tabelas.evento.push(ev);
  } else {
    ev = tabelas.evento.find((x) => x.id === a.p_evento_id && x.associacao_id === a.p_associacao_id);
    if (!ev) return { data: null, error: { code: 'P0001', message: 'evento_inexistente' } };
    Object.assign(ev, d, { atualizado_em: new Date().toISOString() });
  }
  const novas = new Map(a.p_tarefas.map((t) => [t.regra_id, t]));
  tabelas.tarefa_checklist = tabelas.tarefa_checklist.filter(
    (t) => t.evento_id !== ev.id || t.tratada || novas.has(t.regra_id),
  );
  for (const t of novas.values()) {
    const ex = tabelas.tarefa_checklist.find((x) => x.evento_id === ev.id && x.regra_id === t.regra_id);
    if (!ex) {
      tabelas.tarefa_checklist.push({
        id: crypto.randomUUID(), evento_id: ev.id, associacao_id: ev.associacao_id,
        tratada: false, tratada_por: null, tratada_perfil: null, tratada_em: null, ...t,
      });
    } else if (!ex.tratada) Object.assign(ex, t);
  }
  return { data: ev.id, error: null };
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
    rpc: async (nome, args) =>
      nome === 'guardar_evento' ? rpcGuardarEvento(args) : { data: null, error: { message: 'x' } },
    from: (tabela) => {
      const filtros = [];
      let ordem;
      let alteracao = null;
      const executar = () => {
        if (alteracao) tabelas[tabela].filter((l) => filtros.every((f) => f(l))).forEach((l) => Object.assign(l, alteracao));
        let linhas = tabelas[tabela].filter((l) => filtros.every((f) => f(l)));
        if (ordem) linhas = [...linhas].sort((a, b) => String(a[ordem]).localeCompare(String(b[ordem])));
        return { data: linhas.map((l) => embutir(tabela, l)), error: null };
      };
      const q = {
        select: () => q,
        update: (valores) => ((alteracao = valores), q),
        in: (c, vs) => (filtros.push((l) => vs.includes(l[c])), q),
        eq: (c, v) => (filtros.push((l) => l[c] === v), q),
        order: (c) => ((ordem = c), q),
        maybeSingle: async () => {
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
const criar = (quem, corpo = FESTA_CORPO) => com(request(app).post('/api/eventos'), quem).send(corpo);
const listar = (quem) => com(request(app).get('/api/eventos'), quem);
const obter = (quem, id) => com(request(app).get(`/api/eventos/${id}`), quem);
const editar = (quem, id, corpo) => com(request(app).put(`/api/eventos/${id}`), quem).send(corpo);
const tarefa = (corpo, nome) => corpo.tarefas.find((t) => t.tarefa.includes(nome));

describe('POST /api/eventos: permissões', () => {
  it('sem sessão dá 401', async () => {
    expect((await criar(null)).status).toBe(401);
  });
  it('Colaborador e Mesa da AG recebem 403 e nada é gravado', async () => {
    for (const quem of ['marta', 'mesa']) {
      const res = await criar(quem);
      expect(res.status).toBe(403);
      expect(res.body.codigo).toBe('sem_permissao');
    }
    expect(tabelas.evento).toHaveLength(0);
  });
  it('Mesa da AG recebe 403 em todas as rotas de eventos', async () => {
    const { body } = await criar('ines');
    const id = body.evento.id;
    expect((await listar('mesa')).status).toBe(403);
    expect((await obter('mesa', id)).status).toBe(403);
    expect((await editar('mesa', id, FESTA_CORPO)).status).toBe(403);
    expect((await com(request(app).get('/api/eventos/opcoes'), 'mesa')).status).toBe(403);
  });
});

describe('POST /api/eventos: validação', () => {
  const invalido = async (alteracao, campo) => {
    const res = await criar('ines', { ...FESTA_CORPO, ...alteracao });
    expect(res.status).toBe(400);
    expect(res.body.codigo).toBe('dados_invalidos');
    expect(Object.keys(res.body.campos)).toContain(campo);
    expect(tabelas.evento).toHaveLength(0);
    return res;
  };
  it('fim antes do início', async () => {
    await invalido({ inicio: '2026-11-02', fim: '2026-11-01' }, 'fim');
  });
  it('fim igual ao início é aceite', async () => {
    expect((await criar('ines', { ...FESTA_CORPO, fim: FESTA_CORPO.inicio, hora_inicio: '18:00', hora_fim: '23:30' })).status).toBe(201);
  });
  it('lotação 0, negativa, decimal, texto ou em falta', async () => {
    for (const lotacao of [0, -5, 10.5, 'abc', null]) await invalido({ lotacao }, 'lotacao');
    const semLotacao = { ...FESTA_CORPO };
    delete semLotacao.lotacao;
    const res = await criar('ines', semLotacao);
    expect(res.status).toBe(400);
    expect(res.body.campos.lotacao).toBeTruthy();
  });
  it('campos obrigatórios, datas, tipo e inclui', async () => {
    await invalido({ nome: '   ' }, 'nome');
    await invalido({ local: '' }, 'local');
    await invalido({ tipo: 'casamento' }, 'tipo');
    await invalido({ concelho_id: 'x' }, 'concelho_id');
    await invalido({ concelho_id: uuid(9999) }, 'concelho_id'); // não existe
    await invalido({ inicio: '2026-02-30' }, 'inicio');
    await invalido({ fim: undefined }, 'fim');
    await invalido({ hora_inicio: '25:00' }, 'hora_inicio');
    await invalido({ inclui: { musica_gravada: true } }, 'inclui');
    await invalido({ inclui: { ...FESTA_CORPO.inclui, venda_bebidas: 'sim' } }, 'inclui');
    await invalido({ inclui: undefined }, 'inclui');
  });
  it('hora de fim: no mesmo dia tem de ser depois do início', async () => {
    const res = await invalido({ inicio: '2026-10-31', fim: '2026-10-31', hora_inicio: '22:00', hora_fim: '04:00' }, 'hora_fim');
    expect(res.body.campos.hora_fim).toBe(
      'Se o evento acaba no mesmo dia, a hora de fim tem de ser depois da hora de início.',
    );
    await invalido({ inicio: '2026-10-31', fim: '2026-10-31', hora_inicio: '22:00', hora_fim: '22:00' }, 'hora_fim');
  });
  it('aceita 22:00-04:00 em dias seguidos e horas ordenadas no mesmo dia', async () => {
    const dias = await criar('ines', { ...FESTA_CORPO, inicio: '2026-10-31', fim: '2026-11-01', hora_inicio: '22:00', hora_fim: '04:00' });
    expect(dias.status).toBe(201);
    const mesmo = await criar('ines', { ...FESTA_CORPO, inicio: '2026-10-31', fim: '2026-10-31', hora_inicio: '18:00', hora_fim: '23:30' });
    expect(mesmo.status).toBe(201);
  });
  it('corpo que não é objeto dá 400', async () => {
    const res = await com(request(app).post('/api/eventos'), 'ines').send([1]);
    expect(res.status).toBe(400);
  });
});

describe('POST /api/eventos: criar e checklist', () => {
  it('festa de referência no Sardoal gera 10 tarefas de 5 entidades', async () => {
    const res = await criar('ines');
    expect(res.status).toBe(201);
    expect(res.body.evento).toMatchObject({
      nome: 'Festa com 3 DJs', inicio: '2026-10-31', fim: '2026-11-01', lotacao: 300,
      hora_inicio: '22:00', hora_fim: '04:00', concelho: { id: SARDOAL, nome: 'Sardoal' },
    });
    expect(res.body.tarefas).toHaveLength(10);
    expect(new Set(res.body.tarefas.map((t) => t.entidade)).size).toBe(5);
    expect(res.body.tarefas[0].entidade).toBe('Câmara municipal');
    expect(res.body.tarefas.every((t) => t.tratada === false)).toBe(true);
    const ruido = tarefa(res.body, 'ruído');
    expect(ruido.prazo).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(ruido.prazo < '2026-10-31').toBe(true);
    expect(tarefa(res.body, 'divertimento').estado_enquadramento).toBe('a_confirmar');
    expect(tabelas.evento[0].criado_por).toBe(U.ines.id);
    expect(tabelas.evento[0].associacao_id).toBe(A);
  });
  it('GET /:id devolve o evento com as tarefas', async () => {
    const { body } = await criar('ines');
    const res = await obter('marta', body.evento.id);
    expect(res.status).toBe(200);
    expect(res.body.tarefas).toHaveLength(10);
  });
});

describe('GET /api/eventos', () => {
  it('lista com progresso, ordenada por início, para Direção e Colaborador', async () => {
    const e2 = (await criar('ines', { ...FESTA_CORPO, nome: 'Mais tarde', inicio: '2026-12-10', fim: '2026-12-11' })).body;
    const e1 = (await criar('ines')).body;
    tabelas.tarefa_checklist.filter((t) => t.evento_id === e1.evento.id).slice(0, 4).forEach((t) => (t.tratada = true));
    for (const quem of ['ines', 'marta']) {
      const res = await listar(quem);
      expect(res.status).toBe(200);
      expect(res.body.eventos.map((e) => e.id)).toEqual([e1.evento.id, e2.evento.id]);
      expect(res.body.eventos[0]).toMatchObject({ total_tarefas: 10, tarefas_tratadas: 4 });
      expect(res.body.eventos[1]).toMatchObject({ total_tarefas: 10, tarefas_tratadas: 0 });
    }
  });
  it('lista vazia', async () => {
    expect((await listar('ines')).body).toEqual({ eventos: [] });
  });
  it('GET /opcoes devolve tipos e concelhos', async () => {
    const res = await com(request(app).get('/api/eventos/opcoes'), 'marta');
    expect(res.status).toBe(200);
    expect(res.body.tipos.map((t) => t.valor)).toContain('festa_baile_musica');
    expect(res.body.concelhos.map((c) => c.nome)).toContain('Sardoal');
  });
});

describe('isolamento por associação', () => {
  it('B não vê nem edita eventos de A', async () => {
    const { body } = await criar('ines');
    const id = body.evento.id;
    expect((await listar('carla')).body.eventos).toEqual([]);
    const ver = await obter('carla', id);
    expect(ver.status).toBe(404);
    expect(ver.body.codigo).toBe('evento_nao_encontrado');
    const ed = await editar('carla', id, { ...FESTA_CORPO, nome: 'Roubado' });
    expect(ed.status).toBe(404);
    expect(tabelas.evento[0].nome).toBe('Festa com 3 DJs');
    expect((await obter('ines', 'nao-e-uuid')).status).toBe(404);
  });
  it('A não vê eventos de B', async () => {
    await criar('carla');
    expect((await listar('ines')).body.eventos).toHaveLength(0);
    expect((await listar('carla')).body.eventos).toHaveLength(1);
  });
});

describe('GET /api/eventos/:id: checklist (B8, só leitura)', () => {
  const CAMPOS_TAREFA = [
    'id', 'entidade', 'tarefa', 'prazo', 'fonte', 'data_verificacao', 'a_verificar', 'quem_perguntar',
    'estado_enquadramento', 'tratada', 'tratada_por', 'tratada_perfil', 'tratada_em', 'ordem',
  ];
  it('cada tarefa traz os campos de B8, para Direção e Colaborador', async () => {
    const { body } = await criar('ines');
    for (const quem of ['ines', 'marta']) {
      const res = await obter(quem, body.evento.id);
      expect(res.status).toBe(200);
      expect(res.body.tarefas.length).toBeGreaterThan(0);
      for (const t of res.body.tarefas) {
        for (const c of CAMPOS_TAREFA) expect(t, c).toHaveProperty(c);
      }
    }
  });
  it('uma associação não lê o evento nem as tarefas de outra', async () => {
    const a = (await criar('ines')).body;
    const b = (await criar('carla')).body;
    const cruzado = await obter('carla', a.evento.id);
    expect(cruzado.status).toBe(404);
    expect(cruzado.body).not.toHaveProperty('tarefas');
    expect(cruzado.body).not.toHaveProperty('evento');
    const idsA = new Set(a.tarefas.map((t) => t.id));
    const proprio = await obter('carla', b.evento.id);
    expect(proprio.status).toBe(200);
    expect(proprio.body.tarefas.every((t) => !idsA.has(t.id))).toBe(true);
  });
  it('evento inexistente dá 404', async () => {
    const res = await obter('ines', uuid(7777));
    expect(res.status).toBe(404);
    expect(res.body.codigo).toBe('evento_nao_encontrado');
  });
  it('Mesa da AG: 403 sem_permissao em GET /:id e GET / (comportamento atual)', async () => {
    const { body } = await criar('ines');
    for (const res of [await obter('mesa', body.evento.id), await listar('mesa')]) {
      expect(res.status).toBe(403);
      expect(res.body.codigo).toBe('sem_permissao');
      expect(res.body).not.toHaveProperty('tarefas');
      expect(res.body).not.toHaveProperty('eventos');
    }
  });
});

describe('PUT /api/eventos/:id/tarefas/:tarefaId/tratada (AS-10)', () => {
  const tratar = (quem, eventoId, tarefaId, corpo) =>
    com(request(app).put(`/api/eventos/${eventoId}/tarefas/${tarefaId}/tratada`), quem).send(corpo);
  const preparar = async () => {
    const { body } = await criar('ines');
    return { eventoId: body.evento.id, tarefaId: body.tarefas[0].id };
  };

  it('Mesa da AG recebe 403 e nada é gravado', async () => {
    const { eventoId, tarefaId } = await preparar();
    const res = await tratar('mesa', eventoId, tarefaId, { tratada: true });
    expect(res.status).toBe(403);
    expect(res.body.codigo).toBe('sem_permissao');
    expect(tabelas.tarefa_checklist.every((t) => !t.tratada)).toBe(true);
  });
  it('sem sessão dá 401', async () => {
    const { eventoId, tarefaId } = await preparar();
    expect((await tratar(null, eventoId, tarefaId, { tratada: true })).status).toBe(401);
  });
  it('Direção e Colaborador marcam e o rasto fica gravado', async () => {
    const { eventoId } = await preparar();
    const ids = tabelas.tarefa_checklist.map((t) => t.id);
    const antes = Date.now();
    const r1 = await tratar('marta', eventoId, ids[0], { tratada: true });
    expect(r1.status).toBe(200);
    expect(r1.body.tarefa).toMatchObject({
      id: ids[0], tratada: true, tratada_por: U.marta.id, tratada_por_nome: 'Marta Sousa', tratada_perfil: 'colaborador',
    });
    const linha = tabelas.tarefa_checklist.find((t) => t.id === ids[0]);
    expect(linha).toMatchObject({ tratada: true, tratada_por: U.marta.id, tratada_perfil: 'colaborador' });
    expect(new Date(linha.tratada_em).getTime()).toBeGreaterThanOrEqual(antes);
    const r2 = await tratar('ines', eventoId, ids[1], { tratada: true });
    expect(r2.status).toBe(200);
    expect(r2.body.tarefa).toMatchObject({ tratada_perfil: 'direcao', tratada_por_nome: 'Inês Costa' });
  });
  it('é idempotente', async () => {
    const { eventoId, tarefaId } = await preparar();
    await tratar('ines', eventoId, tarefaId, { tratada: true });
    const res = await tratar('ines', eventoId, tarefaId, { tratada: true });
    expect(res.status).toBe(200);
    expect(res.body.tarefa.tratada).toBe(true);
  });
  it('desmarcar limpa o rasto', async () => {
    const { eventoId, tarefaId } = await preparar();
    await tratar('marta', eventoId, tarefaId, { tratada: true });
    for (let i = 0; i < 2; i++) {
      const res = await tratar('ines', eventoId, tarefaId, { tratada: false });
      expect(res.status).toBe(200);
      expect(res.body.tarefa).toMatchObject({
        tratada: false, tratada_por: null, tratada_por_nome: null, tratada_perfil: null, tratada_em: null,
      });
    }
    expect(tabelas.tarefa_checklist.find((t) => t.id === tarefaId)).toMatchObject({
      tratada: false, tratada_por: null, tratada_perfil: null, tratada_em: null,
    });
  });
  it('tarefa de outro evento ou de outra associação dá 404 e nada muda', async () => {
    const { eventoId, tarefaId } = await preparar();
    const outro = (await criar('ines', { ...FESTA_CORPO, nome: 'Outro' })).body.evento.id;
    const deB = (await criar('carla')).body;
    const casos = [
      ['ines', outro, tarefaId], // evento errado
      ['carla', eventoId, tarefaId], // associação errada
      ['ines', deB.evento.id, deB.tarefas[0].id], // evento de outra associação
      ['ines', eventoId, uuid(9999)], // inexistente
      ['ines', 'x', 'y'], // ids inválidos
    ];
    for (const [quem, e, t] of casos) {
      const res = await tratar(quem, e, t, { tratada: true });
      expect(res.status).toBe(404);
      expect(res.body.codigo).toBe('tarefa_nao_encontrada');
    }
    expect(tabelas.tarefa_checklist.every((t) => !t.tratada)).toBe(true);
  });
  it('corpo inválido dá 400', async () => {
    const { eventoId, tarefaId } = await preparar();
    for (const corpo of [{}, { tratada: 'sim' }, { tratada: 1 }, { tratada: null }, [true]]) {
      const res = await tratar('ines', eventoId, tarefaId, corpo);
      expect(res.status).toBe(400);
      expect(res.body.codigo).toBe('pedido_invalido');
    }
    expect(tabelas.tarefa_checklist.every((t) => !t.tratada)).toBe(true);
  });
  it('GET /:id devolve tratada_por_nome (nulo se a pessoa já não existe)', async () => {
    const { eventoId, tarefaId } = await preparar();
    const outra = tabelas.tarefa_checklist[1].id;
    await tratar('marta', eventoId, tarefaId, { tratada: true });
    await tratar('ines', eventoId, outra, { tratada: true });
    tabelas.utilizador = tabelas.utilizador.filter((u) => u.id !== U.ines.id);
    const res = await obter('ines', eventoId);
    const t = res.body.tarefas.find((x) => x.id === tarefaId);
    expect(t).toMatchObject({ tratada_por: U.marta.id, tratada_por_nome: 'Marta Sousa', tratada_perfil: 'colaborador' });
    const o = res.body.tarefas.find((x) => x.id === outra);
    expect(o.tratada_por_nome).toBeNull();
    expect(res.body.tarefas.find((x) => !x.tratada).tratada_por_nome).toBeNull();
  });
});

describe('PUT /api/eventos/:id', () => {
  it('Direção e Colaborador editam; a checklist ajusta-se', async () => {
    const { body } = await criar('ines');
    const id = body.evento.id;
    const semBebidas = { ...FESTA_CORPO, inclui: { ...FESTA_CORPO.inclui, venda_bebidas: false } };
    let res = await editar('marta', id, semBebidas);
    expect(res.status).toBe(200);
    expect(res.body.tarefas).toHaveLength(9);
    expect(tarefa(res.body, 'venda de bebidas')).toBeUndefined();

    res = await editar('ines', id, FESTA_CORPO);
    expect(res.body.tarefas).toHaveLength(10);
    expect(tarefa(res.body, 'venda de bebidas')).toBeTruthy();
  });
  it('mudar a data atualiza os prazos das tarefas não tratadas', async () => {
    const { body } = await criar('ines');
    const antes = tarefa(body, 'ruído').prazo;
    const res = await editar('ines', body.evento.id, { ...FESTA_CORPO, inicio: '2026-12-10', fim: '2026-12-11' });
    const depois = tarefa(res.body, 'ruído');
    expect(depois.prazo > antes).toBe(true);
    expect(depois.id).toBe(tarefa(body, 'ruído').id);
  });
  it('tarefa tratada mantém o rasto mesmo que a regra deixe de se aplicar', async () => {
    const { body } = await criar('ines');
    const id = body.evento.id;
    const bebidas = tabelas.tarefa_checklist.find((t) => t.tarefa.includes('venda de bebidas'));
    const ruido = tabelas.tarefa_checklist.find((t) => t.tarefa.includes('ruído'));
    const prazoRuido = ruido.prazo;
    Object.assign(bebidas, { tratada: true, tratada_por: U.ines.id, tratada_perfil: 'direcao', tratada_em: '2026-10-20T10:00:00Z' });
    Object.assign(ruido, { tratada: true, tratada_por: U.marta.id, tratada_perfil: 'colaborador', tratada_em: '2026-10-21T10:00:00Z' });

    // Sem bebidas, e passa a feira: as regras de festa e a das bebidas deixam de se aplicar.
    const res = await editar('ines', id, {
      ...FESTA_CORPO, tipo: 'feira', inicio: '2026-12-10', fim: '2026-12-11',
      inclui: { ...FESTA_CORPO.inclui, venda_bebidas: false },
    });
    expect(res.status).toBe(200);
    const b = tarefa(res.body, 'venda de bebidas');
    expect(b).toMatchObject({ tratada: true, tratada_por: U.ines.id, tratada_perfil: 'direcao' });
    const ru = tarefa(res.body, 'ruído');
    expect(ru).toMatchObject({ tratada: true, tratada_por: U.marta.id, prazo: prazoRuido });
    // As não tratadas que já não se aplicam desapareceram; as novas entraram.
    expect(tarefa(res.body, 'direitos de autor')).toBeUndefined();
    expect(tarefa(res.body, 'Confirmar enquadramento')).toBeTruthy();
    expect(res.body.tarefas.filter((t) => !t.tratada).every((t) => t.id !== bebidas.id)).toBe(true);
  });
  it('validação também na edição, e evento inexistente dá 404', async () => {
    const { body } = await criar('ines');
    const res = await editar('ines', body.evento.id, { ...FESTA_CORPO, lotacao: 0 });
    expect(res.status).toBe(400);
    expect(res.body.campos.lotacao).toBeTruthy();
    expect((await editar('ines', uuid(5555), FESTA_CORPO)).status).toBe(404);
  });
});
