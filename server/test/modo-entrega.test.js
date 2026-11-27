import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { correrAlertas } from '../src/alertas.js';
import { menuDosPerfis } from '../src/menus.js';
import { modoEntregaLigado } from '../src/modo-entrega.js';

const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const A = uuid(1001);
const HOJE = '2026-11-20';
const em = (dias) => new Date(Date.parse(HOJE) + dias * 86400000).toISOString().slice(0, 10);
const U = {
  direcao: { id: uuid(11), email: 'direcao@ficticio.pt', nome: 'Inês Fictícia' }, // com finanças
  mesa: { id: uuid(12), email: 'mesa@ficticio.pt', nome: 'Rui Fictício' },
  colaborador: { id: uuid(13), email: 'colab@ficticio.pt', nome: 'Marta Fictícia' },
  dupla: { id: uuid(14), email: 'dupla@ficticio.pt', nome: 'Duarte Fictício' }, // Mesa da AG + Colaborador
};
const tk = (k) => `token-${k}`;
const EVENTO = uuid(2001);
const DOC = uuid(3001);
const SOCIO = uuid(4001);
const FORA = ['documentos', 'tesouraria', 'burocracias', 'assistente', 'definicoes'];

let tabelas;
let consultadas;
let enviarEmail;

beforeEach(() => {
  const m = (u, perfis, financas = false) => ({
    utilizador_id: U[u].id, associacao_id: A, perfis, admin_conta: false, acesso_financas: financas,
  });
  tabelas = {
    associacao: [{ id: A, nome: 'Associação A', inicio_mandato: '2025-03-15', fim_mandato: '2027-03-15', valor_quota: 10 }],
    membro: [
      m('direcao', ['direcao'], true),
      m('mesa', ['mesa_ag']),
      m('colaborador', ['colaborador']),
      m('dupla', ['mesa_ag', 'colaborador']),
    ],
    utilizador: Object.values(U),
    evento: [{ id: EVENTO, associacao_id: A, nome: 'Festa', local: 'Sede', inicio: em(60), fim: em(60) }],
    tarefa_checklist: [
      { id: uuid(2002), associacao_id: A, evento_id: EVENTO, tarefa: 'Pedir licença', prazo: em(15), tratada: false },
    ],
    documento: [{ id: DOC, associacao_id: A, titulo: 'Ata fictícia', tipo: 'ata' }],
    prazo_documento: [
      {
        id: uuid(3002), associacao_id: A, documento_id: DOC, descricao: 'Convocar assembleia', data: em(15),
        trecho_origem: 'Trecho', confirmado_por: U.mesa.id, confirmado_perfil: 'mesa_ag',
      },
    ],
    socio: [
      { id: SOCIO, associacao_id: A, numero: 1, nome: 'Bruno Fictício', email: 'bruno@ficticio.pt', estado: 'ativo' },
    ],
    pagamento_quota: [],
    lembrete_quota: [],
    alerta_enviado: [],
    alerta_prazo_documento_enviado: [],
    prazo_manual: [],
    alerta_prazo_manual_enviado: [],
  };
  consultadas = [];
  enviarEmail = vi.fn(async () => {});
});

const embutir = (tabela, l) => {
  if (tabela === 'tarefa_checklist') return { ...l, evento: tabelas.evento.find((e) => e.id === l.evento_id) };
  if (tabela === 'prazo_documento') return { ...l, documento: tabelas.documento.find((d) => d.id === l.documento_id) };
  if (tabela === 'membro') {
    return {
      ...l,
      utilizador: tabelas.utilizador.find((u) => u.id === l.utilizador_id),
      associacao: tabelas.associacao.find((a) => a.id === l.associacao_id),
    };
  }
  return l;
};

/** Supabase simulado: regista as tabelas consultadas. */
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
      let novo = null;
      const executar = () => {
        if (novo) {
          const linha = { id: crypto.randomUUID(), ...novo };
          tabelas[tabela].push(linha);
          return { data: [linha], error: null };
        }
        return {
          data: tabelas[tabela].filter((l) => filtros.every((f) => f(l))).map((l) => embutir(tabela, l)),
          error: null,
        };
      };
      const um = async () => ({ data: executar().data[0] ?? null, error: null });
      const q = {
        select: () => q,
        order: () => q,
        insert: (v) => ((novo = v), q),
        upsert: (v) => ((novo = v), q),
        eq: (c, v) => (filtros.push((l) => l[c] === v), q),
        in: (c, vs) => (filtros.push((l) => vs.includes(l[c])), q),
        maybeSingle: um,
        single: um,
        then: (ok, ko) => Promise.resolve(executar()).then(ok, ko),
      };
      return q;
    },
  };
}

// Sem a opção, a app fica com o modo desligado (valor por omissão).
const app = (modoEntrega) =>
  criarApp({ supabase: simulado(), enviarEmail, hoje: () => HOJE, ...(modoEntrega === undefined ? {} : { modoEntrega }) });

