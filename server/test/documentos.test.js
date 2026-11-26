import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { TIPOS_POR_PERFIL } from '../src/documentos.js';

const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const A = uuid(1001);
const B = uuid(1002);

const U = {
  ines: { id: uuid(11), email: 'ines@exemplo.pt' }, // Direção A
  marta: { id: uuid(12), email: 'marta@exemplo.pt' }, // Colaborador A
  mesa: { id: uuid(13), email: 'mesa@exemplo.pt' }, // Mesa da AG A
  ambos: { id: uuid(14), email: 'ambos@exemplo.pt' }, // Direção + Mesa da AG A
  carla: { id: uuid(15), email: 'carla@exemplo.pt' }, // Direção B
};
const tk = (k) => `token-${k}`;
const TIPOS = ['ata_ag', 'ata_direcao', 'plano_atividades', 'relatorio_contas'];
const MIME_PDF = 'application/pdf';
const MIME_DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

// Conteúdo fictício mínimo.
const pdf = () => Buffer.from('%PDF-1.4\nAta fictícia de teste\n%%EOF\n', 'latin1');
// ZIP mínimo (entradas sem compressão) com diretório central, criado só para testes.
function zip(nomes) {
  const locais = [];
  const centrais = [];
  let pos = 0;
  for (const nome of nomes) {
    const n = Buffer.from(nome);
    const l = Buffer.alloc(30);
    l.writeUInt32LE(0x04034b50, 0);
    l.writeUInt16LE(n.length, 26);
    const local = Buffer.concat([l, n]);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE(n.length, 28);
    c.writeUInt32LE(pos, 42);
    centrais.push(Buffer.concat([c, n]));
    locais.push(local);
    pos += local.length;
  }
  const dir = Buffer.concat(centrais);
  const fim = Buffer.alloc(22);
  fim.writeUInt32LE(0x06054b50, 0);
  fim.writeUInt16LE(nomes.length, 8);
  fim.writeUInt16LE(nomes.length, 10);
  fim.writeUInt32LE(dir.length, 12);
  fim.writeUInt32LE(pos, 16);
  return Buffer.concat([...locais, dir, fim]);
}
const docx = () => zip(['[Content_Types].xml', 'word/document.xml']);

let tabelas;
let objetos;
let falharInsercao;
let falharRemocao;
let urls;

