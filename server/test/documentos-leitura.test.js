import { describe, it, expect, beforeEach, vi } from 'vitest';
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
const DOC_LIDO = uuid(2003);
const DOC_B = uuid(2004); // outra associação

const pdfConteudo = Buffer.from('%PDF-1.4\nAta fictícia\n%%EOF\n', 'latin1');

let tabelas;
let chamadasRpc;
let chamadasLeitor;
let leitor;

function reiniciar() {
  chamadasRpc = [];
  chamadasLeitor = [];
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
    utilizador: [],
    documento: [
      doc(DOC_MESA, A, U.mesa.id, 'por_ler'),
      doc(DOC_DIRECAO, A, U.ines.id, 'por_ler'),
      doc(DOC_LIDO, A, U.ines.id, 'lido'),
      doc(DOC_B, B, U.carla.id, 'por_ler'),
    ],
    proposta_prazo: [],
    prazo_documento: [],
  };
  leitor = async (args) => {
    chamadasLeitor.push(args);
    return [
      { descricao: 'Entregar o RCBE', data: '2027-01-31', trecho_origem: 'até 31 de janeiro', inferida: false },
      { descricao: 'Reunir a AG', data: '2027-03-15', trecho_origem: 'em meados de março', inferida: true },
    ];
  };
}

function doc(id, associacao_id, carregado_por, estado_leitura) {
  return {
    id,
    associacao_id,
    tipo: 'plano_atividades',
    titulo: 'Doc',
    nome_ficheiro: 'doc.pdf',
    caminho: `${associacao_id}/${id}.pdf`,
    formato: 'pdf',
    tamanho_bytes: 100,
    carregado_por,
    carregado_perfil: 'direcao',
    carregado_em: '2026-11-01T10:00:00Z',
    estado_leitura,
    leitura_em: null,
  };
}

