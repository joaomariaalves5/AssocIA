import { Router } from 'express';
import { nifValido } from './nif.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATA = /^(\d{4})-(\d{2})-(\d{2})$/;

const MSG = {
  corrigir: 'Corrija os campos assinalados.',
  nifRepetido: 'Já existe uma associação registada com este NIF. Se a associação é sua, contacte a equipa AssocIA.',
  jaTem: 'Já tem uma associação registada.',
  pedido: 'Pedido inválido.',
};

function dataValida(valor) {
  if (typeof valor !== 'string') return false;
  const m = DATA.exec(valor);
  if (!m) return false;
  const [a, mes, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(a, mes - 1, d));
  return dt.getUTCFullYear() === a && dt.getUTCMonth() === mes - 1 && dt.getUTCDate() === d;
}

/** Valida o corpo do registo. Devolve { valores } ou { campos }. */
export function validarRegisto(corpo) {
  const campos = {};
  const nome = typeof corpo.nome === 'string' ? corpo.nome.trim() : '';
  if (nome.length < 2) campos.nome = 'Indique o nome da associação.';
  else if (nome.length > 120) campos.nome = 'O nome deve ter no máximo 120 caracteres.';

  const nif = corpo.nif;
  if (typeof nif !== 'string' || !/^\d{9}$/.test(nif)) campos.nif = 'O NIF deve ter 9 dígitos.';
  else if (!nifValido(nif)) campos.nif = 'O NIF não é válido.';

  if (typeof corpo.concelho_id !== 'string' || !UUID.test(corpo.concelho_id)) {
    campos.concelho_id = 'Escolha um concelho.';
  }
  if (typeof corpo.plano_id !== 'string' || !UUID.test(corpo.plano_id)) {
    campos.plano_id = 'Escolha um plano.';
  }

  const inicioOk = dataValida(corpo.inicio_mandato);
  const fimOk = dataValida(corpo.fim_mandato);
  if (!inicioOk) campos.inicio_mandato = 'Indique a data de início do mandato.';
  if (!fimOk) campos.fim_mandato = 'Indique a data de fim do mandato.';
  if (inicioOk && fimOk && corpo.fim_mandato <= corpo.inicio_mandato) {
    campos.fim_mandato = 'O fim do mandato tem de ser depois do início.';
  }

  if (Object.keys(campos).length > 0) return { campos };
  return {
    valores: {
      nome,
      nif,
      concelho_id: corpo.concelho_id,
      plano_id: corpo.plano_id,
      inicio_mandato: corpo.inicio_mandato,
      fim_mandato: corpo.fim_mandato,
    },
  };
}

const erro400 = (res, campos) => {
  res.status(400).json({ estado: 'erro', mensagem: MSG.corrigir, campos });
  return true;
};

/** Traduz erros conhecidos da função registar_associacao; devolve true se respondeu. */
function responderErroRegisto(res, erro) {
  const codigo = erro?.code;
  const mensagem = String(erro?.message ?? '');
  // Só a mensagem do Postgres: os "details" trazem os valores da linha.
  const constraint = /constraint "([^"]+)"/.exec(mensagem)?.[1] ?? erro?.constraint ?? null;
  if (codigo === 'P0001' && mensagem.trim() === 'ja_tem_associacao') {
    res.status(409).json({ estado: 'erro', mensagem: MSG.jaTem, codigo: 'ja_tem_associacao' });
    return true;
  }
  if (codigo === 'P0001' && mensagem.trim() === 'nome_invalido') {
    return erro400(res, { nome: 'Indique o nome da associação.' });
  }
  if (codigo === '23505' && constraint === 'associacao_nif_key') {
    res.status(409).json({ estado: 'erro', mensagem: MSG.nifRepetido, campos: { nif: MSG.nifRepetido } });
    return true;
  }
  if (codigo === '23503') {
    if (constraint === 'associacao_concelho_id_fkey') return erro400(res, { concelho_id: 'Escolha um concelho.' });
    if (constraint === 'associacao_plano_id_fkey') return erro400(res, { plano_id: 'Escolha um plano.' });
  }
  if (codigo === '23514') {
    if (constraint === 'associacao_nif_check') return erro400(res, { nif: 'O NIF não é válido.' });
    if (constraint === 'associacao_check') {
      return erro400(res, { fim_mandato: 'O fim do mandato tem de ser depois do início.' });
    }
    return erro400(res, {});
  }
  return false;
}

export function criarRotasAssociacoes(supabase) {
  const router = Router();

  router.get('/planos', async (_req, res, next) => {
    try {
      const { data, error } = await supabase
        .from('plano')
        .select('id, nome, preco_anual, perfis_permitidos, max_contas')
        .order('preco_anual', { ascending: true });
      if (error) throw error;
      const planos = (data ?? []).map((p) => ({
        id: p.id,
        nome: p.nome,
        preco_anual: Number(p.preco_anual),
        perfis_permitidos: p.perfis_permitidos,
        max_contas: p.max_contas ?? null,
      }));
      return res.json({ planos });
    } catch (e) {
      return next(e);
    }
  });

  router.get('/concelhos', async (_req, res, next) => {
    try {
      const { data, error } = await supabase
        .from('concelho')
        .select('id, nome, distrito')
        .order('nome', { ascending: true });
      if (error) throw error;
      const concelhos = (data ?? []).map((c) => ({ id: c.id, nome: c.nome, distrito: c.distrito }));
      return res.json({ concelhos });
    } catch (e) {
      return next(e);
    }
  });

  router.post('/associacoes', async (req, res, next) => {
    try {
      const corpo = req.body;
      if (corpo === null || typeof corpo !== 'object' || Array.isArray(corpo)) {
        return res.status(400).json({ estado: 'erro', mensagem: MSG.pedido });
      }
      const { valores, campos } = validarRegisto(corpo);
      if (campos) return erro400(res, campos);

      const { data: id, error } = await supabase.rpc('registar_associacao', {
        p_utilizador: req.utilizador.id,
        p_nome: valores.nome,
        p_nif: valores.nif,
        p_concelho_id: valores.concelho_id,
        p_plano_id: valores.plano_id,
        p_inicio_mandato: valores.inicio_mandato,
        p_fim_mandato: valores.fim_mandato,
      });
      if (error) {
        if (responderErroRegisto(res, error)) return undefined;
        throw error;
      }

      const { data: assoc, error: erroLeitura } = await supabase
        .from('associacao')
        .select('id, nome, estado, fim_experimental')
        .eq('id', id)
        .single();
      if (erroLeitura) throw erroLeitura;
      return res.status(201).json({
        associacao: {
          id: assoc.id,
          nome: assoc.nome,
          estado: assoc.estado,
          fim_experimental: assoc.fim_experimental ?? null,
        },
      });
    } catch (e) {
      return next(e);
    }
  });

  return router;
}

/** Associações do utilizador (sempre filtrado pelo id da sessão). */
export async function associacoesDoUtilizador(supabase, utilizadorId) {
  const { data, error } = await supabase
    .from('membro')
    .select('perfis, admin_conta, associacao:associacao_id(id, nome, estado, fim_experimental)')
    .eq('utilizador_id', utilizadorId);
  if (error) throw error;
  return (Array.isArray(data) ? data : [])
    .map((m) => {
      const a = Array.isArray(m.associacao) ? m.associacao[0] : m.associacao;
      if (!a) return null;
      return {
        id: a.id,
        nome: a.nome,
        estado: a.estado,
        fim_experimental: a.fim_experimental ?? null,
        perfis: m.perfis ?? [],
        admin_conta: Boolean(m.admin_conta),
      };
    })
    .filter(Boolean);
}
