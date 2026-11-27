import { Router } from 'express';
import { exigirMembro, exigirPerfil, exigirFinancas } from './permissoes.js';
import { mandatoAtual, pagamentosDoMandato, quotaEmDia } from './quota-calculo.js';
import { hojeEmPortugal } from './urgencia.js';
import { montarEmailLembreteQuota, enderecoPermitido } from './email.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const VALOR_MAXIMO = 99999999.99;

const MSG = {
  corrigir: 'Corrija os campos assinalados.',
  pedido: 'Pedido inválido.',
  socioInexistente: 'Este sócio não existe.',
  semMandato: 'Defina as datas do mandato antes de registar pagamentos.',
  semValor: 'Defina o valor da quota antes de registar pagamentos.',
  duplicado: 'Este sócio já tem a quota do mandato atual registada.',
  quotaEmDia: 'A quota deste sócio do mandato atual já está paga.',
  socioInativo: 'Este sócio está inativo, por isso não é possível enviar o lembrete.',
  semEmail: 'Este sócio não tem email registado.',
  emailNaoPermitido: 'O endereço de email deste sócio não pode receber mensagens.',
  envioFalhou: 'Não foi possível enviar o lembrete. Tente novamente mais tarde.',
  inicioBloqueado:
    'Já há pagamentos registados neste mandato, por isso a data de início não pode mudar, a não ser para começar um mandato novo depois do fim do atual. Pode alterar a data de fim e o valor da quota.',
};

const erro = (res, estado, mensagem, codigo, extra = {}) =>
  res.status(estado).json({ estado: 'erro', mensagem, codigo, ...extra });

