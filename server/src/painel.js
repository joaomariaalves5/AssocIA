import { Router } from 'express';
import { exigirMembro, exigirPerfil } from './permissoes.js';
import { hojeEmPortugal, urgencia } from './urgencia.js';
import { menuDosPerfis, perfilPrincipal, perfisDetalhe, painelTitulo } from './menus.js';

const LIMITE_PRAZOS = 5;

export function criarRotasPainel(supabase, { hoje = () => hojeEmPortugal(), modoEntrega = false } = {}) {
  const router = Router();
  const membro = exigirMembro(supabase);

  router.get('/painel', membro, async (req, res, next) => {
    try {
      const { id, email, metadados } = req.utilizador;
      const { data, error } = await supabase.from('utilizador').select('nome').eq('id', id).maybeSingle();
      if (error) throw error;
      const nomeMeta = typeof metadados?.nome === 'string' ? metadados.nome.trim() : '';
      const nome = data?.nome || nomeMeta || String(email ?? '').split('@')[0];
      const { perfis, associacao } = req.membro;
      return res.json({
        associacao,
        utilizador: { id, nome, email },
        perfis,
        perfis_detalhe: perfisDetalhe(perfis),
        painel: perfilPrincipal(perfis),
        painel_titulo: painelTitulo(perfis),
        menu: menuDosPerfis(perfis, { modoEntrega }),
      });
    } catch (e) {
      return next(e);
    }
  });

  // Dados dos painéis B1 (Direção) e B3 (Colaborador): próximos eventos e tarefas por prazo.
  router.get('/painel/eventos', membro, exigirPerfil('direcao', 'colaborador'), async (req, res, next) => {
    try {
      const assocId = req.membro.associacaoId;
      const dia = hoje();
      const { data: eventos, error: e1 } = await supabase
        .from('evento')
        .select('id, nome, local, inicio, fim')
        .eq('associacao_id', assocId)
        .order('inicio', { ascending: true });
      if (e1) throw e1;
      const { data: tarefas, error: e2 } = await supabase
        .from('tarefa_checklist')
        .select('id, evento_id, entidade, tarefa, prazo, tratada')
        .eq('associacao_id', assocId);
      if (e2) throw e2;

      const porEvento = new Map((eventos ?? []).map((e) => [e.id, e]));
      const contagem = new Map();
      const porTratar = [];
      for (const t of tarefas ?? []) {
        const c = contagem.get(t.evento_id) ?? { total: 0, tratadas: 0 };
        c.total += 1;
        if (t.tratada) c.tratadas += 1;
        contagem.set(t.evento_id, c);
        const ev = porEvento.get(t.evento_id);
        if (!t.tratada && ev) {
          const { nivel, dias } = urgencia(t, dia);
          porTratar.push({
            id: t.id,
            evento: { id: ev.id, nome: ev.nome },
            entidade: t.entidade ?? null,
            tarefa: t.tarefa,
            prazo: t.prazo ?? null,
            dias,
            nivel,
          });
        }
      }

      const proximos_eventos = (eventos ?? [])
        .filter((e) => String(e.fim) >= dia)
        .map((e) => {
          const c = contagem.get(e.id) ?? { total: 0, tratadas: 0 };
          return {
            id: e.id,
            nome: e.nome,
            local: e.local,
            inicio: e.inicio,
            fim: e.fim,
            total_tarefas: c.total,
            tarefas_tratadas: c.tratadas,
          };
        });

      const porPrazo = (a, b) => a.dias - b.dias || a.evento.nome.localeCompare(b.evento.nome, 'pt');
      const comPrazo = porTratar.filter((t) => t.dias !== null);
      const tarefas_urgentes = comPrazo
        .filter((t) => t.nivel === 'atrasado' || t.nivel === 'urgente')
        .sort(porPrazo);
      const proximos_prazos = comPrazo.filter((t) => t.dias <= 30).sort(porPrazo).slice(0, LIMITE_PRAZOS);
      const em30 = comPrazo.filter((t) => t.dias >= 0 && t.dias <= 30);

      return res.json({
        hoje: dia,
        proximos_eventos,
        tarefas_urgentes,
        proximos_prazos,
        contadores: {
          tarefas_por_tratar: porTratar.length,
          eventos_com_tarefas_por_tratar: new Set(porTratar.map((t) => t.evento.id)).size,
          tarefas_atrasadas: comPrazo.filter((t) => t.nivel === 'atrasado').length,
          prazos_30_dias: em30.length,
          prazos_menos_15_dias: em30.filter((t) => t.dias < 15).length,
        },
      });
    } catch (e) {
      return next(e);
    }
  });

  router.get('/membros', membro, exigirPerfil('direcao'), async (req, res, next) => {
    try {
      // O service role ignora o RLS: filtrar sempre pela associação do pedido.
      const { data, error } = await supabase
        .from('membro')
        .select('utilizador_id, perfis, cargo, admin_conta, acesso_financas, utilizador:utilizador_id(nome, email)')
        .eq('associacao_id', req.membro.associacaoId);
      if (error) throw error;
      const membros = (Array.isArray(data) ? data : [])
        .map((m) => {
          const u = Array.isArray(m.utilizador) ? m.utilizador[0] : m.utilizador;
          return {
            utilizador_id: m.utilizador_id,
            nome: u?.nome ?? '',
            email: u?.email ?? '',
            perfis: m.perfis ?? [],
            cargo: m.cargo ?? null,
            admin_conta: Boolean(m.admin_conta),
            acesso_financas: Boolean(m.acesso_financas),
          };
        })
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
      return res.json({ membros });
    } catch (e) {
      return next(e);
    }
  });

  return router;
}
