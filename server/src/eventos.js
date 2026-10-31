import { Router } from 'express';
import { exigirMembro, exigirPerfil } from './permissoes.js';
import { gerarChecklist } from './licenciamento/motor.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

export const TIPOS_EVENTO = [
  { valor: 'festa_baile_musica', rotulo: 'Festa ou baile com música' },
  { valor: 'concerto', rotulo: 'Concerto' },
  { valor: 'feira', rotulo: 'Feira' },
  { valor: 'atividade_desportiva', rotulo: 'Atividade desportiva' },
  { valor: 'outro', rotulo: 'Outro' },
];
export const CHAVES_INCLUI = ['musica_gravada', 'musica_ao_vivo', 'venda_bebidas', 'espaco_municipal'];

const MSG = {
  corrigir: 'Corrija os campos assinalados.',
  pedido: 'Pedido inválido.',
  inexistente: 'Este evento não existe.',
};

const erro = (res, estado, mensagem, codigo, extra = {}) =>
  res.status(estado).json({ estado: 'erro', mensagem, codigo, ...extra });

const um = (v) => (Array.isArray(v) ? v[0] : v);

function dataValida(v) {
  if (typeof v !== 'string' || !DATA.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

function textoObrigatorio(valor, max, msgVazio) {
  const t = typeof valor === 'string' ? valor.trim() : '';
  if (!t) return { erro: msgVazio };
  if (t.length > max) return { erro: `Use no máximo ${max} carateres.` };
  return { valor: t };
}

function horaOpcional(valor, campos, chave) {
  if (valor === undefined || valor === null || valor === '') return null;
  if (typeof valor !== 'string' || !HORA.test(valor.trim())) {
    campos[chave] = 'Indique uma hora válida (HH:MM).';
    return null;
  }
  return valor.trim().slice(0, 5);
}

/** Valida o corpo de um evento (igual para criar e editar). Devolve { valores } ou { campos }. */
export function validarEvento(corpo) {
  const campos = {};

  const tipo = typeof corpo.tipo === 'string' ? corpo.tipo : '';
  if (!TIPOS_EVENTO.some((t) => t.valor === tipo)) campos.tipo = 'Escolha o tipo de evento.';

  const nome = textoObrigatorio(corpo.nome, 150, 'Indique o nome do evento.');
  if (nome.erro) campos.nome = nome.erro;
  const local = textoObrigatorio(corpo.local, 200, 'Indique o local do evento.');
  if (local.erro) campos.local = local.erro;

  if (typeof corpo.concelho_id !== 'string' || !UUID.test(corpo.concelho_id)) {
    campos.concelho_id = 'Escolha um concelho.';
  }

  if (!dataValida(corpo.inicio)) campos.inicio = 'Indique uma data de início válida.';
  if (!dataValida(corpo.fim)) campos.fim = 'Indique uma data de fim válida.';
  if (!campos.inicio && !campos.fim && corpo.fim < corpo.inicio) {
    campos.fim = 'A data de fim não pode ser anterior à data de início.';
  }

  const hora_inicio = horaOpcional(corpo.hora_inicio, campos, 'hora_inicio');
  const hora_fim = horaOpcional(corpo.hora_fim, campos, 'hora_fim');
  // No mesmo dia, o fim tem de ser depois do início. Em dias diferentes (ex. 22:00 a 04:00) não se valida.
  if (
    !campos.inicio && !campos.fim && !campos.hora_inicio && !campos.hora_fim &&
    corpo.inicio === corpo.fim && hora_inicio && hora_fim && hora_fim <= hora_inicio
  ) {
    campos.hora_fim = 'Se o evento acaba no mesmo dia, a hora de fim tem de ser depois da hora de início.';
  }

  const lot = corpo.lotacao;
  if (lot === undefined || lot === null || lot === '') {
    campos.lotacao = 'Indique a lotação prevista.';
  } else if (typeof lot !== 'number' || !Number.isInteger(lot) || lot <= 0 || lot > 1000000) {
    campos.lotacao = 'A lotação tem de ser um número inteiro maior que zero.';
  }

  const inc = corpo.inclui;
  let inclui = null;
  if (inc === null || typeof inc !== 'object' || Array.isArray(inc)) {
    campos.inclui = 'Indique o que o evento inclui.';
  } else {
    const chaves = Object.keys(inc);
    const ok =
      chaves.length === CHAVES_INCLUI.length &&
      CHAVES_INCLUI.every((c) => typeof inc[c] === 'boolean');
    if (!ok) campos.inclui = 'Indique o que o evento inclui.';
    else inclui = Object.fromEntries(CHAVES_INCLUI.map((c) => [c, inc[c]]));
  }

  if (Object.keys(campos).length > 0) return { campos };
  return {
    valores: {
      tipo,
      nome: nome.valor,
      local: local.valor,
      concelho_id: corpo.concelho_id.toLowerCase(),
      inicio: corpo.inicio,
      fim: corpo.fim,
      hora_inicio,
      hora_fim,
      lotacao: lot,
      inclui,
    },
  };
}

const CAMPOS_EVENTO =
  'id, tipo, nome, local, concelho_id, inicio, fim, hora_inicio, hora_fim, lotacao, inclui, criado_em, atualizado_em, concelho:concelho_id(id, nome, distrito)';

const CAMPOS_TAREFA =
  'id, entidade, tarefa, prazo, fonte, data_verificacao, a_verificar, quem_perguntar, estado_enquadramento, observacoes, ordem, tratada, tratada_por, tratada_perfil, tratada_em';

function eventoPublico(e) {
  const c = um(e.concelho);
  return {
    id: e.id,
    tipo: e.tipo,
    nome: e.nome,
    local: e.local,
    concelho: c ? { id: c.id, nome: c.nome, distrito: c.distrito } : { id: e.concelho_id, nome: '', distrito: '' },
    inicio: e.inicio,
    fim: e.fim,
    hora_inicio: e.hora_inicio ? String(e.hora_inicio).slice(0, 5) : null,
    hora_fim: e.hora_fim ? String(e.hora_fim).slice(0, 5) : null,
    lotacao: e.lotacao,
    inclui: e.inclui,
    criado_em: e.criado_em,
    atualizado_em: e.atualizado_em,
  };
}

function tarefaPublica(t, nomes = new Map()) {
  return {
    id: t.id,
    entidade: t.entidade,
    tarefa: t.tarefa,
    prazo: t.prazo,
    fonte: t.fonte,
    data_verificacao: t.data_verificacao,
    a_verificar: t.a_verificar,
    quem_perguntar: t.quem_perguntar,
    estado_enquadramento: t.estado_enquadramento,
    observacoes: t.observacoes,
    ordem: t.ordem,
    tratada: t.tratada,
    tratada_por: t.tratada_por ?? null,
    tratada_por_nome: t.tratada_por ? (nomes.get(t.tratada_por) ?? null) : null,
    tratada_perfil: t.tratada_perfil ?? null,
    tratada_em: t.tratada_em ?? null,
  };
}

/** Regras com a categoria "achatada", tal como o motor as espera. */
export function prepararRegras(regras) {
  return (regras ?? []).map((r) => {
    const { categoria, ...resto } = r;
    const c = um(categoria);
    return { ...resto, categoria: c?.nome ?? null, categoria_ordem: c?.ordem ?? 0 };
  });
}

/** Regras (com categoria) e feriados, tal como o motor os espera. */
async function carregarRegrasEFeriados(supabase) {
  const { data: regras, error: e1 } = await supabase
    .from('regra_licenciamento')
    .select('*, categoria:categoria_regra_id(nome, ordem)');
  if (e1) throw e1;
  const { data: feriados, error: e2 } = await supabase.from('feriado').select('data, nome, ambito');
  if (e2) throw e2;
  return { regras: prepararRegras(regras), feriados: feriados ?? [] };
}

export function criarRotasEventos(supabase) {
  const router = Router();
  const membro = exigirMembro(supabase);
  const ver = exigirPerfil('direcao', 'colaborador');

  async function lerEvento(assocId, id) {
    const { data, error } = await supabase
      .from('evento')
      .select(CAMPOS_EVENTO)
      .eq('id', id)
      .eq('associacao_id', assocId)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async function lerTarefas(assocId, eventoId) {
    const { data, error } = await supabase
      .from('tarefa_checklist')
      .select(`${CAMPOS_TAREFA}, regra:regra_id(categoria:categoria_regra_id(ordem))`)
      .eq('evento_id', eventoId)
      .eq('associacao_id', assocId);
    if (error) throw error;
    const nomes = await lerNomes((data ?? []).map((t) => t.tratada_por));
    // Mesma ordenação do motor: ordem da categoria, depois ordem da regra.
    const ordemCat = (t) => Number(um(um(t.regra)?.categoria)?.ordem) || 0;
    return (data ?? [])
      .sort((a, b) => ordemCat(a) - ordemCat(b) || (a.ordem ?? 0) - (b.ordem ?? 0))
      .map((t) => tarefaPublica(t, nomes));
  }

  /** Nomes (utilizador.nome) por id; ids que já não existem ficam de fora. */
  async function lerNomes(ids) {
    const unicos = [...new Set(ids.filter(Boolean))];
    if (unicos.length === 0) return new Map();
    const { data, error } = await supabase.from('utilizador').select('id, nome').in('id', unicos);
    if (error) throw error;
    return new Map((data ?? []).map((u) => [u.id, u.nome]));
  }

  async function respostaEvento(assocId, id) {
    const ev = await lerEvento(assocId, id);
    return { evento: eventoPublico(ev), tarefas: await lerTarefas(assocId, id) };
  }

  /** Valida, gera a checklist e grava tudo atomicamente (RPC guardar_evento). */
  async function guardar(req, res, eventoId) {
    const corpo = req.body;
    if (corpo === null || typeof corpo !== 'object' || Array.isArray(corpo)) {
      erro(res, 400, MSG.pedido, 'pedido_invalido');
      return null;
    }
    const { valores, campos } = validarEvento(corpo);
    if (campos) {
      erro(res, 400, MSG.corrigir, 'dados_invalidos', { campos });
      return null;
    }
    const { data: conc, error: ec } = await supabase
      .from('concelho')
      .select('id')
      .eq('id', valores.concelho_id)
      .maybeSingle();
    if (ec) throw ec;
    if (!conc) {
      erro(res, 400, MSG.corrigir, 'dados_invalidos', { campos: { concelho_id: 'Escolha um concelho.' } });
      return null;
    }

    const { regras, feriados } = await carregarRegrasEFeriados(supabase);
    const tarefas = gerarChecklist(valores, regras, feriados);

    const { data: id, error } = await supabase.rpc('guardar_evento', {
      p_associacao_id: req.membro.associacaoId,
      p_evento_id: eventoId,
      p_dados: valores,
      p_tarefas: tarefas,
      p_utilizador_id: req.utilizador.id,
    });
    if (error) {
      if (error.code === 'P0001' && String(error.message ?? '').trim() === 'evento_inexistente') {
        erro(res, 404, MSG.inexistente, 'evento_nao_encontrado');
        return null;
      }
      throw error;
    }
    return id;
  }

  // Opções do formulário (tipos e concelhos). Antes de /:id.
  router.get('/opcoes', membro, ver, async (_req, res, next) => {
    try {
      const { data, error } = await supabase.from('concelho').select('id, nome, distrito').order('nome');
      if (error) throw error;
      const concelhos = (data ?? [])
        .map((c) => ({ id: c.id, nome: c.nome, distrito: c.distrito }))
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
      return res.json({ tipos: TIPOS_EVENTO, chaves_inclui: CHAVES_INCLUI, concelhos });
    } catch (e) {
      return next(e);
    }
  });

  router.post('/', membro, exigirPerfil('direcao'), async (req, res, next) => {
    try {
      const id = await guardar(req, res, null);
      if (!id) return undefined;
      return res.status(201).json(await respostaEvento(req.membro.associacaoId, id));
    } catch (e) {
      return next(e);
    }
  });

  router.get('/', membro, ver, async (req, res, next) => {
    try {
      const assocId = req.membro.associacaoId;
      const { data, error } = await supabase
        .from('evento')
        .select(CAMPOS_EVENTO)
        .eq('associacao_id', assocId)
        .order('inicio', { ascending: true });
      if (error) throw error;
      const { data: tarefas, error: e2 } = await supabase
        .from('tarefa_checklist')
        .select('evento_id, tratada')
        .eq('associacao_id', assocId);
      if (e2) throw e2;
      const contagem = new Map();
      for (const t of tarefas ?? []) {
        const c = contagem.get(t.evento_id) ?? { total: 0, tratadas: 0 };
        c.total += 1;
        if (t.tratada) c.tratadas += 1;
        contagem.set(t.evento_id, c);
      }
      const eventos = (data ?? []).map((e) => {
        const c = contagem.get(e.id) ?? { total: 0, tratadas: 0 };
        return { ...eventoPublico(e), total_tarefas: c.total, tarefas_tratadas: c.tratadas };
      });
      return res.json({ eventos });
    } catch (e) {
      return next(e);
    }
  });

  router.get('/:id', membro, ver, async (req, res, next) => {
    try {
      if (!UUID.test(req.params.id)) return erro(res, 404, MSG.inexistente, 'evento_nao_encontrado');
      const ev = await lerEvento(req.membro.associacaoId, req.params.id);
      if (!ev) return erro(res, 404, MSG.inexistente, 'evento_nao_encontrado');
      return res.json(await respostaEvento(req.membro.associacaoId, ev.id));
    } catch (e) {
      return next(e);
    }
  });

  router.put('/:id', membro, ver, async (req, res, next) => {
    try {
      if (!UUID.test(req.params.id)) return erro(res, 404, MSG.inexistente, 'evento_nao_encontrado');
      const existente = await lerEvento(req.membro.associacaoId, req.params.id);
      if (!existente) return erro(res, 404, MSG.inexistente, 'evento_nao_encontrado');
      const id = await guardar(req, res, existente.id);
      if (!id) return undefined;
      return res.json(await respostaEvento(req.membro.associacaoId, id));
    } catch (e) {
      return next(e);
    }
  });

  // Marcar ou desmarcar uma tarefa como tratada (idempotente). Direção e Colaborador.
  router.put('/:id/tarefas/:tarefaId/tratada', membro, ver, async (req, res, next) => {
    try {
      const { id, tarefaId } = req.params;
      const corpo = req.body;
      if (
        corpo === null || typeof corpo !== 'object' || Array.isArray(corpo) ||
        typeof corpo.tratada !== 'boolean'
      ) {
        return erro(res, 400, MSG.pedido, 'pedido_invalido');
      }
      const naoExiste = () => erro(res, 404, 'Esta tarefa não existe.', 'tarefa_nao_encontrada');
      if (!UUID.test(id) || !UUID.test(tarefaId)) return naoExiste();

      const assocId = req.membro.associacaoId;
      const { data: existente, error: e1 } = await supabase
        .from('tarefa_checklist')
        .select('id')
        .eq('id', tarefaId.toLowerCase())
        .eq('evento_id', id.toLowerCase())
        .eq('associacao_id', assocId)
        .maybeSingle();
      if (e1) throw e1;
      if (!existente) return naoExiste();

      // Perfil com que age nesta associação (Direção prevalece se tiver os dois).
      const perfil = req.membro.perfis.includes('direcao') ? 'direcao' : 'colaborador';
      const valores = corpo.tratada
        ? {
            tratada: true,
            tratada_por: req.utilizador.id,
            tratada_perfil: perfil,
            tratada_em: new Date().toISOString(),
          }
        : { tratada: false, tratada_por: null, tratada_perfil: null, tratada_em: null };

      const { data: atualizada, error: e2 } = await supabase
        .from('tarefa_checklist')
        .update(valores)
        .eq('id', existente.id)
        .eq('evento_id', id.toLowerCase())
        .eq('associacao_id', assocId)
        .select(CAMPOS_TAREFA)
        .maybeSingle();
      if (e2) throw e2;
      if (!atualizada) return naoExiste();

      const nomes = await lerNomes([atualizada.tratada_por]);
      return res.json({ tarefa: tarefaPublica(atualizada, nomes) });
    } catch (e) {
      return next(e);
    }
  });

  return router;
}