function dataValida(v) {
  if (typeof v !== 'string' || !DATA.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

function valorValido(v) {
  return (
    typeof v === 'number' &&
    Number.isFinite(v) &&
    v > 0 &&
    v <= VALOR_MAXIMO &&
    Math.abs(v * 100 - Math.round(v * 100)) < 1e-6
  );
}

/** Valida o corpo de PUT /mandato. Devolve { valores } ou { campos }. */
export function validarMandato(corpo) {
  const campos = {};
  if (!dataValida(corpo.inicio_mandato)) campos.inicio_mandato = 'Indique uma data de início válida.';
  if (!dataValida(corpo.fim_mandato)) campos.fim_mandato = 'Indique uma data de fim válida.';
  if (!campos.inicio_mandato && !campos.fim_mandato && corpo.fim_mandato <= corpo.inicio_mandato) {
    campos.fim_mandato = 'A data de fim tem de ser depois da data de início.';
  }
  if (!valorValido(corpo.valor_quota)) {
    campos.valor_quota = 'Indique um valor superior a 0,00 €, com no máximo duas casas decimais.';
  }
  if (Object.keys(campos).length > 0) return { campos };
  return {
    valores: {
      inicio_mandato: corpo.inicio_mandato,
      fim_mandato: corpo.fim_mandato,
      valor_quota: Math.round(corpo.valor_quota * 100) / 100,
    },
  };
}

export function criarRotasQuotas(supabase, { hoje = () => hojeEmPortugal(), enviarEmail, modoEntrega = false } = {}) {
  const router = Router();
  const membro = exigirMembro(supabase);
  // Ler: Direção. Escrever: Direção com acesso a finanças.
  const ver = exigirPerfil('direcao');
  const escrever = exigirFinancas;

  const corpoValido = (req, res) => {
    const c = req.body;
    if (c === null || typeof c !== 'object' || Array.isArray(c)) {
      erro(res, 400, MSG.pedido, 'pedido_invalido');
      return false;
    }
    return true;
  };

  const definido = (m) => Boolean(m.inicio && m.fim);

  router.get('/', membro, ver, async (req, res, next) => {
    try {
      const assocId = req.membro.associacaoId;
      const m = await mandatoAtual(supabase, assocId);
      let emAtraso = [];
      if (definido(m)) {
        const { data, error } = await supabase
          .from('socio')
          .select('id, numero, nome, estado, email')
          .eq('associacao_id', assocId);
        if (error) throw error;
        const pagos = await pagamentosDoMandato(supabase, assocId, m.inicio);
        const { data: lembretes, error: e2 } = await supabase
          .from('lembrete_quota')
          .select('socio_id, enviado_em')
          .eq('associacao_id', assocId)
          .eq('inicio_mandato', m.inicio);
        if (e2) throw e2;
        // Último lembrete do mandato atual, por sócio.
        const ultimos = new Map();
        for (const l of lembretes ?? []) {
          const t = new Date(l.enviado_em).getTime();
          if (!ultimos.has(l.socio_id) || t > ultimos.get(l.socio_id).t) {
            ultimos.set(l.socio_id, { t, iso: new Date(l.enviado_em).toISOString() });
          }
        }
        emAtraso = (data ?? [])
          .filter((s) => s.estado === 'ativo' && !quotaEmDia(s.id, pagos))
          .sort((a, b) => a.numero - b.numero)
          .map((s) => ({
            id: s.id,
            numero: s.numero,
            nome: s.nome,
            ultimo_lembrete: ultimos.get(s.id)?.iso ?? null,
            tem_email: typeof s.email === 'string' && s.email.trim() !== '',
          }));
      }
      return res.json({
        mandato: { inicio: m.inicio, fim: m.fim },
        mandato_definido: definido(m),
        valor_quota: m.valorQuota,
        pode_editar: req.membro.acesso_financas,
        socios_em_atraso: emAtraso,
        total_em_atraso: emAtraso.length,
        ...(modoEntrega ? { lembrete_em_breve: true } : {}),
      });
    } catch (e) {
      return next(e);
    }
  });

  router.post('/pagamentos', membro, escrever, async (req, res, next) => {
    try {
      if (!corpoValido(req, res)) return undefined;
      const { socio_id: socioId, data_pagamento: dataCorpo } = req.body;
      // O valor nunca vem do cliente: é o valor da quota em vigor.
      if (typeof socioId !== 'string' || !UUID.test(socioId)) {
        return erro(res, 404, MSG.socioInexistente, 'socio_nao_encontrado');
      }
      const dia = hoje();
      if (dataCorpo !== undefined && dataCorpo !== null) {
        if (!dataValida(dataCorpo)) {
          return erro(res, 400, MSG.corrigir, 'dados_invalidos', {
            campos: { data_pagamento: 'Indique uma data de pagamento válida.' },
          });
        }
        if (dataCorpo > dia) {
          return erro(res, 400, MSG.corrigir, 'dados_invalidos', {
            campos: { data_pagamento: 'A data de pagamento não pode ser no futuro.' },
          });
        }
      }

      const assocId = req.membro.associacaoId;
      const m = await mandatoAtual(supabase, assocId);
      if (!definido(m)) return erro(res, 409, MSG.semMandato, 'mandato_nao_definido');
      if (!(m.valorQuota > 0)) return erro(res, 409, MSG.semValor, 'valor_quota_nao_definido');

      const id = socioId.toLowerCase();
      const { data: socio, error: e1 } = await supabase
        .from('socio')
        .select('id')
        .eq('id', id)
        .eq('associacao_id', assocId)
        .maybeSingle();
      if (e1) throw e1;
      if (!socio) return erro(res, 404, MSG.socioInexistente, 'socio_nao_encontrado');

      const pagos = await pagamentosDoMandato(supabase, assocId, m.inicio);
      if (quotaEmDia(id, pagos)) return erro(res, 409, MSG.duplicado, 'pagamento_duplicado');

      const { data, error } = await supabase
        .from('pagamento_quota')
        .insert({
          associacao_id: assocId,
          socio_id: id,
          inicio_mandato: m.inicio,
          valor: m.valorQuota,
          data_pagamento: dataCorpo ?? dia,
          registado_por: req.utilizador.id,
          registado_em: new Date().toISOString(),
        })
        .select('socio_id, inicio_mandato, valor, data_pagamento, registado_em')
        .single();
      if (error) {
        if (error.code === '23505') return erro(res, 409, MSG.duplicado, 'pagamento_duplicado');
        throw error;
      }
      return res.status(201).json({
        pagamento: {
          socio_id: data.socio_id,
          inicio_mandato: data.inicio_mandato,
          valor: Number(data.valor),
          data_pagamento: data.data_pagamento,
          registado_em: data.registado_em,
        },
      });
    } catch (e) {
      return next(e);
    }
  });

  // Lembrete manual: só a Direção com acesso a finanças, nunca automático. Sem limite de reenvios.
  // Em modo de entrega a rota não é registada e o pedido cai no 404 genérico.
  const lembrar = async (req, res, next) => {
    try {
      if (!corpoValido(req, res)) return undefined;
      const { socio_id: socioId } = req.body;
      if (typeof socioId !== 'string' || !UUID.test(socioId)) {
        return erro(res, 404, MSG.socioInexistente, 'socio_nao_encontrado');
      }
      const assocId = req.membro.associacaoId;
      const m = await mandatoAtual(supabase, assocId);
      if (!definido(m)) return erro(res, 409, MSG.semMandato, 'mandato_nao_definido');
      if (!(m.valorQuota > 0)) return erro(res, 409, MSG.semValor, 'valor_quota_nao_definido');

      const id = socioId.toLowerCase();
      const { data: socio, error: e1 } = await supabase
        .from('socio')
        .select('id, nome, email, estado')
        .eq('id', id)
        .eq('associacao_id', assocId)
        .maybeSingle();
      if (e1) throw e1;
      if (!socio) return erro(res, 404, MSG.socioInexistente, 'socio_nao_encontrado');
      if (socio.estado !== 'ativo') return erro(res, 409, MSG.socioInativo, 'socio_inativo');

      const pagos = await pagamentosDoMandato(supabase, assocId, m.inicio);
      if (quotaEmDia(id, pagos)) return erro(res, 409, MSG.quotaEmDia, 'quota_em_dia');

      const para = typeof socio.email === 'string' ? socio.email.trim() : '';
      if (!para) return erro(res, 409, MSG.semEmail, 'socio_sem_email');
      if (!enderecoPermitido(para)) return erro(res, 409, MSG.emailNaoPermitido, 'email_nao_permitido');

      const { data: assoc, error: e2 } = await supabase
        .from('associacao')
        .select('nome')
        .eq('id', assocId)
        .maybeSingle();
      if (e2) throw e2;

      // Envia primeiro: se falhar, nada é gravado.
      try {
        if (!enviarEmail) throw new Error('email_nao_configurado');
        await enviarEmail({
          para,
          ...montarEmailLembreteQuota({
            nomeSocio: socio.nome,
            associacao: assoc?.nome ?? 'a associação',
            valor: m.valorQuota,
            inicioMandato: m.inicio,
            fimMandato: m.fim,
          }),
        });
      } catch {
        return erro(res, 502, MSG.envioFalhou, 'envio_falhou');
      }

      const { data, error } = await supabase
        .from('lembrete_quota')
        .insert({
          associacao_id: assocId,
          socio_id: id,
          inicio_mandato: m.inicio,
          enviado_por: req.utilizador.id,
          enviado_em: new Date().toISOString(),
        })
        .select('socio_id, enviado_em')
        .single();
      if (error) {
        console.error('Lembrete de quota: o email já saiu mas o registo não foi gravado.');
        throw error;
      }
      return res.status(201).json({ lembrete: { socio_id: data.socio_id, enviado_em: data.enviado_em } });
    } catch (e) {
      return next(e);
    }
  };
  if (!modoEntrega) router.post('/lembretes', membro, escrever, lembrar);

  router.put('/mandato', membro, escrever, async (req, res, next) => {
    try {
      if (!corpoValido(req, res)) return undefined;
      const { valores, campos } = validarMandato(req.body);
      if (campos) return erro(res, 400, MSG.corrigir, 'dados_invalidos', { campos });

      const assocId = req.membro.associacaoId;
      const atual = await mandatoAtual(supabase, assocId);
      // Com pagamentos registados, o início só muda para abrir um mandato novo (a começar quando o atual
      // acaba). Os pagamentos antigos ficam guardados no mandato a que pertencem.
      const mandatoNovo = Boolean(atual.fim) && valores.inicio_mandato >= atual.fim;
      if (atual.inicio && valores.inicio_mandato !== atual.inicio && !mandatoNovo) {
        const pagos = await pagamentosDoMandato(supabase, assocId, atual.inicio);
        if (pagos.size > 0) {
          return erro(res, 409, MSG.inicioBloqueado, 'mandato_com_pagamentos', {
            campos: { inicio_mandato: MSG.inicioBloqueado },
          });
        }
      }

      const { error } = await supabase.from('associacao').update(valores).eq('id', assocId);
      if (error) throw error;
      return res.json({
        mandato: { inicio: valores.inicio_mandato, fim: valores.fim_mandato },
        mandato_definido: true,
        valor_quota: valores.valor_quota,
      });
    } catch (e) {
      return next(e);
    }
  });

  return router;
}