const pedir = (modo, metodo, caminho, quem) => {
  const r = request(app(modo))[metodo](caminho);
  return quem ? r.set('Authorization', `Bearer ${tk(quem)}`) : r;
};

const NAO_ENCONTRADO = { estado: 'erro', mensagem: 'Recurso não encontrado.' };

describe('modoEntregaLigado', () => {
  it('só liga com MODO_ENTREGA=true', () => {
    expect(modoEntregaLigado({ MODO_ENTREGA: 'true' })).toBe(true);
    for (const v of [undefined, '', 'false', '0', '1', 'sim']) {
      expect(modoEntregaLigado({ MODO_ENTREGA: v })).toBe(false);
    }
  });

  it('lê process.env por omissão', () => {
    vi.stubEnv('MODO_ENTREGA', 'true');
    expect(modoEntregaLigado()).toBe(true);
    vi.stubEnv('MODO_ENTREGA', '');
    expect(modoEntregaLigado()).toBe(false);
    vi.unstubAllEnvs();
  });
});

describe('menu', () => {
  const PERFIS = [
    ['direcao', ['documentos', 'tesouraria', 'burocracias', 'assistente', 'definicoes']],
    ['mesa', ['documentos', 'burocracias']],
    ['colaborador', []],
    ['dupla', ['documentos', 'burocracias']],
  ];

  it.each(PERFIS)('%s: com o modo ligado, só os itens fora da entrega ficam em breve', async (quem, esperados) => {
    const ligado = (await pedir(true, 'get', '/api/painel', quem)).body.menu;
    const desligado = (await pedir(false, 'get', '/api/painel', quem)).body.menu;
    expect(ligado.filter((i) => i.estado === 'em_breve').map((i) => i.chave)).toEqual(esperados);
    // Não se acrescentam nem se retiram itens, e o resto não muda.
    expect(ligado.map((i) => ({ ...i, estado: null }))).toEqual(desligado.map((i) => ({ ...i, estado: null })));
    expect(ligado.filter((i) => !FORA.includes(i.chave))).toEqual(desligado.filter((i) => !FORA.includes(i.chave)));
  });

  it.each(PERFIS)('%s: com o modo desligado, o menu é o habitual', async (quem) => {
    const porOmissao = (await pedir(undefined, 'get', '/api/painel', quem)).body.menu;
    const desligado = (await pedir(false, 'get', '/api/painel', quem)).body.menu;
    expect(desligado).toEqual(porOmissao);
    const emBreve = desligado.filter((i) => i.estado === 'em_breve').map((i) => i.chave);
    expect(emBreve).toEqual(quem === 'direcao' ? ['tesouraria', 'assistente'] : []);
  });

  it('aplica-se depois da união dos perfis e não altera os menus base', () => {
    const uniao = menuDosPerfis(['mesa_ag', 'direcao'], { modoEntrega: true });
    for (const chave of FORA) expect(uniao.find((i) => i.chave === chave).estado).toBe('em_breve');
    expect(menuDosPerfis(['direcao']).find((i) => i.chave === 'documentos').estado).toBe('ativo');
  });
});

describe('/api/documentos', () => {
  const ROTAS = [
    ['get', '/api/documentos'],
    ['get', '/api/documentos/tipos'],
    ['post', '/api/documentos'],
    ['delete', `/api/documentos/${DOC}`],
    ['post', `/api/documentos/${DOC}/ler`],
    ['get', `/api/documentos/${DOC}/propostas`],
    ['patch', `/api/documentos/${DOC}/propostas/${uuid(1)}`],
    ['post', `/api/documentos/${DOC}/propostas/${uuid(1)}/confirmar`],
    ['post', `/api/documentos/${DOC}/propostas/${uuid(1)}/rejeitar`],
    ['get', `/api/documentos/${DOC}/ficheiro`],
  ];

  it.each(ROTAS)('modo ligado: %s %s dá o 404 genérico', async (metodo, caminho) => {
    for (const quem of ['direcao', 'mesa', 'colaborador']) {
      const res = await pedir(true, metodo, caminho, quem);
      expect(res.status).toBe(404);
      expect(res.body).toEqual(NAO_ENCONTRADO);
    }
    expect(consultadas).not.toContain('documento');
  });

  it('modo ligado: sem sessão continua a dar 401', async () => {
    expect((await pedir(true, 'get', '/api/documentos')).status).toBe(401);
  });

  it('modo desligado: as rotas existem', async () => {
    expect((await pedir(false, 'get', '/api/documentos/tipos', 'direcao')).status).toBe(200);
    expect((await pedir(false, 'get', '/api/documentos/tipos', 'colaborador')).status).toBe(403);
  });
});

