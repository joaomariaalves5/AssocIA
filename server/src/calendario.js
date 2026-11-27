import { Router } from 'express';
import { exigirMembro } from './permissoes.js';
import { hojeEmPortugal, urgencia } from './urgencia.js';
import { ROTULO_PERFIL_PRAZO as ROTULO_PERFIL, podeGerirPrazo } from './prazos.js';

const DATA = /^\d{4}-\d{2}-\d{2}$/;

function dataValida(valor) {
  if (!DATA.test(valor)) return false;
  const d = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === valor;
}

// B4: prazos de documentos (Direção, Mesa da AG), de tarefas de eventos (Direção, Colaborador)
// e prazos inseridos à mão (Direção: todos; Mesa da AG: só os da área AG; Colaborador: nenhum).
// Em modo de entrega, os prazos de documentos não são consultados nem devolvidos; os à mão continuam.
export function criarRotasCalendario(supabase, { hoje = () => hojeEmPortugal(), modoEntrega = false } = {}) {
  const router = Router();
  const membro = exigirMembro(supabase);

  router.get('/calendario', membro, async (req, res, next) => {
    try {
      const { de, ate } = req.query;
      for (const v of [de, ate]) {
        if (v !== undefined && (typeof v !== 'string' || !dataValida(v))) {
          return res.status(400).json({
            estado: 'erro',
            mensagem: 'Intervalo de datas inválido. Use o formato AAAA-MM-DD.',
            codigo: 'intervalo_invalido',
          });
        }
      }
      if (de && ate && de > ate) {
        return res.status(400).json({
          estado: 'erro',
          mensagem: 'A data inicial não pode ser posterior à data final.',
          codigo: 'intervalo_invalido',
        });
      }

      const assocId = req.membro.associacaoId;
      const perfis = req.membro.perfis;
      const dia = hoje();
      const verDocumentos = !modoEntrega && (perfis.includes('direcao') || perfis.includes('mesa_ag'));
      const verEventos = perfis.includes('direcao') || perfis.includes('colaborador');
      const verManuais = perfis.includes('direcao') || perfis.includes('mesa_ag');
      const itens = [];

      /** Nomes (utilizador.nome) por id. */
      const lerNomes = async (ids) => {
        const unicos = [...new Set(ids.filter(Boolean))];
        if (!unicos.length) return new Map();
        const { data, error } = await supabase.from('utilizador').select('id, nome').in('id', unicos);
        if (error) throw error;
        return new Map((data ?? []).map((u) => [u.id, u.nome]));
      };

      if (verDocumentos) {
        const { data: prazos, error } = await supabase
          .from('prazo_documento')
          .select('id, documento_id, descricao, data, trecho_origem, confirmado_por, confirmado_perfil')
          .eq('associacao_id', assocId);
        if (error) throw error;
        const lista = prazos ?? [];
        const idsDocs = [...new Set(lista.map((p) => p.documento_id))];
        const titulos = new Map();
        if (idsDocs.length) {
          const { data, error: e } = await supabase
            .from('documento')
            .select('id, titulo')
            .eq('associacao_id', assocId)
            .in('id', idsDocs);
          if (e) throw e;
          for (const d of data ?? []) titulos.set(d.id, d.titulo);
        }
        const nomes = await lerNomes(lista.map((p) => p.confirmado_por));
        for (const p of lista) {
          itens.push({
            tipo: 'documento',
            id: p.id,
            titulo: p.descricao,
            data: p.data,
            urgencia: urgencia({ prazo: p.data }, dia),
            documento_id: p.documento_id,
            documento_titulo: titulos.get(p.documento_id) ?? null,
            trecho_origem: p.trecho_origem,
            confirmado_por_nome: nomes.get(p.confirmado_por) ?? null,
            confirmado_perfil: p.confirmado_perfil,
            confirmado_perfil_rotulo: ROTULO_PERFIL[p.confirmado_perfil] ?? null,
          });
        }
      }

      if (verEventos) {
        const { data: eventos, error: e1 } = await supabase
          .from('evento')
          .select('id, nome')
          .eq('associacao_id', assocId);
        if (e1) throw e1;
        const { data: tarefas, error: e2 } = await supabase
          .from('tarefa_checklist')
          .select('id, evento_id, tarefa, prazo, tratada')
          .eq('associacao_id', assocId);
        if (e2) throw e2;
        const porEvento = new Map((eventos ?? []).map((e) => [e.id, e]));
        for (const t of tarefas ?? []) {
          const ev = porEvento.get(t.evento_id);
          if (t.tratada || !t.prazo || !ev) continue;
          itens.push({
            tipo: 'evento',
            id: t.id,
            titulo: t.tarefa,
            data: String(t.prazo).slice(0, 10),
            urgencia: urgencia(t, dia),
            evento_id: ev.id,
            evento_nome: ev.nome,
          });
        }
      }

      if (verManuais) {
        let consulta = supabase
          .from('prazo_manual')
          .select('id, descricao, data, area, criado_por, criado_perfil')
          .eq('associacao_id', assocId);
        if (!perfis.includes('direcao')) consulta = consulta.eq('area', 'ag');
        const { data: manuais, error } = await consulta;
        if (error) throw error;
        const nomes = await lerNomes((manuais ?? []).map((p) => p.criado_por));
        for (const p of manuais ?? []) {
          itens.push({
            tipo: 'manual',
            id: p.id,
            titulo: p.descricao,
            data: p.data,
            urgencia: urgencia({ prazo: p.data }, dia),
            area: p.area,
            criado_por_nome: nomes.get(p.criado_por) ?? null,
            criado_perfil: p.criado_perfil,
            criado_perfil_rotulo: ROTULO_PERFIL[p.criado_perfil] ?? null,
            pode_editar: podeGerirPrazo(perfis, p.area),
          });
        }
      }

      const filtrados = itens
        .filter((i) => (!de || i.data >= de) && (!ate || i.data <= ate))
        .map((i) => ({ ...i, urgencia: i.urgencia.nivel, dias: i.urgencia.dias }))
        .sort((a, b) => a.data.localeCompare(b.data) || a.titulo.localeCompare(b.titulo, 'pt'));

      return res.json({ hoje: dia, itens: filtrados });
    } catch (e) {
      return next(e);
    }
  });

  return router;
}