function reiniciar() {
  falharInsercao = false;
  falharRemocao = false;
  objetos = new Map();
  urls = [];
  tabelas = {
    membro: [
      { utilizador_id: U.ines.id, associacao_id: A, perfis: ['direcao'] },
      { utilizador_id: U.marta.id, associacao_id: A, perfis: ['colaborador'] },
      { utilizador_id: U.mesa.id, associacao_id: A, perfis: ['mesa_ag'] },
      { utilizador_id: U.ambos.id, associacao_id: A, perfis: ['direcao', 'mesa_ag'] },
      { utilizador_id: U.carla.id, associacao_id: B, perfis: ['direcao'] },
    ],
    associacao: [
      { id: A, nome: 'Associação A', estado: 'ativa', fim_experimental: null },
      { id: B, nome: 'Associação B', estado: 'ativa', fim_experimental: null },
    ],
    utilizador: [
      { id: U.ines.id, nome: 'Inês Costa' },
      { id: U.mesa.id, nome: 'Rui Fernandes' },
      { id: U.ambos.id, nome: 'Ana Dupla' },
      { id: U.carla.id, nome: 'Carla Dias' },
    ],
    documento: [],
    proposta_prazo: [],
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
    storage: {
      from: () => ({
        upload: async (caminho, buf) => {
          objetos.set(caminho, buf);
          return { data: { path: caminho }, error: null };
        },
        remove: async (caminhos) => {
          if (falharRemocao) return { data: null, error: { message: 'falha simulada' } };
          caminhos.forEach((c) => objetos.delete(c));
          return { data: [], error: null };
        },
        createSignedUrl: async (caminho, segundos) => {
          urls.push({ caminho, segundos });
          return { data: { signedUrl: `https://storage.exemplo.pt/assinado/${caminho}?token=abc` }, error: null };
        },
      }),
    },
    from: (tabela) => {
      const filtros = [];
      let ordem;
      let insercao = null;
      let apagar = false;
      const executar = () => {
        if (apagar) {
          tabelas[tabela] = tabelas[tabela].filter((l) => !filtros.every((f) => f(l)));
          return { data: null, error: null };
        }
        if (insercao) {
          if (falharInsercao) return { data: null, error: { message: 'falha simulada' } };
          const linha = { id: crypto.randomUUID(), ...insercao };
          tabelas[tabela].push(linha);
          return { data: [linha], error: null };
        }
        let linhas = tabelas[tabela].filter((l) => filtros.every((f) => f(l)));
        if (ordem) {
          linhas = [...linhas].sort((a, b) => String(b[ordem.c]).localeCompare(String(a[ordem.c])));
        }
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
        insert: (v) => ((insercao = v), q),
        delete: () => ((apagar = true), q),
        in: (c, vs) => (filtros.push((l) => vs.includes(l[c])), q),
        eq: (c, v) => (filtros.push((l) => l[c] === v), q),
        order: (c, o) => ((ordem = { c, o }), q),
        maybeSingle: async () => {
          const x = executar();
          return { data: x.data?.[0] ?? null, error: x.error };
        },
        single: async () => {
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
  app = criarApp({ supabase: simulado() });
});

const com = (req, quem) => (quem ? req.set('Authorization', `Bearer ${tk(quem)}`) : req);

function carregar(quem, { tipo = 'ata_ag', titulo, buf = pdf(), nome = 'ata.pdf', mime = MIME_PDF, ficheiro = true } = {}) {
  let r = com(request(app).post('/api/documentos'), quem);
  if (tipo !== null) r = r.field('tipo', tipo);
  if (titulo !== undefined) r = r.field('titulo', titulo);
  if (ficheiro) r = r.attach('ficheiro', buf, { filename: nome, contentType: mime });
  return r;
}
const listar = (quem) => com(request(app).get('/api/documentos'), quem);

describe('permissões: tipo por perfil', () => {
  const casos = [
    ['ines', 'direcao', ['ata_direcao', 'plano_atividades', 'relatorio_contas']],
    ['mesa', 'mesa_ag', ['ata_ag', 'plano_atividades', 'relatorio_contas']],
    ['ambos', 'direcao', TIPOS],
  ];
  for (const [quem, perfil, permitidos] of casos) {
    for (const tipo of TIPOS) {
      const ok = permitidos.includes(tipo);
      it(`${quem} ${ok ? 'pode' : 'não pode'} carregar ${tipo}`, async () => {
        const res = await carregar(quem, { tipo });
        if (ok) {
          expect(res.status).toBe(201);
          expect(res.body.documento.tipo).toBe(tipo);
          expect(tabelas.documento).toHaveLength(1);
          expect(objetos.size).toBe(1);
        } else {
          expect(res.status).toBe(403);
          expect(res.body.codigo).toBe('sem_permissao');
          expect(tabelas.documento).toHaveLength(0);
          expect(objetos.size).toBe(0);
        }
        void perfil;
      });
    }
  }

  it('a matriz exportada corresponde ao especificado', () => {
    expect(TIPOS_POR_PERFIL.mesa_ag).toEqual(['ata_ag', 'plano_atividades', 'relatorio_contas']);
    expect(TIPOS_POR_PERFIL.direcao).toEqual(['ata_direcao', 'plano_atividades', 'relatorio_contas']);
  });

  it('Colaborador recebe 403 a carregar, a listar, a pedir tipos e a abrir ficheiro', async () => {
    for (const tipo of TIPOS) expect((await carregar('marta', { tipo })).status).toBe(403);
    expect((await listar('marta')).status).toBe(403);
    expect((await com(request(app).get('/api/documentos/tipos'), 'marta')).status).toBe(403);
    expect((await com(request(app).get(`/api/documentos/${uuid(9)}/ficheiro`), 'marta')).status).toBe(403);
    expect(tabelas.documento).toHaveLength(0);
  });

  it('sem sessão dá 401', async () => {
    expect((await carregar(null)).status).toBe(401);
    expect((await listar(null)).status).toBe(401);
  });

  it('perfil gravado: o que dá permissão; a Direção prevalece quando ambos dão', async () => {
    expect((await carregar('mesa', { tipo: 'ata_ag' })).body.documento.carregado_perfil).toBe('mesa_ag');
    expect((await carregar('mesa', { tipo: 'plano_atividades' })).body.documento.carregado_perfil).toBe('mesa_ag');
    expect((await carregar('ines', { tipo: 'ata_direcao' })).body.documento.carregado_perfil).toBe('direcao');
    expect((await carregar('ambos', { tipo: 'ata_ag' })).body.documento.carregado_perfil).toBe('mesa_ag');
    expect((await carregar('ambos', { tipo: 'ata_direcao' })).body.documento.carregado_perfil).toBe('direcao');
    expect((await carregar('ambos', { tipo: 'relatorio_contas' })).body.documento.carregado_perfil).toBe('direcao');
  });

  it('GET /tipos devolve a união das permissões', async () => {
    const valores = async (q) => (await com(request(app).get('/api/documentos/tipos'), q)).body.tipos.map((t) => t.valor);
    expect(await valores('mesa')).toEqual(['ata_ag', 'plano_atividades', 'relatorio_contas']);
    expect(await valores('ines')).toEqual(['ata_direcao', 'plano_atividades', 'relatorio_contas']);
    expect(await valores('ambos')).toEqual(TIPOS);
  });
});

describe('DELETE /api/documentos/:id', () => {
  const eliminar = (quem, id) => com(request(app).delete(`/api/documentos/${id}`), quem);
  const criar = async (quem, tipo) => (await carregar(quem, { tipo })).body.documento.id;

  it('apaga o ficheiro e o registo', async () => {
    const id = await criar('ines', 'ata_direcao');
    const res = await eliminar('ines', id);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ estado: 'ok', documento_id: id });
    expect(tabelas.documento).toHaveLength(0);
    expect(objetos.size).toBe(0);
  });

  it('só quem pode carregar o tipo é que elimina', async () => {
    const daMesa = await criar('mesa', 'ata_ag');
    const daDirecao = await criar('ines', 'ata_direcao');
    for (const [quem, id] of [['ines', daMesa], ['mesa', daDirecao], ['marta', daMesa]]) {
      const res = await eliminar(quem, id);
      expect(res.status).toBe(403);
      expect(res.body.codigo).toBe('sem_permissao');
    }
    expect(tabelas.documento).toHaveLength(2);
    expect(objetos.size).toBe(2);
    expect((await eliminar('mesa', daMesa)).status).toBe(200);
  });

  it('outra associação, id desconhecido ou inválido dá 404; sem sessão 401', async () => {
    const id = await criar('ines', 'ata_direcao');
    expect((await eliminar('carla', id)).status).toBe(404);
    expect((await eliminar('ines', uuid(9))).status).toBe(404);
    expect((await eliminar('ines', 'abc')).status).toBe(404);
    expect((await eliminar(null, id)).status).toBe(401);
    expect(tabelas.documento).toHaveLength(1);
  });

  it('se o ficheiro não puder ser apagado, o registo fica', async () => {
    const id = await criar('ines', 'ata_direcao');
    falharRemocao = true;
    expect((await eliminar('ines', id)).status).toBe(500);
    expect(tabelas.documento).toHaveLength(1);
  });

  it('a lista diz quem pode eliminar e quantos prazos confirmados se perdem', async () => {
    const id = await criar('ines', 'ata_direcao');
    tabelas.prazo_documento.push({ documento_id: id }, { documento_id: id });
    expect((await listar('ines')).body.documentos[0]).toMatchObject({ pode_eliminar: true, total_prazos: 2 });
    expect((await listar('mesa')).body.documentos[0].pode_eliminar).toBe(false);
  });
});

describe('POST /api/documentos: ficheiro', () => {
  it('aceita PDF e DOCX fictícios e guarda no Storage isolado por associação', async () => {
    const a = await carregar('mesa', { tipo: 'ata_ag', titulo: 'Ata da AG de 12 nov', buf: pdf() });
    expect(a.status).toBe(201);
    expect(a.body.documento).toMatchObject({
      tipo: 'ata_ag', titulo: 'Ata da AG de 12 nov', nome_ficheiro: 'ata.pdf', formato: 'pdf',
      carregado_por: U.mesa.id, carregado_por_nome: 'Rui Fernandes', carregado_perfil: 'mesa_ag',
    });
    expect(a.body.documento.tamanho_bytes).toBe(pdf().length);
    expect(a.body.documento.caminho).toBeUndefined();

    const d = await carregar('ines', {
      tipo: 'ata_direcao', buf: docx(), nome: 'Ata da Direção.docx', mime: MIME_DOCX,
    });
    expect(d.status).toBe(201);
    expect(d.body.documento.formato).toBe('docx');
    expect(d.body.documento.titulo).toBe('Ata da Direção');
    expect(d.body.documento.nome_ficheiro).toBe('Ata da Direção.docx');

    expect(tabelas.documento).toHaveLength(2);
    for (const c of objetos.keys()) expect(c).toMatch(new RegExp(`^${A}/[0-9a-f-]{36}\\.(pdf|docx)$`));
    expect(tabelas.documento.every((l) => l.associacao_id === A)).toBe(true);
  });

  it('recusa um executável renomeado .pdf (assinatura)', async () => {
    const exe = Buffer.concat([Buffer.from('MZ'), Buffer.alloc(100, 1)]);
    const res = await carregar('mesa', { buf: exe, nome: 'ata.pdf', mime: MIME_PDF });
    expect(res.status).toBe(422);
    expect(res.body.codigo).toBe('formato_invalido');
    expect(res.body.mensagem).toMatch(/PDF/);
    expect(objetos.size).toBe(0);
    expect(tabelas.documento).toHaveLength(0);
  });

  it('recusa extensão ou tipo MIME incoerentes com o conteúdo', async () => {
    expect((await carregar('mesa', { buf: pdf(), nome: 'ata.docx', mime: MIME_PDF })).status).toBe(422);
    expect((await carregar('mesa', { buf: pdf(), nome: 'ata.pdf', mime: 'text/plain' })).status).toBe(422);
    expect((await carregar('mesa', { buf: docx(), nome: 'ata.pdf', mime: MIME_PDF })).status).toBe(422);
    expect((await carregar('mesa', { buf: Buffer.from('texto'), nome: 'ata.txt', mime: 'text/plain' })).status).toBe(422);
    expect(objetos.size).toBe(0);
  });

  it('recusa ZIP que não é DOCX, ZIP incompleto e ZIP truncado', async () => {
    const testes = [zip(['a.txt']), zip(['[Content_Types].xml']), docx().subarray(0, docx().length - 10), docx().subarray(0, 40),
      Buffer.from([0x50, 0x4b, 0x03, 0x04])];
    for (const buf of testes) {
      const res = await carregar('mesa', { buf, nome: 'ata.docx', mime: MIME_DOCX });
      expect(res.status).toBe(422);
      expect(res.body.codigo).toBe('formato_invalido');
    }
    expect(objetos.size).toBe(0);
  });

  it('recusa ficheiro vazio', async () => {
    const res = await carregar('mesa', { buf: Buffer.alloc(0) });
    expect(res.status).toBe(422);
    expect(res.body.codigo).toBe('ficheiro_vazio');
    expect(res.body.mensagem).toMatch(/vazio/);
    expect(objetos.size).toBe(0);
  });

  it('recusa ficheiro acima de 10 MB com mensagem em português', async () => {
    const grande = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(10 * 1024 * 1024 + 1, 32)]);
    const res = await carregar('mesa', { buf: grande });
    expect(res.status).toBe(413);
    expect(res.body.codigo).toBe('ficheiro_demasiado_grande');
    expect(res.body.mensagem).toMatch(/10 MB/);
    expect(objetos.size).toBe(0);
  });

  it('exige ficheiro e tipo válido', async () => {
    const sem = await carregar('mesa', { ficheiro: false });
    expect(sem.status).toBe(400);
    const tipo = await carregar('mesa', { tipo: 'inventado' });
    expect(tipo.status).toBe(400);
    expect(tipo.body.campos.tipo).toBeTruthy();
    const semTipo = await carregar('mesa', { tipo: null });
    expect(semTipo.status).toBe(400);
  });

  it('se a inserção falha, apaga o objeto do Storage e devolve erro sem detalhes', async () => {
    falharInsercao = true;
    const res = await carregar('mesa');
    expect(res.status).toBe(500);
    expect(JSON.stringify(res.body)).not.toMatch(/simulada/);
    expect(objetos.size).toBe(0);
    expect(tabelas.documento).toHaveLength(0);
  });
});