function simulado({ rpcFalha = false } = {}) {
  const porToken = Object.fromEntries(Object.keys(U).map((k) => [tk(k), U[k]]));
  return {
    auth: {
      getUser: async (t) =>
        porToken[t]
          ? { data: { user: { id: porToken[t].id, email: porToken[t].email, user_metadata: {} } }, error: null }
          : { data: { user: null }, error: { status: 401, message: 'invalid JWT' } },
    },
    storage: {
      from: () => ({
        download: async () => ({ data: new Blob([pdfConteudo]), error: null }),
      }),
    },
    rpc: async (nome, args) => {
      chamadasRpc.push({ nome, args });
      if (rpcFalha) return { data: null, error: { message: 'falha simulada' } };
      const d = tabelas.documento.find((x) => x.id === args.p_documento);
      tabelas.proposta_prazo = tabelas.proposta_prazo.filter((p) => p.documento_id !== d.id);
      args.p_propostas.forEach((p, i) =>
        tabelas.proposta_prazo.push({
          id: uuid(9000 + tabelas.proposta_prazo.length + i),
          associacao_id: d.associacao_id,
          documento_id: d.id,
          estado: 'pendente',
          criado_em: '2026-11-12T10:00:00Z',
          ...p,
        }),
      );
      d.estado_leitura = 'lido';
      return { data: args.p_propostas.length, error: null };
    },
    from: (tabela) => {
      const filtros = [];
      let ordem;
      let atualizacao = null;
      const executar = () => {
        const alvo = tabelas[tabela].filter((l) => filtros.every((f) => f(l)));
        if (atualizacao) {
          alvo.forEach((l) => Object.assign(l, atualizacao));
          return { data: alvo, error: null };
        }
        let linhas = alvo;
        if (ordem) linhas = [...linhas].sort((a, b) => String(a[ordem.c]).localeCompare(String(b[ordem.c])));
        return {
          data: linhas.map((l) =>
            tabela === 'membro'
              ? { ...l, associacao: tabelas.associacao.find((x) => x.id === l.associacao_id) }
              : l,
          ),
          error: null,
        };
      };
      const q = {
        select: () => q,
        update: (v) => ((atualizacao = v), q),
        in: (c, vs) => (filtros.push((l) => vs.includes(l[c])), q),
        eq: (c, v) => (filtros.push((l) => l[c] === v), q),
        order: (c, o) => ((ordem = { c, o }), q),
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
  app = criarApp({ supabase: simulado(), lerDocumento: (a) => leitor(a), hoje: () => '2026-11-12' });
});

const com = (req, quem) => (quem ? req.set('Authorization', `Bearer ${tk(quem)}`) : req);
const ler = (quem, id) => com(request(app).post(`/api/documentos/${id}/ler`), quem);
const propostas = (quem, id) => com(request(app).get(`/api/documentos/${id}/propostas`), quem);
const estadoDe = (id) => tabelas.documento.find((d) => d.id === id).estado_leitura;

class ErroLeitura extends Error {
  constructor(codigo, mensagem) {
    super(mensagem);
    this.codigo = codigo;
  }
}

describe('POST /api/documentos/:id/ler', () => {
  it('caminho feliz: grava via RPC e devolve as propostas', async () => {
    const res = await ler('ines', DOC_DIRECAO);
    expect(res.status).toBe(200);
    expect(res.body.estado).toBe('ok');
    expect(res.body.estado_leitura).toBe('lido');
    expect(res.body.propostas).toHaveLength(2);
    expect(res.body.propostas.map((p) => p.data)).toEqual(['2027-01-31', '2027-03-15']);
    expect(chamadasRpc).toHaveLength(1);
    expect(chamadasRpc[0].nome).toBe('substituir_propostas_documento');
    expect(chamadasRpc[0].args.p_documento).toBe(DOC_DIRECAO);
    expect(estadoDe(DOC_DIRECAO)).toBe('lido');
  });

  it('passa ao leitor o formato, o tipo e a data de hoje', async () => {
    await ler('ines', DOC_DIRECAO);
    expect(chamadasLeitor[0].formato).toBe('pdf');
    expect(chamadasLeitor[0].tipo).toBe('plano_atividades');
    expect(chamadasLeitor[0].hoje).toBe('2026-11-12');
    expect(Buffer.isBuffer(chamadasLeitor[0].buffer)).toBe(true);
  });

  it('preserva a marca inferida', async () => {
    const res = await ler('ines', DOC_DIRECAO);
    expect(res.body.propostas.map((p) => p.inferida)).toEqual([false, true]);
    expect(chamadasRpc[0].args.p_propostas.map((p) => p.inferida)).toEqual([false, true]);
  });

  it('falha da Gemini: marca "falhou", não chama a RPC e não revela detalhes', async () => {
    leitor = async () => {
      throw new ErroLeitura('gemini_falhou', 'Não foi possível ler o documento. Tente novamente.');
    };
    const res = await ler('ines', DOC_DIRECAO);
    expect(res.status).toBe(502);
    expect(res.body).toEqual({
      estado: 'erro',
      mensagem: 'Não foi possível ler o documento. Tente novamente.',
      codigo: 'gemini_falhou',
    });
    expect(chamadasRpc).toHaveLength(0);
    expect(estadoDe(DOC_DIRECAO)).toBe('falhou');
    expect(tabelas.proposta_prazo).toHaveLength(0);
  });

  it('resposta inválida da IA devolve 502', async () => {
    leitor = async () => {
      throw new ErroLeitura('resposta_invalida', 'Não foi possível ler o documento.');
    };
    expect((await ler('ines', DOC_DIRECAO)).status).toBe(502);
    expect(estadoDe(DOC_DIRECAO)).toBe('falhou');
  });

  it('erro desconhecido: mensagem genérica, sem detalhes internos', async () => {
    leitor = async () => {
      throw new Error('segredo interno: chave=abc123');
    };
    const res = await ler('ines', DOC_DIRECAO);
    expect(res.status).toBe(500);
    expect(res.body.mensagem).toBe('Não foi possível ler o documento.');
    expect(JSON.stringify(res.body)).not.toContain('abc123');
    expect(estadoDe(DOC_DIRECAO)).toBe('falhou');
    expect(chamadasRpc).toHaveLength(0);
  });

  it('regista a causa no servidor, sem o texto devolvido pela IA', async () => {
    const registo = vi.spyOn(console, 'error').mockImplementation(() => {});
    leitor = async () => {
      throw Object.assign(new ErroLeitura('gemini_falhou', 'x'), { cause: new Error('quota esgotada') });
    };
    await ler('ines', DOC_DIRECAO);
    expect(registo).toHaveBeenLastCalledWith(`Leitura do documento ${DOC_DIRECAO} falhou (gemini_falhou). quota esgotada`);

    reiniciar();
    leitor = async () => {
      throw Object.assign(new ErroLeitura('resposta_invalida', 'x'), { cause: new Error('texto do documento') });
    };
    await ler('ines', DOC_DIRECAO);
    expect(registo).toHaveBeenLastCalledWith(`Leitura do documento ${DOC_DIRECAO} falhou (resposta_invalida).`);
    registo.mockRestore();
  });

  it('falha na RPC também marca "falhou"', async () => {
    app = criarApp({ supabase: simulado({ rpcFalha: true }), lerDocumento: (a) => leitor(a) });
    const res = await ler('ines', DOC_DIRECAO);
    expect(res.status).toBe(500);
    expect(estadoDe(DOC_DIRECAO)).toBe('falhou');
  });

  it('PDF sem texto devolve 422 e explica que digitalizados não são suportados', async () => {
    leitor = async () => {
      throw new ErroLeitura('sem_texto', 'sem texto');
    };
    const res = await ler('ines', DOC_DIRECAO);
    expect(res.status).toBe(422);
    expect(res.body.codigo).toBe('sem_texto');
    expect(res.body.mensagem).toMatch(/digitalizados/);
    expect(estadoDe(DOC_DIRECAO)).toBe('falhou');
  });

  it('documento já lido devolve 409 e não chama o leitor', async () => {
    const res = await ler('ines', DOC_LIDO);
    expect(res.status).toBe(409);
    expect(res.body.estado).toBe('erro');
    expect(chamadasLeitor).toHaveLength(0);
    expect(chamadasRpc).toHaveLength(0);
  });

  it('documento "falhou" pode ser relido', async () => {
    tabelas.documento.find((d) => d.id === DOC_DIRECAO).estado_leitura = 'falhou';
    const res = await ler('ines', DOC_DIRECAO);
    expect(res.status).toBe(200);
    expect(estadoDe(DOC_DIRECAO)).toBe('lido');
  });

  it('Mesa da AG lê um documento que carregou', async () => {
    expect((await ler('mesa', DOC_MESA)).status).toBe(200);
  });

  it('Mesa da AG não lê documentos de outros (403)', async () => {
    const res = await ler('mesa', DOC_DIRECAO);
    expect(res.status).toBe(403);
    expect(chamadasLeitor).toHaveLength(0);
    expect(estadoDe(DOC_DIRECAO)).toBe('por_ler');
  });

  it('Direção lê qualquer documento da associação', async () => {
    expect((await ler('ines', DOC_MESA)).status).toBe(200);
  });

  it('Colaborador recebe 403', async () => {
    expect((await ler('marta', DOC_DIRECAO)).status).toBe(403);
    expect(chamadasLeitor).toHaveLength(0);
  });

  it('sem sessão recebe 401', async () => {
    expect((await ler(null, DOC_DIRECAO)).status).toBe(401);
  });

  it('documento de outra associação ou inexistente devolve 404', async () => {
    expect((await ler('ines', DOC_B)).status).toBe(404);
    expect((await ler('ines', uuid(7777))).status).toBe(404);
    expect((await ler('ines', 'nao-e-uuid')).status).toBe(404);
    expect(chamadasLeitor).toHaveLength(0);
  });
});

describe('GET /api/documentos/:id/propostas', () => {
  beforeEach(async () => {
    await ler('ines', DOC_DIRECAO);
    await ler('mesa', DOC_MESA);
  });

  it('Direção vê as propostas ordenadas por data', async () => {
    const res = await propostas('ines', DOC_DIRECAO);
    expect(res.status).toBe(200);
    expect(res.body.estado_leitura).toBe('lido');
    expect(res.body.propostas.map((p) => p.data)).toEqual(['2027-01-31', '2027-03-15']);
    expect(Object.keys(res.body.propostas[0]).sort()).toEqual(
      ['criado_em', 'data', 'descricao', 'documento_id', 'estado', 'id', 'inferida', 'trecho_origem'].sort(),
    );
  });

  it('Direção vê as de documentos de outros', async () => {
    expect((await propostas('ines', DOC_MESA)).status).toBe(200);
  });

  it('Mesa da AG vê as dos seus documentos e não as dos outros', async () => {
    expect((await propostas('mesa', DOC_MESA)).status).toBe(200);
    expect((await propostas('mesa', DOC_DIRECAO)).status).toBe(403);
  });

  it('Colaborador recebe 403', async () => {
    expect((await propostas('marta', DOC_DIRECAO)).status).toBe(403);
  });

  it('outra associação devolve 404', async () => {
    expect((await propostas('ines', DOC_B)).status).toBe(404);
    expect((await propostas('carla', DOC_DIRECAO)).status).toBe(404);
  });
});

describe('GET /api/documentos (lista)', () => {
  it('inclui estado_leitura, leitura_em e total_propostas', async () => {
    await ler('ines', DOC_DIRECAO);
    const res = await com(request(app).get('/api/documentos'), 'ines');
    expect(res.status).toBe(200);
    const lido = res.body.documentos.find((d) => d.id === DOC_DIRECAO);
    const porLer = res.body.documentos.find((d) => d.id === DOC_MESA);
    expect(lido.estado_leitura).toBe('lido');
    expect(lido.total_propostas).toBe(2);
    expect(porLer.estado_leitura).toBe('por_ler');
    expect(porLer.total_propostas).toBe(0);
    expect(porLer).toHaveProperty('leitura_em');
  });
});
