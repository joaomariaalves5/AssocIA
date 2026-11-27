import { Router } from 'express';
import { exigirMembro } from './permissoes.js';
import { hojeEmPortugal, urgencia } from './urgencia.js';

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const ROTULO_PERFIL = { direcao: 'Direção', mesa_ag: 'Mesa da AG' };

function dataValida(valor) {
  if (!DATA.test(valor)) return false;
  const d = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === valor;
}

// B4: prazos de documentos (Direção, Mesa da AG) e de tarefas de eventos (Direção, Colaborador).
// Em modo de entrega, os prazos de documentos não são consultados nem devolvidos.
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
      const itens = [];

      if (verDocumentos) {
        const { data: prazos, error } = await supabase
          .from('prazo_documento')
          .select('id, documento_id, descricao, data, trecho_origem, confirmado_por, confirmado_perfil')
          .eq('associacao_id', assocId);
        if (error) throw error;
        const lista = prazos ?? [];
        const idsDocs = [...new Set(lista.map((p) => p.documento_id))];
        const idsPessoas = [...new Set(lista.map((p) => p.confirmado_por).filter(Boolean))];
        const titulos = new Map();
        const nomes = new Map();
        if (idsDocs.length) {
          const { data, error: e } = await supabase
            .from('documento')
            .select('id, titulo')
            .eq('associacao_id', assocId)
            .in('id', idsDocs);
          if (e) throw e;
          for (const d of data ?? []) titulos.set(d.id, d.titulo);
        }
        if (idsPessoas.length) {
          const { data, error: e } = await supabase.from('utilizador').select('id, nome').in('id', idsPessoas);
          if (e) throw e;
          for (const u of data ?? []) nomes.set(u.id, u.nome);
        }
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