describe('GET /api/documentos', () => {
  it('lista só os da associação, mais recentes primeiro, com quem carregou', async () => {
    tabelas.documento.push(
      {
        id: uuid(501), associacao_id: A, tipo: 'ata_ag', titulo: 'Antiga', nome_ficheiro: 'a.pdf', caminho: `${A}/x.pdf`,
        formato: 'pdf', tamanho_bytes: 10, carregado_por: U.mesa.id, carregado_perfil: 'mesa_ag', carregado_em: '2026-11-01T10:00:00Z',
      },
      {
        id: uuid(502), associacao_id: A, tipo: 'ata_direcao', titulo: 'Recente', nome_ficheiro: 'b.docx', caminho: `${A}/y.docx`,
        formato: 'docx', tamanho_bytes: 20, carregado_por: U.ines.id, carregado_perfil: 'direcao', carregado_em: '2026-11-12T10:00:00Z',
      },
      {
        id: uuid(503), associacao_id: B, tipo: 'ata_direcao', titulo: 'Da B', nome_ficheiro: 'c.pdf', caminho: `${B}/z.pdf`,
        formato: 'pdf', tamanho_bytes: 30, carregado_por: U.carla.id, carregado_perfil: 'direcao', carregado_em: '2026-11-10T10:00:00Z',
      },
    );
    const a = await listar('ines');
    expect(a.status).toBe(200);
    expect(a.body.documentos.map((d) => d.titulo)).toEqual(['Recente', 'Antiga']);
    expect(a.body.documentos[0]).toMatchObject({ carregado_por_nome: 'Inês Costa', carregado_perfil: 'direcao', formato: 'docx', tamanho_bytes: 20 });
    expect(JSON.stringify(a.body)).not.toMatch(/caminho|Da B/);
    expect((await listar('mesa')).body.documentos).toHaveLength(2);

    const b = await listar('carla');
    expect(b.body.documentos.map((d) => d.titulo)).toEqual(['Da B']);
  });

  it('um cabeçalho de outra associação não dá acesso', async () => {
    const res = await com(request(app).get('/api/documentos'), 'carla').set('X-Associacao-Id', A);
    expect(res.status).toBe(403);
  });
});

