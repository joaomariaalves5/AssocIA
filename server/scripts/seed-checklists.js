// Passo de seed: gera a checklist dos eventos de exemplo com o motor de licenciamento.
// Corre DEPOIS de `npx supabase db reset` (que carrega migrations e seed.sql). Idempotente: usa a
// função guardar_evento, que reconcilia por regra e nunca altera tarefas já tratadas.
// Só toca nos eventos de exemplo listados abaixo. Usa SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY do ambiente.
import { fileURLToPath } from 'node:url';
import { gerarChecklist } from '../src/licenciamento/motor.js';
import { prepararRegras } from '../src/eventos.js';

export const EVENTOS_SEED = ['77777777-7777-4777-8777-777777777701'];

const CAMPOS =
  'id, associacao_id, criado_por, tipo, nome, local, concelho_id, inicio, fim, hora_inicio, hora_fim, lotacao, inclui';

const hhmm = (h) => (h ? String(h).slice(0, 5) : null);

/**
 * `acesso` abstrai a base de dados:
 *   lerEvento(id) -> linha do evento | null; lerRegras() -> regras com `categoria` {nome, ordem};
 *   lerFeriados() -> [{ data, nome, ambito }]; guardar(assocId, eventoId, dados, tarefas, utilizadorId).
 */
export async function semearChecklists(acesso, ids = EVENTOS_SEED) {
  const regras = prepararRegras(await acesso.lerRegras());
  const feriados = await acesso.lerFeriados();
  const feitos = [];
  for (const id of ids) {
    const e = await acesso.lerEvento(id);
    if (!e) continue; // o evento não existe nesta base: nada a fazer
    const dados = {
      tipo: e.tipo,
      nome: e.nome,
      local: e.local,
      concelho_id: e.concelho_id,
      inicio: e.inicio,
      fim: e.fim,
      hora_inicio: hhmm(e.hora_inicio),
      hora_fim: hhmm(e.hora_fim),
      lotacao: e.lotacao,
      inclui: e.inclui,
    };
    const tarefas = gerarChecklist(dados, regras, feriados);
    await acesso.guardar(e.associacao_id, e.id, dados, tarefas, e.criado_por);
    feitos.push({ id: e.id, tarefas: tarefas.length });
  }
  return feitos;
}

export function acessoSupabase(supabase) {
  const ok = ({ data, error }) => {
    if (error) throw error;
    return data;
  };
  return {
    lerEvento: async (id) => ok(await supabase.from('evento').select(CAMPOS).eq('id', id).maybeSingle()),
    lerRegras: async () =>
      ok(await supabase.from('regra_licenciamento').select('*, categoria:categoria_regra_id(nome, ordem)')),
    lerFeriados: async () => ok(await supabase.from('feriado').select('data, nome, ambito')),
    guardar: async (assocId, eventoId, dados, tarefas, utilizadorId) =>
      ok(
        await supabase.rpc('guardar_evento', {
          p_associacao_id: assocId,
          p_evento_id: eventoId,
          p_dados: dados,
          p_tarefas: tarefas,
          p_utilizador_id: utilizadorId,
        }),
      ),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { supabase } = await import('../src/supabase.js');
  if (!supabase) {
    console.error('Faltam SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ambiente (.env).');
    process.exit(1);
  }
  try {
    const feitos = await semearChecklists(acessoSupabase(supabase));
    for (const f of feitos) console.log(`Evento ${f.id}: ${f.tarefas} tarefas.`);
    if (feitos.length === 0) console.log('Nenhum evento de exemplo encontrado. Corra primeiro "npx supabase db reset".');
  } catch {
    console.error('Não foi possível gerar as checklists de exemplo. Confirme que a base de dados está ativa e com as migrations.');
    process.exit(1);
  }
}
