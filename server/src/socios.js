import { Router } from 'express';
import { exigirMembro, exigirPerfil } from './permissoes.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TELEMOVEL = /^\+?[0-9 ]{9,20}$/;

const MSG = {
  corrigir: 'Corrija os campos assinalados.',
  pedido: 'Pedido inválido.',
  inexistente: 'Este sócio não existe.',
  repetido: 'Já existe um sócio com este número.',
};

const erro = (res, estado, mensagem, codigo, extra = {}) =>
  res.status(estado).json({ estado: 'erro', mensagem, codigo, ...extra });

const um = (v) => (Array.isArray(v) ? v[0] : v);

function dataValida(v) {
  if (typeof v !== 'string' || !DATA.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** Minúsculas e sem acentos, para a pesquisa. */
function normalizar(t) {
  return String(t ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/** Valida o corpo de um sócio (criar e editar). Devolve { valores } ou { campos }. */
export function validarSocio(corpo, { estadoObrigatorio }) {
  const campos = {};

  const num = corpo.numero;
  if (typeof num !== 'number' || !Number.isInteger(num) || num <= 0 || num > 2147483647) {
    campos.numero = 'O número de sócio tem de ser um número inteiro maior que zero.';
  }

  const nome = typeof corpo.nome === 'string' ? corpo.nome.trim() : '';
  if (!nome) campos.nome = 'Indique o nome do sócio.';
  else if (nome.length > 150) campos.nome = 'Use no máximo 150 carateres.';

  let email = null;
  if (corpo.email !== undefined && corpo.email !== null && corpo.email !== '') {
    const e = typeof corpo.email === 'string' ? corpo.email.trim() : '';
    if (!e || e.length > 200 || !EMAIL.test(e)) campos.email = 'Indique um email válido.';
    else email = e;
  }

  let telemovel = null;
  if (corpo.telemovel !== undefined && corpo.telemovel !== null && corpo.telemovel !== '') {
    const t = typeof corpo.telemovel === 'string' ? corpo.telemovel.trim() : '';
    const digitos = t.replace(/\D/g, '').length;
    if (!TELEMOVEL.test(t) || digitos < 9 || digitos > 15) {
      campos.telemovel = 'Indique um número de telemóvel válido.';
    } else telemovel = t;
  }

  if (!dataValida(corpo.data_entrada)) campos.data_entrada = 'Indique uma data de entrada válida.';

  let estado = 'ativo';
  if (corpo.estado === undefined || corpo.estado === null) {
    if (estadoObrigatorio) campos.estado = 'Indique se o sócio está ativo ou inativo.';
  } else if (corpo.estado === 'ativo' || corpo.estado === 'inativo') {
    estado = corpo.estado;
  } else {
    campos.estado = 'Indique se o sócio está ativo ou inativo.';
  }

  if (Object.keys(campos).length > 0) return { campos };
  return {
    valores: { numero: num, nome, email, telemovel, data_entrada: corpo.data_entrada, estado },
  };
}

const CAMPOS_SOCIO = 'id, numero, nome, email, telemovel, data_entrada, estado, criado_em, atualizado_em';

function socioPublico(s) {
  return {
    id: s.id,
    numero: s.numero,
    nome: s.nome,
    email: s.email ?? null,
    telemovel: s.telemovel ?? null,
    data_entrada: s.data_entrada,
    estado: s.estado,
    criado_em: s.criado_em,
    atualizado_em: s.atualizado_em,
  };
}

export function criarRotasSocios(supabase) {
  const router = Router();
  const membro = exigirMembro(supabase);
  // Direção, Mesa da AG e Colaborador leem (a opção "Colaboradores podem ver os sócios" fica ligada).
  const ver = exigirPerfil('direcao', 'mesa_ag', 'colaborador');
  const escrever = exigirPerfil('direcao');

  async function mandatoAtual(assocId) {
    const { data, error } = await supabase
      .from('associacao')
      .select('inicio_mandato, fim_mandato')
      .eq('id', assocId)
      .maybeSingle();
    if (error) throw error;
    return { inicio: data?.inicio_mandato ?? null, fim: data?.fim_mandato ?? null };
  }

  /** Pagamentos do mandato atual, por socio_id. Sem início de mandato, ninguém conta como pago. */
  async function pagamentosDoMandato(assocId, inicio) {
    if (!inicio) return new Map();
    const { data, error } = await supabase
      .from('pagamento_quota')
      .select('socio_id, valor, data_pagamento')
      .eq('associacao_id', assocId)
      .eq('inicio_mandato', inicio);
    if (error) throw error;
    return new Map((data ?? []).map((p) => [p.socio_id, p]));
  }

  async function lerSocio(assocId, id) {
    const { data, error } = await supabase
      .from('socio')
      .select(CAMPOS_SOCIO)
      .eq('id', id)
      .eq('associacao_id', assocId)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  const corpoValido = (req, res) => {
    const c = req.body;
    if (c === null || typeof c !== 'object' || Array.isArray(c)) {
      erro(res, 400, MSG.pedido, 'pedido_invalido');
      return false;
    }
    return true;
  };

  /** Número já usado por outro sócio da associação? */
  async function numeroEmUso(assocId, numero, ignorarId) {
    const { data, error } = await supabase
      .from('socio')
      .select('id')
      .eq('associacao_id', assocId)
      .eq('numero', numero);
    if (error) throw error;
    return (data ?? []).some((s) => s.id !== ignorarId);
  }

  const repetido = (res) =>
    erro(res, 409, MSG.repetido, 'numero_repetido', { campos: { numero: MSG.repetido } });

  router.get('/', membro, ver, async (req, res, next) => {
    try {
      const assocId = req.membro.associacaoId;
      const pesquisa = normalizar(Array.isArray(req.query.pesquisa) ? req.query.pesquisa[0] : req.query.pesquisa);
      const comVotoQ = Array.isArray(req.query.com_voto) ? req.query.com_voto[0] : req.query.com_voto;
      const filtrarVoto = comVotoQ === 'true';

      const { data, error } = await supabase
        .from('socio')
        .select(CAMPOS_SOCIO)
        .eq('associacao_id', assocId);
      if (error) throw error;

      const { inicio } = await mandatoAtual(assocId);
      const pagos = await pagamentosDoMandato(assocId, inicio);

      let socios = (data ?? [])
        .map((s) => {
          const quotaEmDia = pagos.has(s.id);
          return { ...socioPublico(s), quota_em_dia: quotaEmDia, com_voto: s.estado === 'ativo' && quotaEmDia };
        })
        .sort((a, b) => a.numero - b.numero);

      if (pesquisa) {
        socios = socios.filter(
          (s) => normalizar(s.nome).includes(pesquisa) || String(s.numero) === pesquisa.replace(/^0+(?=\d)/, ''),
        );
      }
      if (filtrarVoto) socios = socios.filter((s) => s.com_voto);

      return res.json({ socios, total: socios.length });
    } catch (e) {
      return next(e);
    }
  });

  router.get('/:id', membro, ver, async (req, res, next) => {
    try {
      if (!UUID.test(req.params.id)) return erro(res, 404, MSG.inexistente, 'socio_nao_encontrado');
      const assocId = req.membro.associacaoId;
      const s = await lerSocio(assocId, req.params.id.toLowerCase());
      if (!s) return erro(res, 404, MSG.inexistente, 'socio_nao_encontrado');

      const { inicio, fim } = await mandatoAtual(assocId);
      let quota;
      if (!inicio) {
        quota = { mandato: null, paga: false, valor: null, data_pagamento: null };
      } else {
        const p = (await pagamentosDoMandato(assocId, inicio)).get(s.id);
        quota = {
          mandato: { inicio, fim },
          paga: Boolean(p),
          valor: p ? Number(p.valor) : null,
          data_pagamento: p ? p.data_pagamento : null,
        };
      }
      return res.json({
        socio: { ...socioPublico(s), com_voto: s.estado === 'ativo' && quota.paga },
        quota,
      });
    } catch (e) {
      return next(e);
    }
  });

  router.post('/', membro, escrever, async (req, res, next) => {
    try {
      if (!corpoValido(req, res)) return undefined;
      const { valores, campos } = validarSocio(req.body, { estadoObrigatorio: false });
      if (campos) return erro(res, 400, MSG.corrigir, 'dados_invalidos', { campos });
      const assocId = req.membro.associacaoId;
      if (await numeroEmUso(assocId, valores.numero, null)) return repetido(res);

      const { data, error } = await supabase
        .from('socio')
        .insert({ ...valores, associacao_id: assocId })
        .select(CAMPOS_SOCIO)
        .single();
      if (error) {
        if (error.code === '23505') return repetido(res);
        throw error;
      }
      return res.status(201).json({ socio: socioPublico(data) });
    } catch (e) {
      return next(e);
    }
  });

  router.put('/:id', membro, escrever, async (req, res, next) => {
    try {
      if (!UUID.test(req.params.id)) return erro(res, 404, MSG.inexistente, 'socio_nao_encontrado');
      const assocId = req.membro.associacaoId;
      const id = req.params.id.toLowerCase();
      const existente = await lerSocio(assocId, id);
      if (!existente) return erro(res, 404, MSG.inexistente, 'socio_nao_encontrado');
      if (!corpoValido(req, res)) return undefined;
      const { valores, campos } = validarSocio(req.body, { estadoObrigatorio: true });
      if (campos) return erro(res, 400, MSG.corrigir, 'dados_invalidos', { campos });
      if (await numeroEmUso(assocId, valores.numero, id)) return repetido(res);

      const { data, error } = await supabase
        .from('socio')
        .update(valores)
        .eq('id', id)
        .eq('associacao_id', assocId)
        .select(CAMPOS_SOCIO)
        .maybeSingle();
      if (error) {
        if (error.code === '23505') return repetido(res);
        throw error;
      }
      if (!data) return erro(res, 404, MSG.inexistente, 'socio_nao_encontrado');
      return res.json({ socio: socioPublico(um(data)) });
    } catch (e) {
      return next(e);
    }
  });

  return router;
}