describe('GET /api/documentos: rótulos e limites', () => {
  const doc = (id, tipo, por, perfil) => ({
    id: uuid(id), associacao_id: A, tipo, titulo: 'T', nome_ficheiro: 'a.pdf', caminho: `${A}/${id}.pdf`,
    formato: 'pdf', tamanho_bytes: 10, carregado_por: por, carregado_perfil: perfil, carregado_em: '2026-11-01T10:00:00Z',
  });

  it('a Direção vê o rótulo de uma ata da AG e a Mesa da AG o de uma ata da Direção', async () => {
    tabelas.documento.push(doc(701, 'ata_ag', U.mesa.id, 'mesa_ag'), doc(702, 'ata_direcao', U.ines.id, 'direcao'));
    const d = (await listar('ines')).body.documentos;
    expect(d.find((x) => x.tipo === 'ata_ag').tipo_rotulo).toBe('Ata da Assembleia Geral');
    expect(d.find((x) => x.tipo === 'ata_direcao').tipo_rotulo).toBe('Ata da Direção');
    const m = (await listar('mesa')).body;
    expect(m.documentos.find((x) => x.tipo === 'ata_direcao').tipo_rotulo).toBe('Ata da Direção');
    expect(m.tipos.map((t) => t.valor)).not.toContain('ata_direcao');
  });

  it('inclui o rótulo do perfil e os limites', async () => {
    tabelas.documento.push(doc(701, 'ata_ag', U.mesa.id, 'mesa_ag'), doc(702, 'plano_atividades', U.ines.id, 'direcao'));
    const res = await listar('ines');
    const rot = Object.fromEntries(res.body.documentos.map((x) => [x.carregado_perfil, x.carregado_perfil_rotulo]));
    expect(rot).toEqual({ mesa_ag: 'Mesa da AG', direcao: 'Direção' });
    expect(res.body.limites).toEqual({
      tamanho_maximo_bytes: 10485760,
      formatos: [{ extensao: 'pdf', rotulo: 'PDF' }, { extensao: 'docx', rotulo: 'DOCX' }],
      titulo_maximo: 150,
    });
  });

  it('o POST devolve também os rótulos', async () => {
    const res = await carregar('mesa', { tipo: 'ata_ag' });
    expect(res.body.documento.tipo_rotulo).toBe('Ata da Assembleia Geral');
    expect(res.body.documento.carregado_perfil_rotulo).toBe('Mesa da AG');
  });
});

