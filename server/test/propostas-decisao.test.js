import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { criarApp } from '../src/app.js';

const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const A = uuid(1001);
const B = uuid(1002);

const U = {
  ines: { id: uuid(11), email: 'ines@exemplo.pt' }, // Direção A
  marta: { id: uuid(12), email: 'marta@exemplo.pt' }, // Colaborador A
  mesa: { id: uuid(13), email: 'mesa@exemplo.pt' }, // Mesa da AG A
  carla: { id: uuid(15), email: 'carla@exemplo.pt' }, // Direção B
};
const tk = (k) => `token-${k}`;

const DOC_MESA = uuid(2001); // carregado pela Mesa da AG
const DOC_DIRECAO = uuid(2002); // carregado pela Direção
const DOC_B = uuid(2004);

const P_MESA = uuid(3001); // proposta do DOC_MESA
const P_DIRECAO = uuid(3002); // proposta do DOC_DIRECAO
const P_DIRECAO_2 = uuid(3003);
const P_B = uuid(3004);

let tabelas;
let chamadasRpc;

function reiniciar() {
  chamadasRpc = [];
  const doc = (id, associacao_id, carregado_por) => ({
    id,
    associacao_id,
    tipo: 'plano_atividades',
    caminho: `${associacao_id}/${id}.pdf`,
    formato: 'pdf',
    carregado_por,
    estado_leitura: 'lido',
  });
  const prop = (id, associacao_id, documento_id, extra = {}) => ({
    id,
    associacao_id,
    documento_id,
    descricao: 'Entregar o RCBE',
    data: '2027-01-31',
    trecho_origem: 'até 31 de janeiro',
    inferida: true,
    estado: 'pendente',
    criado_em: '2026-11-12T10:00:00Z',
    decidido_por: null,
    decidido_perfil: null,
    decidido_em: null,
    ...extra,
  });
  tabelas = {
    membro: [
      { utilizador_id: U.ines.id, associacao_id: A, perfis: ['direcao'] },
      { utilizador_id: U.marta.id, associacao_id: A, perfis: ['colaborador'] },
      { utilizador_id: U.mesa.id, associacao_id: A, perfis: ['mesa_ag'] },
      { utilizador_id: U.carla.id, associacao_id: B, perfis: ['direcao'] },
    ],
    associacao: [
      { id: A, nome: 'Associação A', estado: 'ativa', fim_experimental: null },
      { id: B, nome: 'Associação B', estado: 'ativa', fim_experimental: null },
    ],
    utilizador: [
      { id: U.ines.id, nome: 'Inês' },
      { id: U.mesa.id, nome: 'Mesa' },
    ],
    documento: [doc(DOC_MESA, A, U.mesa.id), doc(DOC_DIRECAO, A, U.ines.id), doc(DOC_B, B, U.carla.id)],
    proposta_prazo: [
      prop(P_MESA, A, DOC_MESA),
      prop(P_DIRECAO, A, DOC_DIRECAO),
      prop(P_DIRECAO_2, A, DOC_DIRECAO, { descricao: 'Reunir a AG', data: '2027-03-15' }),
      prop(P_B, B, DOC_B),
    ],
    prazo_documento: [],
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
    // Imita confirmar_proposta (a lógica real é testada contra a base de dados em prazos-rls.test.js).
    rpc: async (nome, args) => {
      chamadasRpc.push({ nome, args });
      const p = tabelas.proposta_prazo.find((x) => x.id === args.p_proposta);
      if (!p) return { data: null, error: { code: 'P0002', message: 'interno' } };
      if (p.estado !== 'pendente') return { data: null, error: { code: 'AS015', message: 'interno' } };
      const m = tabelas.membro.find(
        (x) => x.utilizador_id === args.p_utilizador && x.associacao_id === p.associacao_id,
      );
      if (!m || !m.perfis.includes(args.p_perfil)) return { data: null, error: { code: '42501', message: 'interno' } };
      const prazo = {
        id: uuid(5000 + tabelas.prazo_documento.length),
        associacao_id: p.associacao_id,
        documento_id: p.documento_id,
        proposta_id: p.id,
        descricao: args.p_descricao,
        data: args.p_data,
        trecho_origem: p.trecho_origem,
        confirmado_por: args.p_utilizador,
        confirmado_perfil: args.p_perfil,
        confirmado_em: '2026-11-12T11:00:00Z',
      };
      tabelas.prazo_documento.push(prazo);
      Object.assign(p, {
        estado: 'confirmada',
        decidido_por: args.p_utilizador,
        decidido_perfil: args.p_perfil,
        decidido_em: '2026-11-12T11:00:00Z',
      });
      return { data: prazo.id, error: null };
    },
    from: (tabela) => {
      const filtros = [];
      let atualizacao = null;
      const executar = () => {
        const alvo = tabelas[tabela].filter((l) => filtros.every((f) => f(l)));
        if (atualizacao) {
          alvo.forEach((l) => Object.assign(l, atualizacao));
          return { data: alvo, error: null };
        }
        return {
          data: alvo.map((l) =>
            tabela === 'membro' ? { ...l, associacao: tabelas.associacao.find((x) => x.id === l.associacao_id) } : l,
          ),
          error: null,
        };
      };
      const q = {
        select: () => q,
        update: (v) => ((atualizacao = v), q),
        in: (c, vs) => (filtros.push((l) => vs.includes(l[c])), q),
        eq: (c, v) => (filtros.push((l) => l[c] === v), q),
        order: () => q,
        maybeSingle: async () => {
          const x = executar();
          return { data: x.data?.[0] ?? null, error: x.error };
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
  app = criarApp({ supabase: simulado(), hoje: () => '2026-11-12' });
});

const com = (req, quem) => (quem ? req.set('Authorization', `Bearer ${tk(quem)}`) : req);
const base = (doc, p) => `/api/documentos/${doc}/propostas/${p}`;
const confirmar = (quem, doc, p, corpo) => com(request(app).post(`${base(doc, p)}/confirmar`), quem).send(corpo);
const rejeitar = (quem, doc, p) => com(request(app).post(`${base(doc, p)}/rejeitar`), quem);
const editar = (quem, doc, p, corpo) => com(request(app).patch(base(doc, p)), quem).send(corpo);
const pendentes = (quem, doc) => com(request(app).get(`/api/documentos/${doc}/propostas`), quem);
const prop = (id) => tabelas.proposta_prazo.find((p) => p.id === id);

describe('confirmar proposta', () => {
  it('Direção confirma qualquer proposta e fica registado quem, com que perfil e quando', async () => {
    const res = await confirmar('ines', DOC_MESA, P_MESA, {});
    expect(res.status).toBe(201);
    expect(res.body.prazo).toMatchObject({
      documento_id: DOC_MESA,
      proposta_id: P_MESA,
      descricao: 'Entregar o RCBE',
      data: '2027-01-31',
      confirmado_por: U.ines.id,
      confirmado_por_nome: 'Inês',
      confirmado_perfil: 'direcao',
      confirmado_perfil_rotulo: 'Direção',
    });
    expect(res.body.prazo.confirmado_em).toBeTruthy();
    expect(res.body.proposta).toMatchObject({ estado: 'confirmada', inferida: false });
    expect(prop(P_MESA)).toMatchObject({ estado: 'confirmada', decidido_por: U.ines.id, decidido_perfil: 'direcao' });
    expect(prop(P_MESA).inferida).toBe(false);
    expect(tabelas.prazo_documento).toHaveLength(1);
  });

  it('o utilizador vem da sessão, nunca do corpo', async () => {
    await confirmar('ines', DOC_MESA, P_MESA, { utilizador: U.carla.id, perfil: 'mesa_ag', confirmado_por: U.carla.id });
    expect(chamadasRpc[0].args.p_utilizador).toBe(U.ines.id);
    expect(chamadasRpc[0].args.p_perfil).toBe('direcao');
  });

  it('Mesa da AG confirma a proposta de um documento que carregou', async () => {
    const res = await confirmar('mesa', DOC_MESA, P_MESA, {});
    expect(res.status).toBe(201);
    expect(res.body.prazo.confirmado_perfil).toBe('mesa_ag');
    expect(prop(P_MESA).decidido_perfil).toBe('mesa_ag');
  });

  it('Mesa da AG recebe 403 numa proposta de documento que não carregou', async () => {
    const res = await confirmar('mesa', DOC_DIRECAO, P_DIRECAO, {});
    expect(res.status).toBe(403);
    expect(res.body.codigo).toBe('sem_permissao');
    expect(prop(P_DIRECAO).estado).toBe('pendente');
    expect(chamadasRpc).toHaveLength(0);
    expect(tabelas.prazo_documento).toHaveLength(0);
  });

  it('Colaborador recebe 403', async () => {
    const res = await confirmar('marta', DOC_DIRECAO, P_DIRECAO, {});
    expect(res.status).toBe(403);
    expect(chamadasRpc).toHaveLength(0);
    expect(prop(P_DIRECAO).estado).toBe('pendente');
  });

  it('sem sessão recebe 401', async () => {
    expect((await confirmar(null, DOC_DIRECAO, P_DIRECAO, {})).status).toBe(401);
  });

  it('editar e depois confirmar usa os valores editados', async () => {
    const ed = await editar('ines', DOC_DIRECAO, P_DIRECAO, { descricao: '  Entregar o RCBE até ao fim do mês ', data: '2027-01-29' });
    expect(ed.status).toBe(200);
    expect(ed.body.proposta).toMatchObject({
      descricao: 'Entregar o RCBE até ao fim do mês',
      data: '2027-01-29',
      inferida: false,
      estado: 'pendente',
    });
    const res = await confirmar('ines', DOC_DIRECAO, P_DIRECAO, {});
    expect(res.status).toBe(201);
    expect(res.body.prazo.data).toBe('2027-01-29');
    expect(res.body.prazo.descricao).toBe('Entregar o RCBE até ao fim do mês');
  });

  it('confirmar com valores finais no corpo', async () => {
    const res = await confirmar('ines', DOC_DIRECAO, P_DIRECAO, { data: '2027-02-01' });
    expect(res.status).toBe(201);
    expect(res.body.prazo).toMatchObject({ data: '2027-02-01', descricao: 'Entregar o RCBE' });
  });

  it('decidir duas vezes devolve 409', async () => {
    expect((await confirmar('ines', DOC_DIRECAO, P_DIRECAO, {})).status).toBe(201);
    const seg = await confirmar('ines', DOC_DIRECAO, P_DIRECAO, {});
    expect(seg.status).toBe(409);
    expect(seg.body.mensagem).toBe('Esta proposta já foi decidida.');
    expect(tabelas.prazo_documento).toHaveLength(1);
    expect((await rejeitar('ines', DOC_DIRECAO, P_DIRECAO)).status).toBe(409);
    expect((await editar('ines', DOC_DIRECAO, P_DIRECAO, { data: '2027-02-02' })).status).toBe(409);
  });

  it('mapeia o erro AS015 da função (corrida) para 409 e P0002 para 404', async () => {
    const original = app;
    const sb = simulado();
    const rpc = sb.rpc;
    sb.rpc = async (n, a) => {
      const r = await rpc(n, a);
      return r;
    };
    // Corrida: a proposta fica decidida entre a leitura e a função.
    const sbCorrida = { ...sb, rpc: async () => ({ data: null, error: { code: 'AS015', message: 'interno' } }) };
    app = criarApp({ supabase: sbCorrida });
    const res = await confirmar('ines', DOC_DIRECAO, P_DIRECAO, {});
    expect(res.status).toBe(409);
    const sbNaoEncontrada = { ...sb, rpc: async () => ({ data: null, error: { code: 'P0002', message: 'interno' } }) };
    app = criarApp({ supabase: sbNaoEncontrada });
    expect((await confirmar('ines', DOC_DIRECAO, P_DIRECAO, {})).status).toBe(404);
    const sbErro = { ...sb, rpc: async () => ({ data: null, error: { code: 'XX000', message: 'segredo interno' } }) };
    app = criarApp({ supabase: sbErro });
    const e = await confirmar('ines', DOC_DIRECAO, P_DIRECAO, {});
    expect(e.status).toBe(500);
    expect(JSON.stringify(e.body)).not.toContain('segredo');
    app = original;
  });

  it('404 para proposta de outro documento, de outra associação ou inexistente', async () => {
    expect((await confirmar('ines', DOC_DIRECAO, P_MESA, {})).status).toBe(404); // outro documento
    expect((await confirmar('ines', DOC_DIRECAO, P_B, {})).status).toBe(404); // outra associação
    expect((await confirmar('ines', DOC_B, P_B, {})).status).toBe(404); // documento de outra associação
    expect((await confirmar('carla', DOC_B, P_DIRECAO, {})).status).toBe(404);
    expect((await confirmar('ines', DOC_DIRECAO, uuid(9999), {})).status).toBe(404);
    expect((await confirmar('ines', DOC_DIRECAO, 'nao-e-uuid', {})).status).toBe(404);
    expect(chamadasRpc).toHaveLength(0);
  });

  it('valida descrição e data', async () => {
    const d = await confirmar('ines', DOC_DIRECAO, P_DIRECAO, { descricao: '   ' });
    expect(d.status).toBe(400);
    expect(d.body.campos.descricao).toBeTruthy();
    for (const data of ['31/01/2027', '2027-02-30', '', 20270131, null]) {
      const r = await confirmar('ines', DOC_DIRECAO, P_DIRECAO, { data });
      expect(r.status).toBe(400);
      expect(r.body.campos.data).toBe('Indique uma data válida (AAAA-MM-DD).');
    }
    expect((await confirmar('ines', DOC_DIRECAO, P_DIRECAO, { descricao: 'x'.repeat(301) })).status).toBe(400);
    expect(chamadasRpc).toHaveLength(0);
  });
});

describe('rejeitar proposta', () => {
  it('guarda quem rejeitou, com que perfil e quando, e sai dos pendentes', async () => {
    const res = await rejeitar('ines', DOC_DIRECAO, P_DIRECAO);
    expect(res.status).toBe(200);
    expect(res.body.proposta.estado).toBe('rejeitada');
    expect(res.body.proposta).toMatchObject({ decidido_por_nome: 'Inês', decidido_perfil_rotulo: expect.any(String) });
    expect(prop(P_DIRECAO)).toMatchObject({ estado: 'rejeitada', decidido_por: U.ines.id, decidido_perfil: 'direcao' });
    expect(prop(P_DIRECAO).decidido_em).toBeTruthy();
    expect(tabelas.prazo_documento).toHaveLength(0);
    const lista = await pendentes('ines', DOC_DIRECAO);
    expect(lista.body.propostas.map((p) => p.id)).toEqual([P_DIRECAO_2]);
  });

  it('Mesa da AG rejeita as suas e recebe 403 nas dos outros', async () => {
    const ok = await rejeitar('mesa', DOC_MESA, P_MESA);
    expect(ok.status).toBe(200);
    expect(prop(P_MESA).decidido_perfil).toBe('mesa_ag');
    expect((await rejeitar('mesa', DOC_DIRECAO, P_DIRECAO)).status).toBe(403);
    expect(prop(P_DIRECAO).estado).toBe('pendente');
  });

  it('Colaborador recebe 403', async () => {
    expect((await rejeitar('marta', DOC_DIRECAO, P_DIRECAO)).status).toBe(403);
    expect(prop(P_DIRECAO).estado).toBe('pendente');
  });

  it('404 noutra associação', async () => {
    expect((await rejeitar('ines', DOC_B, P_B)).status).toBe(404);
    expect((await rejeitar('carla', DOC_DIRECAO, P_DIRECAO)).status).toBe(404);
    expect(prop(P_DIRECAO).estado).toBe('pendente');
  });
});

describe('editar proposta', () => {
  it('Colaborador recebe 403 e Mesa da AG 403 em documentos de outros', async () => {
    expect((await editar('marta', DOC_DIRECAO, P_DIRECAO, { data: '2027-02-02' })).status).toBe(403);
    expect((await editar('mesa', DOC_DIRECAO, P_DIRECAO, { data: '2027-02-02' })).status).toBe(403);
    expect(prop(P_DIRECAO).data).toBe('2027-01-31');
  });

  it('Mesa da AG edita as dos seus documentos', async () => {
    const res = await editar('mesa', DOC_MESA, P_MESA, { descricao: 'Nova descrição' });
    expect(res.status).toBe(200);
    expect(prop(P_MESA)).toMatchObject({ descricao: 'Nova descrição', inferida: false, estado: 'pendente' });
  });

  it('valida: corpo vazio, descrição vazia, data inválida', async () => {
    expect((await editar('ines', DOC_DIRECAO, P_DIRECAO, {})).status).toBe(400);
    expect((await editar('ines', DOC_DIRECAO, P_DIRECAO, { descricao: '' })).status).toBe(400);
    expect((await editar('ines', DOC_DIRECAO, P_DIRECAO, { data: '2027-13-01' })).status).toBe(400);
    expect(prop(P_DIRECAO).inferida).toBe(true);
  });
});

describe('GET propostas só devolve as pendentes', () => {
  it('uma confirmada sai da lista', async () => {
    await confirmar('ines', DOC_DIRECAO, P_DIRECAO, {});
    const res = await pendentes('ines', DOC_DIRECAO);
    expect(res.body.propostas.map((p) => p.id)).toEqual([P_DIRECAO_2]);
    expect(res.body.propostas[0].estado).toBe('pendente');
  });
});
