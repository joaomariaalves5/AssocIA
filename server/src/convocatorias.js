// AS-25: convocatórias da Assembleia Geral (rascunhos) e antecedência exigida pelos estatutos.
// O servidor usa service_role (a RLS não se aplica): perfil e associação validam-se aqui.
// "enviar_ate" e "socios_com_voto" calculam-se em cada pedido, não se gravam.
import { Router } from 'express';
import { exigirMembro, exigirPerfil } from './permissoes.js';
import { dataValida, ROTULO_PERFIL_PRAZO as ROTULO_PERFIL } from './prazos.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const ORGAO = 'assembleia_geral';
const DIA_MS = 86_400_000;
const MAX_LOCAL = 200;
const MAX_PONTOS = 30;
const MAX_PONTO = 300;

const MSG = {
  corrigir: 'Corrija os campos assinalados.',
  pedido: 'Pedido inválido.',
  inexistente: 'Esta convocatória não existe.',
  nada: 'Indique o que quer alterar.',
  antecedencia: 'Indique um número inteiro de dias entre 1 e 60.',
};

const erro = (res, estado, mensagem, codigo, extra = {}) =>
  res.status(estado).json({ estado: 'erro', mensagem, codigo, ...extra });

const corpoObjeto = (c) => c !== null && typeof c === 'object' && !Array.isArray(c);

const um = (v) => (Array.isArray(v) ? v[0] : v);

/** Data da AG menos a antecedência, em dias de calendário (em UTC, sem efeitos do fuso). */
export function enviarAte(data, dias) {
  return new Date(Date.parse(`${data}T00:00:00Z`) - dias * DIA_MS).toISOString().slice(0, 10);
}

/** Devolve { pontos } (sem espaços nas pontas) ou { mensagem }. */
function validarOrdemTrabalhos(v) {
  if (!Array.isArray(v) || v.length === 0) return { mensagem: 'Indique pelo menos um ponto da ordem de trabalhos.' };
  if (v.length > MAX_PONTOS) return { mensagem: `Use no máximo ${MAX_PONTOS} pontos.` };
  const pontos = v.map((p) => (typeof p === 'string' ? p.trim() : ''));
  const vazio = pontos.findIndex((p) => !p);
  if (vazio !== -1) return { mensagem: `Preencha o ponto ${vazio + 1} ou retire-o.` };
  const longo = pontos.findIndex((p) => p.length > MAX_PONTO);
  if (longo !== -1) return { mensagem: `O ponto ${longo + 1} tem mais de ${MAX_PONTO} carateres.` };
  return { pontos };
}

/**
 * Valida data, hora, local e ordem de trabalhos. Com parcial=true só valida os campos presentes.
 * Os restantes campos do corpo (criado_por, associacao_id, estado, ...) são ignorados.
 */
export function validarConvocatoria(corpo, { parcial = false } = {}) {
  const campos = {};
  const valores = {};
  const presente = (c) => !parcial || corpo[c] !== undefined;

  // O órgão é sempre a Assembleia Geral (valor por omissão na base de dados).
  if (corpo.orgao !== undefined && corpo.orgao !== ORGAO) {
    campos.orgao = 'Só é possível preparar convocatórias da Assembleia Geral.';
  }
  if (presente('data')) {
    if (!dataValida(corpo.data)) campos.data = 'Indique uma data válida.';
    else valores.data = corpo.data;
  }
  if (presente('hora')) {
    if (typeof corpo.hora !== 'string' || !HORA.test(corpo.hora)) campos.hora = 'Indique uma hora válida.';
    else valores.hora = corpo.hora;
  }
  if (presente('local')) {
    const t = typeof corpo.local === 'string' ? corpo.local.trim() : '';
    if (!t) campos.local = 'Indique o local da reunião.';
    else if (t.length > MAX_LOCAL) campos.local = `Use no máximo ${MAX_LOCAL} carateres.`;
    else valores.local = t;
  }
  if (presente('ordem_trabalhos')) {
    const { pontos, mensagem } = validarOrdemTrabalhos(corpo.ordem_trabalhos);
    if (mensagem) campos.ordem_trabalhos = mensagem;
    else valores.ordem_trabalhos = pontos;
  }

  if (Object.keys(campos).length > 0) return { campos };
  return { valores };
}