describe('quotas', () => {
  const lembrar = (modo, quem) => pedir(modo, 'post', '/api/quotas/lembretes', quem).send({ socio_id: SOCIO });

  it('modo ligado: o lembrete dá 404, sem email nem escrita', async () => {
    for (const quem of ['direcao', 'mesa', 'colaborador']) {
      const res = await lembrar(true, quem);
      expect(res.status).toBe(404);
      expect(res.body).toEqual(NAO_ENCONTRADO);
    }
    expect(enviarEmail).not.toHaveBeenCalled();
    expect(tabelas.lembrete_quota).toHaveLength(0);
  });

  it('modo ligado: sem sessão continua a dar 401', async () => {
    expect((await lembrar(true)).status).toBe(401);
  });

  it('modo desligado: o lembrete é enviado', async () => {
    expect((await lembrar(false, 'direcao')).status).toBe(201);
    expect(enviarEmail).toHaveBeenCalledTimes(1);
    expect(tabelas.lembrete_quota).toHaveLength(1);
  });

  it('modo ligado: GET traz lembrete_em_breve e mantém os dados', async () => {
    const res = await pedir(true, 'get', '/api/quotas', 'direcao');
    expect(res.status).toBe(200);
    expect(res.body.lembrete_em_breve).toBe(true);
    expect(res.body.total_em_atraso).toBe(1);
  });

  it('modo desligado: GET não traz o campo', async () => {
    const res = await pedir(false, 'get', '/api/quotas', 'direcao');
    expect(res.status).toBe(200);
    expect(res.body).not.toHaveProperty('lembrete_em_breve');
  });

  it('modo ligado: as permissões mantêm-se', async () => {
    expect((await pedir(true, 'get', '/api/quotas', 'colaborador')).status).toBe(403);
  });
});

describe('calendário e painel', () => {
  const tipos = async (modo, quem) =>
    (await pedir(modo, 'get', '/api/calendario', quem)).body.itens.map((i) => i.tipo);

  it('modo ligado: sem prazos de documentos; as tarefas dos eventos continuam', async () => {
    expect(await tipos(true, 'direcao')).toEqual(['evento']);
    expect(await tipos(true, 'mesa')).toEqual([]);
    expect(await tipos(true, 'colaborador')).toEqual(['evento']);
    expect(consultadas).not.toContain('prazo_documento');
    expect(consultadas).not.toContain('documento');
  });

  it('modo desligado: os prazos de documentos aparecem', async () => {
    expect((await tipos(false, 'direcao')).sort()).toEqual(['documento', 'evento']);
    expect(await tipos(false, 'mesa')).toEqual(['documento']);
  });

  it.each([true, false])('o painel não consulta documentos (modo de entrega: %s)', async (modo) => {
    for (const [quem, esperados] of [['direcao', ['Pedir licença']], ['mesa', []], ['colaborador', ['Pedir licença']]]) {
      const res = await pedir(modo, 'get', '/api/painel/resumo', quem);
      expect(res.status).toBe(200);
      expect(res.body.proximos_prazos.map((p) => p.titulo)).toEqual(esperados);
    }
    expect(consultadas).not.toContain('prazo_documento');
    expect(consultadas).not.toContain('documento');
  });
});

describe('tarefa de alertas', () => {
  const correr = (extra) =>
    correrAlertas({ supabase: simulado(), enviarEmail, urlCliente: 'https://app.ficticio.pt', hoje: HOJE, ...extra });
  const destinatarios = () => enviarEmail.mock.calls.map((c) => c[0].para).sort();

  it('modo ligado: só os alertas das tarefas, sem ler nem reservar prazos de documentos', async () => {
    const r = await correr({ modoEntrega: true });
    expect(r).toEqual({ enviados: 3, ignorados: 0, falhas: 0, reservasPorLimpar: 0 });
    expect(destinatarios()).toEqual([U.colaborador.email, U.direcao.email, U.dupla.email].sort());
    expect(consultadas).not.toContain('prazo_documento');
    expect(consultadas).not.toContain('alerta_prazo_documento_enviado');
    expect(tabelas.alerta_prazo_documento_enviado).toHaveLength(0);
    expect(tabelas.alerta_enviado).toHaveLength(3);
  });

  it('modo ligado: só com prazos de documentos não envia nada', async () => {
    tabelas.tarefa_checklist = [];
    expect(await correr({ modoEntrega: true })).toEqual({ enviados: 0, ignorados: 0, falhas: 0, reservasPorLimpar: 0 });
    expect(enviarEmail).not.toHaveBeenCalled();
  });

  it.each([{}, { modoEntrega: false }])('modo desligado (%o): envia também os dos documentos', async (extra) => {
    const r = await correr(extra);
    expect(r.enviados).toBe(5);
    expect(destinatarios()).toContain(U.mesa.email);
    expect(tabelas.alerta_prazo_documento_enviado).toHaveLength(2);
  });
});
