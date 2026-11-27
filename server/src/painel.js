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

  // Dados dos painéis B1 (Direção), B2 (Mesa da AG) e B3 (Colaborador), num só pedido.
  // Mesmo filtro do calendário: tarefas de eventos (Direção, Colaborador) e prazos à mão (Direção:
  // todos; Mesa da AG: só os da área AG; Colaborador: nenhum). Vários perfis somam o que veem.
  // Os prazos de documentos ficam fora do painel.
  router.get('/painel/resumo', membro, exigirPerfil('direcao', 'mesa_ag', 'colaborador'), async (req, res, next) => {
    try {
      const assocId = req.membro.associacaoId;
      const perfis = req.membro.perfis;
      const dia = hoje();
      const verEventos = perfis.includes('direcao') || perfis.includes('colaborador');
      const verManuais = perfis.includes('direcao') || perfis.includes('mesa_ag');

      // O service role ignora o RLS: filtrar sempre pela associação do pedido.
      let eventos = [];
      let tarefas = [];
      if (verEventos) {
        const { data: dadosEventos, error: e1 } = await supabase
          .from('evento')
          .select('id, nome, local, inicio, fim')
          .eq('associacao_id', assocId)
          .order('inicio', { ascending: true });
        if (e1) throw e1;
        const { data: dadosTarefas, error: e2 } = await supabase
          .from('tarefa_checklist')
          .select('id, evento_id, entidade, tarefa, prazo, tratada')
          .eq('associacao_id', assocId);
        if (e2) throw e2;
        eventos = dadosEventos ?? [];
        tarefas = dadosTarefas ?? [];
      }

      let manuais = [];
      if (verManuais) {
        let consulta = supabase
          .from('prazo_manual')
          .select('id, descricao, data, area')
          .eq('associacao_id', assocId);
        if (!perfis.includes('direcao')) consulta = consulta.eq('area', 'ag');
        const { data, error } = await consulta;
        if (error) throw error;
        manuais = data ?? [];
      }

      /** Item de uma lista de prazos; null se a data não for válida. */
      const item = (tipo, id, titulo, prazo, extra) => {
        const { nivel, dias } = urgencia({ prazo }, dia);
        if (dias === null) return null;
        return { tipo, id, titulo, data: String(prazo).slice(0, 10), dias, urgencia: nivel, ...extra };
      };

      const porEvento = new Map(eventos.map((e) => [e.id, e]));
      const contagem = new Map();
      const porTratar = [];
      for (const t of tarefas) {
        const c = contagem.get(t.evento_id) ?? { total: 0, tratadas: 0 };
        c.total += 1;
        if (t.tratada) c.tratadas += 1;
        contagem.set(t.evento_id, c);
        if (!t.tratada && porEvento.has(t.evento_id)) porTratar.push(t);
      }

      const proximos_eventos = eventos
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

      const itensTarefas = porTratar
        .map((t) => {
          const ev = porEvento.get(t.evento_id);
          return item('evento', t.id, t.tarefa, t.prazo, {
            evento: { id: ev.id, nome: ev.nome },
            entidade: t.entidade ?? null,
          });
        })
        .filter(Boolean);
      // Os prazos à mão já passados não entram no painel (continuam no calendário).
      const itensManuais = manuais
        .map((p) => item('manual', p.id, p.descricao, p.data, { area: p.area }))
        .filter((i) => i && i.dias >= 0);

      const porData = (a, b) => a.data.localeCompare(b.data) || a.titulo.localeCompare(b.titulo, 'pt');
      const todos = [...itensTarefas, ...itensManuais].sort(porData);
      const tarefas_urgentes = itensTarefas
        .filter((t) => t.urgencia === 'atrasado' || t.urgencia === 'urgente')
        .sort(porData);
      const em30 = todos.filter((i) => i.dias >= 0 && i.dias <= 30);

      return res.json({
        hoje: dia,
        proximos_eventos,
        tarefas_urgentes,
        proximos_prazos: todos.slice(0, LIMITE_PRAZOS),
        contadores: {
          tarefas_por_tratar: porTratar.length,
          eventos_com_tarefas_por_tratar: new Set(porTratar.map((t) => t.evento_id)).size,
          tarefas_atrasadas: itensTarefas.filter((t) => t.urgencia === 'atrasado').length,
          prazos_30_dias: em30.length,
          prazos_menos_15_dias: em30.filter((i) => i.dias < 15).length,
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