describe('GET /api/documentos/:id/ficheiro', () => {
  beforeEach(() => {
    tabelas.documento.push(
      {
        id: uuid(601), associacao_id: A, tipo: 'ata_ag', titulo: 'A', nome_ficheiro: 'a.pdf', caminho: `${A}/seg.pdf`,
        formato: 'pdf', tamanho_bytes: 10, carregado_por: U.mesa.id, carregado_perfil: 'mesa_ag', carregado_em: '2026-11-01T10:00:00Z',
      },
    );
  });

  it('devolve URL assinado de 60 s e nunca o caminho interno', async () => {
    const res = await com(request(app).get(`/api/documentos/${uuid(601)}/ficheiro`), 'mesa');
    expect(res.status).toBe(200);
    expect(Object.keys(res.body)).toEqual(['url']);
    expect(res.body.url).toMatch(/^https:\/\//);
    expect(urls).toEqual([{ caminho: `${A}/seg.pdf`, segundos: 60 }]);
  });

  it('documento de outra associação dá 404 e não gera URL', async () => {
    const res = await com(request(app).get(`/api/documentos/${uuid(601)}/ficheiro`), 'carla');
    expect(res.status).toBe(404);
    expect(res.body.mensagem).toBeTruthy();
    expect(urls).toHaveLength(0);
  });

  it('id inválido ou inexistente dá 404', async () => {
    expect((await com(request(app).get('/api/documentos/abc/ficheiro'), 'ines')).status).toBe(404);
    expect((await com(request(app).get(`/api/documentos/${uuid(999)}/ficheiro`), 'ines')).status).toBe(404);
  });
});
