import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { prepararBd } from './ajuda/bd.js';
import { semearChecklists } from '../scripts/seed-checklists.js';

// Corre o passo de seed contra um Postgres real (migrations + seed.sql) e confirma o caso de referência.
const EV_SEED = '77777777-7777-4777-8777-777777777701';
let bd;
let c;

const acessoPg = (q) => ({
  lerEvento: async (id) => (await q('select * from public.evento where id=$1', [id])).rows[0] ?? null,
  lerRegras: async () =>
    (
      await q(`select r.*, jsonb_build_object('nome', k.nome, 'ordem', k.ordem) as categoria
               from public.regra_licenciamento r left join public.categoria_regra k on k.id = r.categoria_regra_id`)
    ).rows,
  lerFeriados: async () =>
    (await q(`select to_char(data,'YYYY-MM-DD') as data, nome, ambito from public.feriado`)).rows,
  guardar: (assoc, ev, dados, tarefas, uid) =>
    q('select public.guardar_evento($1,$2,$3::jsonb,$4::jsonb,$5)', [
      assoc, ev, JSON.stringify(dados), JSON.stringify(tarefas), uid,
    ]),
});

beforeAll(async () => {
  bd = await prepararBd();
  c = new pg.Client({ connectionString: bd.url });
  await c.connect();
}, 180_000);

afterAll(async () => {
  await c?.end().catch(() => {});
  await bd?.limpar();
});

describe('seed de checklists', () => {
  it('a festa fica com 10 tarefas de 5 entidades e repetir não duplica', async () => {
    const q = (sql, p) => c.query(sql, p);
    const resumo = async () =>
      (
        await q(
          'select count(*)::int n, count(distinct entidade)::int e from public.tarefa_checklist where evento_id=$1',
          [EV_SEED],
        )
      ).rows[0];
    expect(await resumo()).toEqual({ n: 0, e: 0 });
    await semearChecklists(acessoPg(q));
    expect(await resumo()).toEqual({ n: 10, e: 5 });
    await semearChecklists(acessoPg(q));
    expect(await resumo()).toEqual({ n: 10, e: 5 });
  });
});
