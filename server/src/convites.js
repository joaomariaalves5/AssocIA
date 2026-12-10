import { Router } from 'express';
import { createHash, randomBytes } from 'node:crypto';
import { exigirMembro, exigirAdminConta } from './permissoes.js';
import { montarEmailConvite } from './email.js';
import { descreverErro } from './diagnostico.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN = /^[A-Za-z0-9_-]{32,128}$/;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const PERFIS = ['direcao', 'mesa_ag', 'colaborador'];
const VALIDADE_DIAS = 7;

const MSG = {
  corrigir: 'Corrija os campos assinalados.',
  pedido: 'Pedido inválido.',
  jaMembro: 'Esta pessoa já faz parte da associação.',
  jaPendente: 'Já existe um convite pendente para este email.',
  limite: 'O plano da associação já atingiu o número máximo de contas.',
  perfilPlano: 'O plano da associação não permite um ou mais dos perfis escolhidos.',
  envio: 'Não foi possível enviar o email do convite. Tente novamente mais tarde.',
  inexistente: 'Este convite não existe.',
  naoPendente: 'Este convite já foi usado ou cancelado.',
  expirado: 'Este convite expirou. Peça um novo convite à associação.',
  emailDiferente: 'Este convite foi enviado para outro email. Entre com o email que recebeu o convite.',
};

const erro = (res, estado, mensagem, codigo, extra = {}) =>
  res.status(estado).json({ estado: 'erro', mensagem, codigo, ...extra });

export const hashToken = (token) => createHash('sha256').update(token).digest('hex');

/** Valida o corpo do convite. Devolve { valores } ou { campos }. */
export function validarConvite(corpo) {
  const campos = {};
  const email = typeof corpo.email === 'string' ? corpo.email.trim().toLowerCase() : '';
  if (!email || email.length > 254 || !EMAIL.test(email)) campos.email = 'Indique um email válido.';

  const perfis = corpo.perfis;
  if (!Array.isArray(perfis) || perfis.length === 0) {
    campos.perfis = 'Escolha pelo menos um perfil.';
  } else if (perfis.some((p) => typeof p !== 'string' || !PERFIS.includes(p))) {
    campos.perfis = 'Perfil inválido.';
  } else if (new Set(perfis).size !== perfis.length) {
    campos.perfis = 'Não repita perfis.';
  }
  if (Object.keys(campos).length > 0) return { campos };
  return { valores: { email, perfis } };
}

const um = (v) => (Array.isArray(v) ? v[0] : v);
const expirado = (c) => new Date(c.expira_em).getTime() <= Date.now();
const estadoVisivel = (c) => (c.estado === 'pendente' && expirado(c) ? 'expirado' : c.estado);

function convitePublico(c) {
  return {
    id: c.id,
    email: c.email,
    perfis: c.perfis,
    estado: estadoVisivel(c),
    expira_em: c.expira_em,
    criado_em: c.criado_em,
  };
}

/** Plano e ocupação da associação (sempre filtrado pela associação indicada). */
async function situacaoPlano(supabase, associacaoId) {
  const { data: assoc, error: e1 } = await supabase
    .from('associacao')
    .select('plano:plano_id(nome, perfis_permitidos, max_contas)')
    .eq('id', associacaoId)
    .maybeSingle();
  if (e1) throw e1;
  const plano = um(assoc?.plano);
  if (!plano) throw new Error('plano_em_falta');

  const { data: membros, error: e2 } = await supabase
    .from('membro')
    .select('utilizador_id, utilizador:utilizador_id(email)')
    .eq('associacao_id', associacaoId);
  if (e2) throw e2;

  const { data: pendentes, error: e3 } = await supabase
    .from('convite')
    .select('id, email, expira_em')
    .eq('associacao_id', associacaoId)
    .eq('estado', 'pendente')
    .gt('expira_em', new Date().toISOString());
  if (e3) throw e3;

  return {
    plano: {
      nome: plano.nome,
      perfis_permitidos: plano.perfis_permitidos ?? [],
      max_contas: plano.max_contas ?? null,
    },
    membros: (membros ?? []).map((m) => ({
      utilizador_id: m.utilizador_id,
      email: String(um(m.utilizador)?.email ?? '').toLowerCase(),
    })),
    pendentes: pendentes ?? [],
  };
}

/** Convites pendentes já fora de prazo deixam de ocupar vaga e de bloquear novo convite. */
async function limparExpirados(supabase, associacaoId) {
  const { error } = await supabase
    .from('convite')
    .update({ estado: 'cancelado' })
    .eq('associacao_id', associacaoId)
    .eq('estado', 'pendente')
    .lt('expira_em', new Date().toISOString());
  if (error) throw error;
}