const CAMPOS_CONVOCATORIA =
  'id, orgao, data, hora, local, ordem_trabalhos, estado, criado_por, criado_perfil, criado_em, atualizado_em';

function convocatoriaPublica(c, dias, nomes) {
  return {
    id: c.id,
    orgao: c.orgao,
    data: c.data,
    hora: String(c.hora).slice(0, 5), // a base de dados devolve "HH:MM:SS"
    local: c.local,
    ordem_trabalhos: c.ordem_trabalhos,
    estado: c.estado,
    enviar_ate: enviarAte(c.data, dias),
    criado_por_nome: nomes.get(c.criado_por) ?? null,
    criado_perfil: c.criado_perfil,
    criado_perfil_rotulo: ROTULO_PERFIL[c.criado_perfil] ?? null,
    criado_em: c.criado_em,
    atualizado_em: c.atualizado_em,
  };
}

export function criarRotasConvocatorias(supabase) {
  const router = Router();
  const membro = exigirMembro(supabase);
  // Ler e escrever: só Direção e Mesa da AG.
  const gerir = exigirPerfil('direcao', 'mesa_ag');

  async function lerAssociacao(assocId) {
    const { data, error } = await supabase
      .from('associacao')
      .select('nome, antecedencia_convocatoria_dias, concelho:concelho_id(nome)')
      .eq('id', assocId)
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Associação do membro não encontrada.');
    return {
      nome: data.nome,
      concelho: um(data.concelho)?.nome ?? null,
      dias: data.antecedencia_convocatoria_dias,
    };
  }

  /** Conta na vista (sem trazer linhas, por isso não é afetada pelo limite de linhas da API). */
  async function contarVotantes(assocId) {
    const { count, error } = await supabase
      .from('socio_com_voto')
      .select('id', { count: 'exact', head: true })
      .eq('associacao_id', assocId);
    if (error) throw error;
    if (typeof count !== 'number') throw new Error('Contagem de sócios com voto indisponível.');
    return count;
  }

  async function nomesDosAutores(convocatorias) {
    const ids = [...new Set(convocatorias.map((c) => c.criado_por))];
    if (ids.length === 0) return new Map();
    const { data, error } = await supabase.from('utilizador').select('id, nome').in('id', ids);
    if (error) throw error;
    return new Map((data ?? []).map((u) => [u.id, u.nome]));
  }

  /** Resposta de consultar, criar e editar. */
  async function resposta(assocId, c) {
    const [associacao, socios, nomes] = await Promise.all([
      lerAssociacao(assocId),
      contarVotantes(assocId),
      nomesDosAutores([c]),
    ]);
    return {
      convocatoria: convocatoriaPublica(c, associacao.dias, nomes),
      antecedencia_dias: associacao.dias,
      socios_com_voto: socios,
    };
  }

  /** Convocatória da associação do membro. Responde 404 (não existe ou é de outra) e devolve null. */
  async function convocatoriaDoMembro(req, res) {
    const naoExiste = () => {
      erro(res, 404, MSG.inexistente, 'convocatoria_nao_encontrada');
      return null;
    };
    if (!UUID.test(req.params.id)) return naoExiste();
    const { data, error } = await supabase
      .from('convocatoria')
      .select(CAMPOS_CONVOCATORIA)
      .eq('id', req.params.id.toLowerCase())
      .eq('associacao_id', req.membro.associacaoId)
      .maybeSingle();
    if (error) throw error;
    return data ?? naoExiste();
  }

  router.get('/', membro, gerir, async (req, res, next) => {
    try {
      const assocId = req.membro.associacaoId;
      const { data, error } = await supabase
        .from('convocatoria')
        .select(CAMPOS_CONVOCATORIA)
        .eq('associacao_id', assocId)
        .order('data', { ascending: false })
        .order('hora', { ascending: false })
        .order('criado_em', { ascending: false });
      if (error) throw error;
      const linhas = data ?? [];
      const [associacao, socios, nomes] = await Promise.all([
        lerAssociacao(assocId),
        contarVotantes(assocId),
        nomesDosAutores(linhas),
      ]);
      return res.json({
        convocatorias: linhas.map((c) => convocatoriaPublica(c, associacao.dias, nomes)),
        antecedencia_dias: associacao.dias,
        socios_com_voto: socios,
        associacao: { nome: associacao.nome, concelho: associacao.concelho },
      });
    } catch (e) {
      return next(e);
    }
  });

  router.get('/:id', membro, gerir, async (req, res, next) => {
    try {
      const c = await convocatoriaDoMembro(req, res);
      if (!c) return undefined;
      return res.json(await resposta(req.membro.associacaoId, c));
    } catch (e) {
      return next(e);
    }
  });

  router.post('/', membro, gerir, async (req, res, next) => {
    try {
      if (!corpoObjeto(req.body)) return erro(res, 400, MSG.pedido, 'pedido_invalido');
      const { valores, campos } = validarConvocatoria(req.body);
      if (campos) return erro(res, 400, MSG.corrigir, 'dados_invalidos', { campos });
      const { perfis, associacaoId } = req.membro;

      const { data, error } = await supabase
        .from('convocatoria')
        .insert({
          ...valores,
          associacao_id: associacaoId,
          criado_por: req.utilizador.id,
          // Perfil com que age nesta associação (Direção prevalece se tiver os dois).
          criado_perfil: perfis.includes('direcao') ? 'direcao' : 'mesa_ag',
        })
        .select(CAMPOS_CONVOCATORIA)
        .single();
      if (error) throw error;
      return res.status(201).json(await resposta(associacaoId, data));
    } catch (e) {
      return next(e);
    }
  });

  router.put('/antecedencia', membro, gerir, async (req, res, next) => {
    try {
      if (!corpoObjeto(req.body)) return erro(res, 400, MSG.pedido, 'pedido_invalido');
      const { dias } = req.body;
      if (!Number.isInteger(dias) || dias < 1 || dias > 60) {
        return erro(res, 400, MSG.corrigir, 'dados_invalidos', { campos: { dias: MSG.antecedencia } });
      }
      const { data, error } = await supabase
        .from('associacao')
        .update({ antecedencia_convocatoria_dias: dias })
        .eq('id', req.membro.associacaoId)
        .select('antecedencia_convocatoria_dias')
        .single();
      if (error) throw error;
      return res.json({ antecedencia_dias: data.antecedencia_convocatoria_dias });
    } catch (e) {
      return next(e);
    }
  });

  router.patch('/:id', membro, gerir, async (req, res, next) => {
    try {
      const existente = await convocatoriaDoMembro(req, res);
      if (!existente) return undefined;
      if (!corpoObjeto(req.body)) return erro(res, 400, MSG.pedido, 'pedido_invalido');
      const { valores, campos } = validarConvocatoria(req.body, { parcial: true });
      if (campos) return erro(res, 400, MSG.corrigir, 'dados_invalidos', { campos });
      if (Object.keys(valores).length === 0) return erro(res, 400, MSG.nada, 'pedido_invalido');

      const { data, error } = await supabase
        .from('convocatoria')
        .update(valores)
        .eq('id', existente.id)
        .eq('associacao_id', req.membro.associacaoId)
        .select(CAMPOS_CONVOCATORIA)
        .maybeSingle();
      if (error) throw error;
      if (!data) return erro(res, 404, MSG.inexistente, 'convocatoria_nao_encontrada');
      return res.json(await resposta(req.membro.associacaoId, data));
    } catch (e) {
      return next(e);
    }
  });

  return router;
}
