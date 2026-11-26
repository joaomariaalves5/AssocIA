import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import { criarGeminiPorAmbiente, lerDocumento as lerComIA } from '../ia/index.js';
import { exigirMembro, exigirPerfil } from './permissoes.js';
import { hojeEmPortugal } from './urgencia.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const BUCKET = 'documentos';
export const TAMANHO_MAXIMO = 10 * 1024 * 1024;
export const DURACAO_URL_SEGUNDOS = 60;

export const TIPOS_DOCUMENTO = [
  { valor: 'ata_ag', rotulo: 'Ata da Assembleia Geral' },
  { valor: 'ata_direcao', rotulo: 'Ata da Direção' },
  { valor: 'plano_atividades', rotulo: 'Plano de atividades' },
  { valor: 'relatorio_contas', rotulo: 'Relatório de contas' },
];

/** Matriz de permissões: que tipos cada perfil pode carregar. O Colaborador não tem acesso. */
export const TIPOS_POR_PERFIL = {
  mesa_ag: ['ata_ag', 'plano_atividades', 'relatorio_contas'],
  direcao: ['ata_direcao', 'plano_atividades', 'relatorio_contas'],
};

const FORMATOS = {
  pdf: { rotulo: 'PDF', mime: 'application/pdf' },
  docx: { rotulo: 'DOCX', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
};

export const TITULO_MAXIMO = 150;
export const DESCRICAO_MAXIMA = 300;

const ROTULO_PERFIL = { direcao: 'Direção', mesa_ag: 'Mesa da AG' };

/** Lê o diretório central do ZIP e devolve os nomes das entradas, ou null se estiver malformado. */
function entradasZip(buf) {
  try {
    const minimo = Math.max(0, buf.length - 22 - 0xffff);
    let eocd = -1;
    for (let i = buf.length - 22; i >= minimo; i--) {
      if (buf.readUInt32LE(i) === 0x06054b50) {
        eocd = i;
        break;
      }
    }
    if (eocd < 0) return null;
    const total = buf.readUInt16LE(eocd + 10);
    let pos = buf.readUInt32LE(eocd + 16);
    const nomes = [];
    for (let n = 0; n < total; n++) {
      if (pos + 46 > buf.length || buf.readUInt32LE(pos) !== 0x02014b50) return null;
      const tamNome = buf.readUInt16LE(pos + 28);
      const tamExtra = buf.readUInt16LE(pos + 30);
      const tamComent = buf.readUInt16LE(pos + 32);
      if (pos + 46 + tamNome > buf.length) return null;
      nomes.push(buf.toString('utf8', pos + 46, pos + 46 + tamNome));
      pos += 46 + tamNome + tamExtra + tamComent;
    }
    return nomes;
  } catch {
    return null;
  }
}

function eDocxValido(buf) {
  const nomes = entradasZip(buf);
  return Boolean(nomes && nomes.includes('[Content_Types].xml') && nomes.includes('word/document.xml'));
}

const MSG = {
  pedido: 'Pedido inválido.',
  semFicheiro: 'Escolha um ficheiro para carregar.',
  vazio: 'O ficheiro está vazio.',
  grande: 'O ficheiro é demasiado grande. O tamanho máximo é 10 MB.',
  formato: 'Formato não suportado. Carregue um ficheiro PDF (com texto) ou DOCX.',
  tipo: 'Escolha o tipo de documento.',
  tipoProibido: 'O seu perfil não permite carregar este tipo de documento.',
  titulo: `O título deve ter no máximo ${TITULO_MAXIMO} carateres.`,
  inexistente: 'Este documento não existe.',
  falhaCarregar: 'Não foi possível carregar o documento. Tente novamente.',
  semPermissaoLer: 'Só pode ler os documentos que carregou.',
  jaLido: 'Este documento já foi lido.',
  falhaLeitura: 'Não foi possível ler o documento.',
  semPermissaoDecidir: 'Só pode decidir as propostas dos documentos que carregou.',
  propostaInexistente: 'Esta proposta não existe.',
  propostaDecidida: 'Esta proposta já foi decidida.',
  descricao: 'Indique a descrição do prazo.',
  descricaoGrande: `A descrição deve ter no máximo ${DESCRICAO_MAXIMA} carateres.`,
  data: 'Indique uma data válida (AAAA-MM-DD).',
  semAlteracoes: 'Indique a descrição ou a data a alterar.',
  semPermissaoEliminar: 'Não tem permissão para eliminar este documento.',
};

const ESTADO_POR_CODIGO_LEITURA = {
  sem_texto: 422,
  formato_invalido: 422,
  gemini_falhou: 502,
  resposta_invalida: 502,
};
const MSG_SEM_TEXTO =
  'Não foi possível ler o documento: não tem texto selecionável. Os PDF digitalizados (imagens) não são suportados.';

/**
 * Leitor por defeito, com o cliente Gemini criado só no primeiro uso.
 * server/ia é importado no arranque, nunca a meio de um pedido: no Windows, a primeira leitura
 * de um ficheiro vigiado pode reiniciar o servidor de desenvolvimento e cortar o pedido.
 */
function leitorPorDefeito() {
  let gemini;
  return async (args) => {
    gemini ??= criarGeminiPorAmbiente();
    return lerComIA({ ...args, gemini: args.gemini ?? gemini });
  };
}

/**
 * Regista a causa de uma leitura falhada, sem dados do documento: numa resposta inválida,
 * a mensagem da causa pode citar o texto devolvido pela IA, por isso não é registada.
 */
function registarFalhaLeitura(documentoId, e) {
  const codigo = e?.codigo ?? e?.code ?? 'sem_codigo';
  const causa = e?.codigo === 'resposta_invalida' ? '' : (e?.cause?.message ?? e?.message ?? '');
  console.error(`Leitura do documento ${documentoId} falhou (${codigo}). ${causa}`.trim());
}

const erro = (res, estado, mensagem, codigo, extra = {}) =>
  res.status(estado).json({ estado: 'erro', mensagem, codigo, ...extra });

/** Tipos que o conjunto de perfis pode carregar (união), pela ordem de TIPOS_DOCUMENTO. */
export function tiposPermitidos(perfis) {
  const validos = new Set(perfis.flatMap((p) => TIPOS_POR_PERFIL[p] ?? []));
  return TIPOS_DOCUMENTO.filter((t) => validos.has(t.valor));
}

/** Perfil que dá permissão para o tipo. Se houver mais do que um, a Direção prevalece. */
export function perfilParaTipo(perfis, tipo) {
  if (perfis.includes('direcao') && TIPOS_POR_PERFIL.direcao.includes(tipo)) return 'direcao';
  if (perfis.includes('mesa_ag') && TIPOS_POR_PERFIL.mesa_ag.includes(tipo)) return 'mesa_ag';
  return null;
}

/** Deteta o formato pela assinatura do conteúdo, nunca só pela extensão. */
export function detetarFormato(buf) {
  if (buf.length >= 5 && buf.subarray(0, 5).toString('latin1') === '%PDF-') return 'pdf';
  if (buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04 && eDocxValido(buf)) {
    return 'docx';
  }
  return null;
}

function nomeLimpo(original) {
  // O multer entrega o nome em latin1; recupera os acentos (UTF-8).
  let nome = Buffer.from(String(original ?? ''), 'latin1').toString('utf8');
  if (nome.includes('�')) nome = String(original ?? '');
  nome = nome.split(/[\\/]/).pop().replace(/\p{Cc}/gu, '').trim();
  return nome.slice(0, 200);
}

const semExtensao = (nome) => nome.replace(/\.[^.]*$/, '');

const CAMPOS = 'id, tipo, titulo, nome_ficheiro, formato, tamanho_bytes, carregado_por, carregado_perfil, carregado_em, estado_leitura, leitura_em';

function documentoPublico(d, nomes = new Map(), totais = new Map(), prazos = new Map()) {
  return {
    id: d.id,
    tipo: d.tipo,
    tipo_rotulo: TIPOS_DOCUMENTO.find((t) => t.valor === d.tipo)?.rotulo ?? null,
    titulo: d.titulo,
    nome_ficheiro: d.nome_ficheiro,
    formato: d.formato,
    tamanho_bytes: Number(d.tamanho_bytes),
    carregado_por: d.carregado_por ?? null,
    carregado_por_nome: d.carregado_por ? (nomes.get(d.carregado_por) ?? null) : null,
    carregado_perfil: d.carregado_perfil ?? null,
    carregado_perfil_rotulo: ROTULO_PERFIL[d.carregado_perfil] ?? null,
    carregado_em: d.carregado_em,
    estado_leitura: d.estado_leitura ?? 'por_ler',
    leitura_em: d.leitura_em ?? null,
    total_propostas: totais.get(d.id) ?? 0,
    total_prazos: prazos.get(d.id) ?? 0,
  };
}

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

function dataValida(v) {
  if (typeof v !== 'string') return false;
  const m = ISO.exec(v);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

/** Valida descrição e data opcionais. Devolve os valores válidos e as mensagens de erro por campo. */
function validarEdicao(corpo) {
  const c = corpo && typeof corpo === 'object' && !Array.isArray(corpo) ? corpo : {};
  const valores = {};
  const campos = {};
  if (c.descricao !== undefined) {
    const d = typeof c.descricao === 'string' ? c.descricao.trim() : '';
    if (!d) campos.descricao = MSG.descricao;
    else if (d.length > DESCRICAO_MAXIMA) campos.descricao = MSG.descricaoGrande;
    else valores.descricao = d;
  }
  if (c.data !== undefined) {
    if (dataValida(c.data)) valores.data = c.data;
    else campos.data = MSG.data;
  }
  return { valores, campos };
}

const CAMPOS_PRAZO =
  'id, documento_id, proposta_id, descricao, data, trecho_origem, confirmado_por, confirmado_perfil, confirmado_em';

const CAMPOS_PROPOSTA = 'id, documento_id, descricao, data, trecho_origem, inferida, estado, criado_em';

function propostaPublica(p) {
  return {
    id: p.id,
    documento_id: p.documento_id,
    descricao: p.descricao,
    data: p.data,
    trecho_origem: p.trecho_origem,
    // Uma proposta confirmada foi verificada por uma pessoa: já não leva o aviso "verifique".
    inferida: p.estado === 'confirmada' ? false : Boolean(p.inferida),
    estado: p.estado,
    criado_em: p.criado_em ?? null,
  };
}

function prazoPublico(p, nomes = new Map()) {
  return {
    id: p.id,
    documento_id: p.documento_id,
    proposta_id: p.proposta_id,
    descricao: p.descricao,
    data: p.data,
    trecho_origem: p.trecho_origem,
    confirmado_por: p.confirmado_por,
    confirmado_por_nome: nomes.get(p.confirmado_por) ?? null,
    confirmado_perfil: p.confirmado_perfil,
    confirmado_perfil_rotulo: ROTULO_PERFIL[p.confirmado_perfil] ?? null,
    confirmado_em: p.confirmado_em,
  };
}

export function criarRotasDocumentos(supabase, { lerDocumento, gemini, hoje = () => hojeEmPortugal() } = {}) {
  const ler = lerDocumento ?? leitorPorDefeito();
  const router = Router();
  const membro = exigirMembro(supabase);
  const acesso = exigirPerfil('direcao', 'mesa_ag');
  const carregarMulter = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: TAMANHO_MAXIMO, files: 1, fields: 10, parts: 12 },
  }).single('ficheiro');

  async function lerNomes(ids) {
    const unicos = [...new Set(ids.filter(Boolean))];
    if (unicos.length === 0) return new Map();
    const { data, error } = await supabase.from('utilizador').select('id, nome').in('id', unicos);
    if (error) throw error;
    return new Map((data ?? []).map((u) => [u.id, u.nome]));
  }

  async function contarPropostas(ids) {
    const totais = new Map();
    if (ids.length === 0) return totais;
    const { data, error } = await supabase.from('proposta_prazo').select('documento_id').eq('estado', 'pendente').in('documento_id', ids);
    if (error) throw error;
    for (const p of data ?? []) totais.set(p.documento_id, (totais.get(p.documento_id) ?? 0) + 1);
    return totais;
  }

  /** Prazos já confirmados a partir de cada documento: saem do calendário se ele for eliminado. */
  async function contarPrazos(ids) {
    const totais = new Map();
    if (ids.length === 0) return totais;
    const { data, error } = await supabase.from('prazo_documento').select('documento_id').in('documento_id', ids);
    if (error) throw error;
    for (const p of data ?? []) totais.set(p.documento_id, (totais.get(p.documento_id) ?? 0) + 1);
    return totais;
  }

  /**
   * Carrega o documento da associação do utilizador e aplica a regra de acesso à leitura:
   * Direção qualquer um; Mesa da AG só os que carregou. Responde e devolve null se não houver acesso.
   */
  async function documentoParaLeitura(req, res, mensagemSemPermissao = MSG.semPermissaoLer) {
    if (!UUID.test(req.params.id)) {
      erro(res, 404, MSG.inexistente, 'documento_nao_encontrado');
      return null;
    }
    const { data: doc, error } = await supabase
      .from('documento')
      .select('id, tipo, caminho, formato, carregado_por, estado_leitura')
      .eq('id', req.params.id.toLowerCase())
      .eq('associacao_id', req.membro.associacaoId)
      .maybeSingle();
    if (error) throw error;
    if (!doc) {
      erro(res, 404, MSG.inexistente, 'documento_nao_encontrado');
      return null;
    }
    const eDirecao = req.membro.perfis.includes('direcao');
    if (!eDirecao && doc.carregado_por !== req.utilizador.id) {
      erro(res, 403, mensagemSemPermissao, 'sem_permissao');
      return null;
    }
    return doc;
  }

  function receber(req, res, next) {
    carregarMulter(req, res, (e) => {
      if (!e) return next();
      if (e instanceof multer.MulterError && e.code === 'LIMIT_FILE_SIZE') {
        return erro(res, 413, MSG.grande, 'ficheiro_demasiado_grande');
      }
      return erro(res, 400, MSG.pedido, 'pedido_invalido');
    });
  }

  // Tipos que o utilizador pode carregar (para o ecrã). Antes de /:id.
  router.get('/tipos', membro, acesso, (req, res) => {
    res.json({ tipos: tiposPermitidos(req.membro.perfis) });
  });

  router.post('/', membro, acesso, receber, async (req, res, next) => {
    let caminho = null;
    let enviado = false;
    try {
      const corpo = req.body ?? {};
      const tipo = typeof corpo.tipo === 'string' ? corpo.tipo : '';
      if (!TIPOS_DOCUMENTO.some((t) => t.valor === tipo)) {
        return erro(res, 400, MSG.tipo, 'dados_invalidos', { campos: { tipo: MSG.tipo } });
      }
      const perfil = perfilParaTipo(req.membro.perfis, tipo);
      if (!perfil) return erro(res, 403, MSG.tipoProibido, 'sem_permissao');

      const f = req.file;
      if (!f) return erro(res, 400, MSG.semFicheiro, 'dados_invalidos', { campos: { ficheiro: MSG.semFicheiro } });
      if (f.size === 0 || f.buffer.length === 0) {
        return erro(res, 422, MSG.vazio, 'ficheiro_vazio', { campos: { ficheiro: MSG.vazio } });
      }
      if (f.size > TAMANHO_MAXIMO) return erro(res, 413, MSG.grande, 'ficheiro_demasiado_grande');

      const nome = nomeLimpo(f.originalname);
      const extensao = (nome.match(/\.([^.]+)$/)?.[1] ?? '').toLowerCase();
      const formato = detetarFormato(f.buffer);
      const mime = String(f.mimetype ?? '').toLowerCase();
      if (!formato || extensao !== formato || mime !== FORMATOS[formato].mime) {
        return erro(res, 422, MSG.formato, 'formato_invalido', { campos: { ficheiro: MSG.formato } });
      }

      let titulo = typeof corpo.titulo === 'string' ? corpo.titulo.trim() : '';
      if (!titulo) titulo = semExtensao(nome).trim() || 'Documento';
      if (titulo.length > TITULO_MAXIMO) return erro(res, 400, MSG.titulo, 'dados_invalidos', { campos: { titulo: MSG.titulo } });

      const assocId = req.membro.associacaoId;
      caminho = `${assocId}/${randomUUID()}.${formato}`;
      const { error: eUp } = await supabase.storage
        .from(BUCKET)
        .upload(caminho, f.buffer, { contentType: FORMATOS[formato].mime, upsert: false });
      if (eUp) throw eUp;
      enviado = true;

      const { data, error: eIns } = await supabase
        .from('documento')
        .insert({
          associacao_id: assocId,
          tipo,
          titulo,
          nome_ficheiro: nome,
          caminho,
          formato,
          tamanho_bytes: f.size,
          carregado_por: req.utilizador.id,
          carregado_perfil: perfil,
          carregado_em: new Date().toISOString(),
        })
        .select(CAMPOS)
        .single();
      if (eIns || !data) throw eIns ?? new Error('inserção sem resultado');

      const nomes = await lerNomes([data.carregado_por]);
      return res.status(201).json({ documento: { ...documentoPublico(data, nomes), pode_eliminar: true } });
    } catch (e) {
      if (enviado && caminho) {
        // Sem ficheiros órfãos: se a base de dados falhou, apaga o objeto.
        try {
          await supabase.storage.from(BUCKET).remove([caminho]);
        } catch {
          /* melhor esforço */
        }
      }
      return next(e);
    }
  });

  router.get('/', membro, acesso, async (req, res, next) => {
    try {
      const { data, error } = await supabase
        .from('documento')
        .select(CAMPOS)
        .eq('associacao_id', req.membro.associacaoId)
        .order('carregado_em', { ascending: false });
      if (error) throw error;
      const linhas = data ?? [];
      const nomes = await lerNomes(linhas.map((d) => d.carregado_por));
      const totais = await contarPropostas(linhas.map((d) => d.id));
      const prazos = await contarPrazos(linhas.map((d) => d.id));
      return res.json({
        documentos: linhas.map((d) => ({
          ...documentoPublico(d, nomes, totais, prazos),
          pode_eliminar: perfilParaTipo(req.membro.perfis, d.tipo) !== null,
        })),
        tipos: tiposPermitidos(req.membro.perfis),
        limites: {
          tamanho_maximo_bytes: TAMANHO_MAXIMO,
          formatos: Object.entries(FORMATOS).map(([extensao, f]) => ({ extensao, rotulo: f.rotulo })),
          titulo_maximo: TITULO_MAXIMO,
        },
      });
    } catch (e) {
      return next(e);
    }
  });

  // Elimina quem pode carregar esse tipo. A base de dados apaga em cascata as propostas,
  // os prazos confirmados a partir do documento e o registo dos alertas desses prazos.
  router.delete('/:id', membro, acesso, async (req, res, next) => {
    try {
      if (!UUID.test(req.params.id)) return erro(res, 404, MSG.inexistente, 'documento_nao_encontrado');
      const id = req.params.id.toLowerCase();
      const { data: doc, error } = await supabase
        .from('documento')
        .select('id, tipo, caminho')
        .eq('id', id)
        .eq('associacao_id', req.membro.associacaoId)
        .maybeSingle();
      if (error) throw error;
      if (!doc) return erro(res, 404, MSG.inexistente, 'documento_nao_encontrado');
      if (!perfilParaTipo(req.membro.perfis, doc.tipo)) {
        return erro(res, 403, MSG.semPermissaoEliminar, 'sem_permissao');
      }
      // Primeiro o ficheiro: se algo falhar, a linha continua lá e pode tentar-se de novo,
      // sem ficar um ficheiro órfão no Storage.
      const { error: eFicheiro } = await supabase.storage.from(BUCKET).remove([doc.caminho]);
      if (eFicheiro) throw eFicheiro;
      const { error: eApagar } = await supabase
        .from('documento')
        .delete()
        .eq('id', id)
        .eq('associacao_id', req.membro.associacaoId);
      if (eApagar) throw eApagar;
      return res.json({ estado: 'ok', documento_id: id });
    } catch (e) {
      return next(e);
    }
  });

  router.post('/:id/ler', membro, acesso, async (req, res, next) => {
    let doc;
    try {
      doc = await documentoParaLeitura(req, res);
      if (!doc) return undefined;
      if (doc.estado_leitura === 'lido') return erro(res, 409, MSG.jaLido, 'documento_ja_lido');
    } catch (e) {
      return next(e);
    }
    try {
      const { data: ficheiro, error: eDown } = await supabase.storage.from(BUCKET).download(doc.caminho);
      if (eDown || !ficheiro) throw eDown ?? new Error('sem ficheiro');
      const buffer = Buffer.from(await ficheiro.arrayBuffer());
      const formato = detetarFormato(buffer) ?? doc.formato;
      const propostas = await ler({ buffer, formato, tipo: doc.tipo, hoje: hoje(), gemini });
      const { error: eRpc } = await supabase.rpc('substituir_propostas_documento', {
        p_documento: doc.id,
        p_propostas: propostas,
      });
      if (eRpc) throw eRpc;
      const { data, error: eLer } = await supabase
        .from('proposta_prazo')
        .select(CAMPOS_PROPOSTA)
        .eq('documento_id', doc.id)
        .order('data', { ascending: true });
      if (eLer) throw eLer;
      return res.json({
        estado: 'ok',
        documento_id: doc.id,
        estado_leitura: 'lido',
        propostas: (data ?? []).map(propostaPublica),
      });
    } catch (e) {
      registarFalhaLeitura(doc.id, e);
      try {
        await supabase
          .from('documento')
          .update({ estado_leitura: 'falhou', leitura_em: new Date().toISOString() })
          .eq('id', doc.id)
          .eq('associacao_id', req.membro.associacaoId);
      } catch {
        /* melhor esforço */
      }
      const estado = ESTADO_POR_CODIGO_LEITURA[e?.codigo];
      if (!estado) return erro(res, 500, MSG.falhaLeitura, 'leitura_falhou');
      const mensagem =
        e.codigo === 'sem_texto' ? MSG_SEM_TEXTO : typeof e.message === 'string' && e.message ? e.message : MSG.falhaLeitura;
      return erro(res, estado, mensagem, e.codigo);
    }
  });

  router.get('/:id/propostas', membro, acesso, async (req, res, next) => {
    try {
      const doc = await documentoParaLeitura(req, res);
      if (!doc) return undefined;
      const { data, error } = await supabase
        .from('proposta_prazo')
        .select(CAMPOS_PROPOSTA)
        .eq('documento_id', doc.id)
        .eq('associacao_id', req.membro.associacaoId)
        .eq('estado', 'pendente')
        .order('data', { ascending: true });
      if (error) throw error;
      return res.json({
        documento_id: doc.id,
        estado_leitura: doc.estado_leitura,
        propostas: (data ?? []).map(propostaPublica),
      });
    } catch (e) {
      return next(e);
    }
  });

  /** Documento e proposta pendente, com as regras de acesso. Responde e devolve null se não puder continuar. */
  async function propostaParaDecidir(req, res) {
    const doc = await documentoParaLeitura(req, res, MSG.semPermissaoDecidir);
    if (!doc) return null;
    if (!UUID.test(req.params.pid)) {
      erro(res, 404, MSG.propostaInexistente, 'proposta_nao_encontrada');
      return null;
    }
    const { data: prop, error } = await supabase
      .from('proposta_prazo')
      .select(CAMPOS_PROPOSTA)
      .eq('id', req.params.pid.toLowerCase())
      .eq('documento_id', doc.id)
      .eq('associacao_id', req.membro.associacaoId)
      .maybeSingle();
    if (error) throw error;
    if (!prop) {
      erro(res, 404, MSG.propostaInexistente, 'proposta_nao_encontrada');
      return null;
    }
    if (prop.estado !== 'pendente') {
      erro(res, 409, MSG.propostaDecidida, 'proposta_ja_decidida');
      return null;
    }
    return { doc, prop };
  }

  const perfilDecisao = (req) => (req.membro.perfis.includes('direcao') ? 'direcao' : 'mesa_ag');

  router.patch('/:id/propostas/:pid', membro, acesso, async (req, res, next) => {
    try {
      const alvo = await propostaParaDecidir(req, res);
      if (!alvo) return undefined;
      const { valores, campos } = validarEdicao(req.body);
      if (Object.keys(campos).length > 0) {
        return erro(res, 400, Object.values(campos)[0], 'dados_invalidos', { campos });
      }
      if (Object.keys(valores).length === 0) return erro(res, 400, MSG.semAlteracoes, 'dados_invalidos');
      // Passou a ser verificada por uma pessoa: deixa de ser "inferida".
      const { data, error } = await supabase
        .from('proposta_prazo')
        .update({ ...valores, inferida: false })
        .eq('id', alvo.prop.id)
        .eq('associacao_id', req.membro.associacaoId)
        .eq('estado', 'pendente')
        .select(CAMPOS_PROPOSTA)
        .maybeSingle();
      if (error) throw error;
      if (!data) return erro(res, 409, MSG.propostaDecidida, 'proposta_ja_decidida');
      return res.json({ proposta: propostaPublica(data) });
    } catch (e) {
      return next(e);
    }
  });

  router.post('/:id/propostas/:pid/confirmar', membro, acesso, async (req, res, next) => {
    try {
      const alvo = await propostaParaDecidir(req, res);
      if (!alvo) return undefined;
      const { valores, campos } = validarEdicao(req.body);
      if (Object.keys(campos).length > 0) {
        return erro(res, 400, Object.values(campos)[0], 'dados_invalidos', { campos });
      }
      const final = {
        descricao: valores.descricao ?? alvo.prop.descricao,
        data: valores.data ?? alvo.prop.data,
      };
      const { data: prazoId, error: eRpc } = await supabase.rpc('confirmar_proposta', {
        p_proposta: alvo.prop.id,
        p_utilizador: req.utilizador.id,
        p_perfil: perfilDecisao(req),
        p_descricao: final.descricao,
        p_data: final.data,
      });
      if (eRpc) {
        const porCodigo = {
          AS015: [409, MSG.propostaDecidida, 'proposta_ja_decidida'],
          P0002: [404, MSG.propostaInexistente, 'proposta_nao_encontrada'],
          42501: [403, MSG.semPermissaoDecidir, 'sem_permissao'],
          22023: [400, MSG.pedido, 'dados_invalidos'],
        }[String(eRpc.code)];
        if (porCodigo) return erro(res, ...porCodigo);
        throw eRpc;
      }
      try {
        await supabase.from('proposta_prazo').update({ inferida: false }).eq('id', alvo.prop.id);
      } catch {
        /* melhor esforço: a resposta já devolve inferida=false nas confirmadas */
      }
      const { data: prazo, error: ePrazo } = await supabase
        .from('prazo_documento')
        .select(CAMPOS_PRAZO)
        .eq('id', prazoId)
        .eq('associacao_id', req.membro.associacaoId)
        .maybeSingle();
      if (ePrazo || !prazo) throw ePrazo ?? new Error('prazo sem resultado');
      const nomes = await lerNomes([prazo.confirmado_por]);
      return res.status(201).json({
        prazo: prazoPublico(prazo, nomes),
        proposta: propostaPublica({ ...alvo.prop, ...final, estado: 'confirmada' }),
      });
    } catch (e) {
      return next(e);
    }
  });

  router.post('/:id/propostas/:pid/rejeitar', membro, acesso, async (req, res, next) => {
    try {
      const alvo = await propostaParaDecidir(req, res);
      if (!alvo) return undefined;
      const { data, error } = await supabase
        .from('proposta_prazo')
        .update({
          estado: 'rejeitada',
          decidido_por: req.utilizador.id,
          decidido_perfil: perfilDecisao(req),
          decidido_em: new Date().toISOString(),
        })
        .eq('id', alvo.prop.id)
        .eq('associacao_id', req.membro.associacaoId)
        .eq('estado', 'pendente')
        .select(`${CAMPOS_PROPOSTA}, decidido_por, decidido_perfil`)
        .maybeSingle();
      if (error) throw error;
      if (!data) return erro(res, 409, MSG.propostaDecidida, 'proposta_ja_decidida');
      const nomes = await lerNomes([data.decidido_por]);
      return res.json({
        proposta: {
          ...propostaPublica(data),
          decidido_por_nome: nomes.get(data.decidido_por) ?? null,
          decidido_perfil_rotulo: ROTULO_PERFIL[data.decidido_perfil] ?? null,
        },
      });
    } catch (e) {
      return next(e);
    }
  });

  router.get('/:id/ficheiro', membro, acesso, async (req, res, next) => {
    try {
      if (!UUID.test(req.params.id)) return erro(res, 404, MSG.inexistente, 'documento_nao_encontrado');
      const { data: doc, error } = await supabase
        .from('documento')
        .select('id, caminho')
        .eq('id', req.params.id.toLowerCase())
        .eq('associacao_id', req.membro.associacaoId)
        .maybeSingle();
      if (error) throw error;
      if (!doc) return erro(res, 404, MSG.inexistente, 'documento_nao_encontrado');

      const { data, error: eUrl } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(doc.caminho, DURACAO_URL_SEGUNDOS);
      if (eUrl || !data?.signedUrl) throw eUrl ?? new Error('sem url');
      return res.json({ url: data.signedUrl });
    } catch (e) {
      return next(e);
    }
  });

  return router;
}