/** Rotas públicas (sem sessão): consulta de um convite pelo token, para o ecrã A9. */
export function criarRotasConvitesPublicas(supabase) {
  const router = Router();

  router.get('/convites/:token', async (req, res, next) => {
    try {
      if (!TOKEN.test(req.params.token)) return erro(res, 404, MSG.inexistente, 'convite_inexistente');
      const { data: c, error } = await supabase
        .from('convite')
        .select('email, perfis, estado, expira_em, convidado_por, associacao:associacao_id(nome)')
        .eq('token_hash', hashToken(req.params.token))
        .maybeSingle();
      if (error) throw error;
      if (!c) return erro(res, 404, MSG.inexistente, 'convite_inexistente');
      const { data: quem, error: e2 } = await supabase
        .from('utilizador')
        .select('nome')
        .eq('id', c.convidado_por)
        .maybeSingle();
      if (e2) throw e2;
      return res.json({
        convite: {
          associacao_nome: um(c.associacao)?.nome ?? '',
          convidado_por_nome: quem?.nome ?? '',
          email: c.email,
          perfis: c.perfis,
          estado: estadoVisivel(c),
          expira_em: c.expira_em,
        },
      });
    } catch (e) {
      return next(e);
    }
  });

  return router;
}

/** Rotas com sessão: gerir convites (administrador da conta) e aceitar. */
export function criarRotasConvites(supabase, { enviarEmail, urlCliente } = {}) {
  const router = Router();
  const membro = exigirMembro(supabase);
  const admin = exigirAdminConta;

  router.post('/convites', membro, admin, async (req, res, next) => {
    try {
      const corpo = req.body;
      if (corpo === null || typeof corpo !== 'object' || Array.isArray(corpo)) {
        return erro(res, 400, MSG.pedido, 'pedido_invalido');
      }
      const { valores, campos } = validarConvite(corpo);
      if (campos) return erro(res, 400, MSG.corrigir, 'dados_invalidos', { campos });
      const { email, perfis } = valores;
      const assocId = req.membro.associacaoId;

      await limparExpirados(supabase, assocId);
      const s = await situacaoPlano(supabase, assocId);

      if (perfis.some((p) => !s.plano.perfis_permitidos.includes(p))) {
        return erro(res, 403, MSG.perfilPlano, 'perfil_fora_do_plano');
      }
      if (s.membros.some((m) => m.email === email)) return erro(res, 409, MSG.jaMembro, 'ja_e_membro');
      if (s.pendentes.some((p) => p.email === email)) return erro(res, 409, MSG.jaPendente, 'convite_pendente');
      if (s.plano.max_contas !== null && s.membros.length + s.pendentes.length >= s.plano.max_contas) {
        return erro(res, 403, MSG.limite, 'limite_de_contas');
      }

      const base = typeof urlCliente === 'function' ? urlCliente() : urlCliente;
      if (!base || !enviarEmail) return erro(res, 502, MSG.envio, 'envio_falhou');

      const token = randomBytes(32).toString('base64url');
      const expiraEm = new Date(Date.now() + VALIDADE_DIAS * 24 * 60 * 60 * 1000);
      const { data: criado, error } = await supabase
        .from('convite')
        .insert({
          associacao_id: assocId,
          email,
          perfis,
          token_hash: hashToken(token),
          expira_em: expiraEm.toISOString(),
          convidado_por: req.utilizador.id,
        })
        .select('id, email, perfis, estado, expira_em, criado_em')
        .single();
      if (error) {
        if (error.code === '23505') return erro(res, 409, MSG.jaPendente, 'convite_pendente');
        throw error;
      }

      try {
        const { data: quem } = await supabase
          .from('utilizador')
          .select('nome')
          .eq('id', req.utilizador.id)
          .maybeSingle();
        const nomeQuem = quem?.nome || String(req.utilizador.email ?? '').split('@')[0] || 'Um membro da direção';
        const link = `${String(base).replace(/\/+$/, '')}/convite/${token}`;
        await enviarEmail({
          para: email,
          ...montarEmailConvite({
            associacao: req.membro.associacao.nome,
            convidadoPor: nomeQuem,
            perfis,
            expiraEm: expiraEm.toISOString(),
            link,
          }),
        });
      } catch (falha) {
        // Sem email o convite não serve: cancela-o para não ocupar vaga. O registo traz só a causa, sem token, chave nem email.
        console.error(`Convite: o email não foi enviado: ${descreverErro(falha)}`);
        await supabase
          .from('convite')
          .update({ estado: 'cancelado' })
          .eq('id', criado.id)
          .eq('associacao_id', assocId);
        return erro(res, 502, MSG.envio, 'envio_falhou');
      }

      return res.status(201).json({ convite: convitePublico(criado) });
    } catch (e) {
      return next(e);
    }
  });

  router.get('/convites', membro, admin, async (req, res, next) => {
    try {
      const assocId = req.membro.associacaoId;
      await limparExpirados(supabase, assocId);
      const { data, error } = await supabase
        .from('convite')
        .select('id, email, perfis, estado, expira_em, criado_em')
        .eq('associacao_id', assocId)
        .order('criado_em', { ascending: false })
        .limit(100);
      if (error) throw error;
      const s = await situacaoPlano(supabase, assocId);
      const usadas = s.membros.length + s.pendentes.length;
      return res.json({
        convites: (data ?? []).map(convitePublico),
        plano: {
          nome: s.plano.nome,
          max_contas: s.plano.max_contas,
          perfis_permitidos: s.plano.perfis_permitidos,
          contas_membros: s.membros.length,
          convites_pendentes: s.pendentes.length,
          vagas_disponiveis: s.plano.max_contas === null ? null : Math.max(0, s.plano.max_contas - usadas),
        },
      });
    } catch (e) {
      return next(e);
    }
  });

  router.delete('/convites/:id', membro, admin, async (req, res, next) => {
    try {
      if (!UUID.test(req.params.id)) return erro(res, 404, MSG.inexistente, 'convite_inexistente');
      const assocId = req.membro.associacaoId;
      const { data: c, error } = await supabase
        .from('convite')
        .select('id, estado')
        .eq('id', req.params.id)
        .eq('associacao_id', assocId)
        .maybeSingle();
      if (error) throw error;
      if (!c) return erro(res, 404, MSG.inexistente, 'convite_inexistente');
      if (c.estado !== 'pendente') return erro(res, 409, MSG.naoPendente, 'convite_nao_pendente');
      const { error: e2 } = await supabase
        .from('convite')
        .update({ estado: 'cancelado' })
        .eq('id', c.id)
        .eq('associacao_id', assocId)
        .eq('estado', 'pendente');
      if (e2) throw e2;
      return res.json({ estado: 'ok' });
    } catch (e) {
      return next(e);
    }
  });

  router.post('/convites/:token/aceitar', async (req, res, next) => {
    try {
      if (!TOKEN.test(req.params.token)) return erro(res, 404, MSG.inexistente, 'convite_inexistente');
      const tokenHash = hashToken(req.params.token);
      const { data: c, error } = await supabase
        .from('convite')
        .select('id, associacao_id, email, perfis, estado, expira_em')
        .eq('token_hash', tokenHash)
        .maybeSingle();
      if (error) throw error;
      if (!c) return erro(res, 404, MSG.inexistente, 'convite_inexistente');

      // O plano só interessa a convites utilizáveis por esta pessoa; os restantes casos
      // (expirado, usado, email diferente, já membro) recebem o erro próprio da função na BD.
      const meuEmail = String(req.utilizador.email ?? '').toLowerCase();
      if (c.estado === 'pendente' && !expirado(c) && meuEmail === c.email) {
        const s = await situacaoPlano(supabase, c.associacao_id);
        const jaMembro = s.membros.some((m) => m.utilizador_id === req.utilizador.id);
        if (!jaMembro) {
          if (c.perfis.some((p) => !s.plano.perfis_permitidos.includes(p))) {
            return erro(res, 403, MSG.perfilPlano, 'perfil_fora_do_plano');
          }
          const outros = s.pendentes.filter((p) => p.id !== c.id).length;
          if (s.plano.max_contas !== null && s.membros.length + outros + 1 > s.plano.max_contas) {
            return erro(res, 403, MSG.limite, 'limite_de_contas');
          }
        }
      }

      const { error: e2 } = await supabase.rpc('aceitar_convite', {
        p_token_hash: tokenHash,
        p_utilizador_id: req.utilizador.id,
      });
      if (e2) {
        const m = String(e2.message ?? '').trim();
        if (e2.code === 'P0001') {
          if (m === 'convite_inexistente') return erro(res, 404, MSG.inexistente, m);
          if (m === 'convite_nao_pendente') return erro(res, 410, MSG.naoPendente, m);
          if (m === 'convite_expirado') return erro(res, 410, MSG.expirado, m);
          if (m === 'email_diferente') return erro(res, 403, MSG.emailDiferente, m);
          if (m === 'ja_e_membro') return erro(res, 409, 'Já faz parte desta associação.', m);
        }
        throw e2;
      }

      const { data: assoc, error: e3 } = await supabase
        .from('associacao')
        .select('id, nome, estado, fim_experimental')
        .eq('id', c.associacao_id)
        .single();
      if (e3) throw e3;
      return res.json({
        associacao: {
          id: assoc.id,
          nome: assoc.nome,
          estado: assoc.estado,
          fim_experimental: assoc.fim_experimental ?? null,
        },
        perfis: c.perfis,
      });
    } catch (e) {
      return next(e);
    }
  });

  return router;
}
