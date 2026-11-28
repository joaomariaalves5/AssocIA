// AS-22: prazos inseridos à mão (criar, editar e apagar). A listagem é feita por GET /api/calendario.
// O servidor usa service_role (a RLS não se aplica): perfil, área e associação validam-se aqui.
import { Router } from 'express';
import { exigirMembro, exigirPerfil } from './permissoes.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const AREAS = ['ag', 'legal'];
export const ROTULO_PERFIL_PRAZO = { direcao: 'Direção', mesa_ag: 'Mesa da AG' };

const MSG = {
  corrigir: 'Corrija os campos assinalados.',
  pedido: 'Pedido inválido.',
  inexistente: 'Este prazo não existe.',
  semPermissao: 'Não tem permissão para esta ação.',
  nada: 'Indique o que quer alterar.',
};

const erro = (res, estado, mensagem, codigo, extra = {}) =>
  res.status(estado).json({ estado: 'erro', mensagem, codigo, ...extra });

/** A Direção gere as duas áreas; a Mesa da AG só a área AG. */
export function podeGerirPrazo(perfis, area) {
  return perfis.includes('direcao') || (area === 'ag' && perfis.includes('mesa_ag'));
}

/** Data "AAAA-MM-DD" que existe, entre 2000 e 2100. */
export function dataValida(v) {
  if (typeof v !== 'string' || !DATA.test(v)) return false;
  // Um ano mal escrito (0026) seria aceite pela base de dados e não aparecia no calendário.
  if (v < '2000-01-01' || v > '2100-12-31') return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/**
 * Valida descrição, data e área. Com parcial=true só valida os campos presentes.
 * Os restantes campos do corpo (criado_por, criado_perfil, associacao_id, ...) são ignorados.
 */
export function validarPrazo(corpo, { parcial = false } = {}) {
  const campos = {};
  const valores = {};
  const presente = (c) => !parcial || corpo[c] !== undefined;

  if (presente('descricao')) {
    const t = typeof corpo.descricao === 'string' ? corpo.descricao.trim() : '';
    if (!t) campos.descricao = 'Indique a descrição do prazo.';
    else if (t.length > 200) campos.descricao = 'Use no máximo 200 carateres.';
    else valores.descricao = t;
  }
  if (presente('data')) {
    if (!dataValida(corpo.data)) campos.data = 'Indique uma data válida.';
    else valores.data = corpo.data;
  }
  if (presente('area')) {
    if (!AREAS.includes(corpo.area)) campos.area = 'Escolha a área do prazo.';
    else valores.area = corpo.area;
  }

  if (Object.keys(campos).length > 0) return { campos };
  return { valores };
}

const CAMPOS_PRAZO = 'id, descricao, data, area, criado_por, criado_perfil, criado_em, atualizado_em';

const corpoObjeto = (c) => c !== null && typeof c === 'object' && !Array.isArray(c);

export function criarRotasPrazos(supabase) {
  const router = Router();
  const membro = exigirMembro(supabase);
  const escrever = exigirPerfil('direcao', 'mesa_ag');

  async function prazoPublico(p) {
    const { data, error } = await supabase.from('utilizador').select('nome').eq('id', p.criado_por).maybeSingle();
    if (error) throw error;
    return {
      id: p.id,
      descricao: p.descricao,
      data: p.data,
      area: p.area,
      criado_por_nome: data?.nome ?? null,
      criado_perfil: p.criado_perfil,
      criado_perfil_rotulo: ROTULO_PERFIL_PRAZO[p.criado_perfil] ?? null,
      criado_em: p.criado_em,
      atualizado_em: p.atualizado_em,
    };
  }

  /**
   * Prazo da associação que o membro pode alterar. Responde 404 (não existe ou é de outra
   * associação) ou 403 (área que o perfil não gere) e devolve null.
   */
  async function prazoAlteravel(req, res) {
    const naoExiste = () => erro(res, 404, MSG.inexistente, 'prazo_nao_encontrado');
    if (!UUID.test(req.params.id)) {
      naoExiste();
      return null;
    }
    const { data, error } = await supabase
      .from('prazo_manual')
      .select('id, area')
      .eq('id', req.params.id.toLowerCase())
      .eq('associacao_id', req.membro.associacaoId)
      .maybeSingle();
    if (error) throw error;
    if (!data) {
      naoExiste();
      return null;
    }
    if (!podeGerirPrazo(req.membro.perfis, data.area)) {
      erro(res, 403, MSG.semPermissao, 'sem_permissao');
      return null;
    }
    return data;
  }

  /**
   * Restringe a escrita à associação e, para a Mesa da AG, à área AG: se a Direção mudar a área
   * entre a leitura e a escrita, a Mesa já não altera o prazo.
   */
  function limitar(consulta, req, id) {
    const q = consulta.eq('id', id).eq('associacao_id', req.membro.associacaoId);
    return req.membro.perfis.includes('direcao') ? q : q.eq('area', 'ag');
  }

  router.post('/', membro, escrever, async (req, res, next) => {
    try {
      const corpo = req.body;
      if (!corpoObjeto(corpo)) return erro(res, 400, MSG.pedido, 'pedido_invalido');
      const { perfis, associacaoId } = req.membro;
      if (corpo.area === 'legal' && !podeGerirPrazo(perfis, 'legal')) {
        return erro(res, 403, MSG.semPermissao, 'sem_permissao');
      }
      const { valores, campos } = validarPrazo(corpo);
      if (campos) return erro(res, 400, MSG.corrigir, 'dados_invalidos', { campos });

      const { data, error } = await supabase
        .from('prazo_manual')
        .insert({
          ...valores,
          associacao_id: associacaoId,
          criado_por: req.utilizador.id,
          // Perfil com que age nesta associação (Direção prevalece se tiver os dois).
          criado_perfil: perfis.includes('direcao') ? 'direcao' : 'mesa_ag',
        })
        .select(CAMPOS_PRAZO)
        .single();
      if (error) throw error;
      return res.status(201).json({ prazo: await prazoPublico(data) });
    } catch (e) {
      return next(e);
    }
  });

  router.patch('/:id', membro, escrever, async (req, res, next) => {
    try {
      const existente = await prazoAlteravel(req, res);
      if (!existente) return undefined;
      const corpo = req.body;
      if (!corpoObjeto(corpo)) return erro(res, 400, MSG.pedido, 'pedido_invalido');
      if (corpo.area === 'legal' && !podeGerirPrazo(req.membro.perfis, 'legal')) {
        return erro(res, 403, MSG.semPermissao, 'sem_permissao');
      }
      const { valores, campos } = validarPrazo(corpo, { parcial: true });
      if (campos) return erro(res, 400, MSG.corrigir, 'dados_invalidos', { campos });
      if (Object.keys(valores).length === 0) return erro(res, 400, MSG.nada, 'pedido_invalido');

      const { data, error } = await limitar(supabase.from('prazo_manual').update(valores), req, existente.id)
        .select(CAMPOS_PRAZO)
        .maybeSingle();
      if (error) throw error;
      if (!data) return erro(res, 404, MSG.inexistente, 'prazo_nao_encontrado');
      return res.json({ prazo: await prazoPublico(data) });
    } catch (e) {
      return next(e);
    }
  });

  router.delete('/:id', membro, escrever, async (req, res, next) => {
    try {
      const existente = await prazoAlteravel(req, res);
      if (!existente) return undefined;
      const { data, error } = await limitar(supabase.from('prazo_manual').delete(), req, existente.id).select('id');
      if (error) throw error;
      if (!data?.length) return erro(res, 404, MSG.inexistente, 'prazo_nao_encontrado');
      return res.json({ estado: 'ok', prazo_id: existente.id });
    } catch (e) {
      return next(e);
    }
  });

  return router;
}
