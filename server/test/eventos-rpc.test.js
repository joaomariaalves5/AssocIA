import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { prepararBd } from './ajuda/bd.js';

// Testa a função SQL public.guardar_evento (reconciliação atómica da checklist) numa BD real.
const ESTIMULO = '22222222-2222-4222-8222-222222222201';
const INES = '11111111-1111-4111-8111-111111111101';
const EV_SEED = '77777777-7777-4777-8777-777777777701';

let bd;
let cliente;

const dados = (extra = {}) => ({
  tipo: 'feira', nome: 'Feira de teste', local: 'Largo', inicio: '2026-12-01', fim: '2026-12-02',
  hora_inicio: null, hora_fim: null, lotacao: 50,
  inclui: { musica_gravada: false, musica_ao_vivo: false, venda_bebidas: false, espaco_municipal: false },
  ...extra,
});

async function emTransacao(fn) {
  await cliente.query('begin');
  try {
    return await fn((sql, p) => cliente.query(sql, p));
  } finally {
    await cliente.query('rollback');
  }
}

const guardar = (q, eventoId, d, tarefas) =>
  q('select public.guardar_evento($1, $2, $3::jsonb, $4::jsonb, $5) as id', [
    ESTIMULO, eventoId, JSON.stringify(d), JSON.stringify(tarefas), INES,
  ]);

beforeAll(async () => {
  bd = await prepararBd();
  cliente = new pg.Client({ connectionString: bd.url });
  await cliente.connect();
}, 180_000);

afterAll(async () => {
  await cliente?.end().catch(() => {});
  await bd?.limpar();
});

describe('guardar_evento', () => {
  it('cria, reconcilia e nunca altera tarefas tratadas', async () => {
    await emTransacao(async (q) => {
      const { rows: regras } = await q('select id from public.regra_licenciamento order by ordem, id limit 4');
      const [r1, r2, r3, r4] = regras.map((x) => x.id);
      const t = (regra_id, tarefa, prazo = '2026-11-20') => ({
        regra_id, entidade: 'X', tarefa, prazo, fonte: 'f', data_verificacao: null, a_verificar: true,
        quem_perguntar: null, estado_enquadramento: 'confirmado', observacoes: null, ordem: 1,
      });
      const { rows: [{ id }] } = await guardar(q, null, dados({ concelho_id: (await q('select id from public.concelho limit 1')).rows[0].id }), [t(r1, 'T1'), t(r2, 'T2'), t(r3, 'T3')]);
      expect((await q('select count(*)::int n from public.tarefa_checklist where evento_id=$1', [id])).rows[0].n).toBe(3);

      await q(`update public.tarefa_checklist set tratada=true, tratada_por=$2, tratada_perfil='direcao', tratada_em=now() where evento_id=$1 and regra_id=$3`, [id, INES, r1]);
      await q(`update public.tarefa_checklist set tratada=true, tratada_por=$2, tratada_perfil='direcao', tratada_em=now() where evento_id=$1 and regra_id=$3`, [id, INES, r2]);

      // Nova geração: r1 (tratada) mudou de prazo e texto; r2 (tratada) já não se aplica; r3 (não tratada) já não se aplica; r4 é nova.
      const { rows: [{ concelho_id }] } = await q('select concelho_id from public.evento where id=$1', [id]);
      await guardar(q, id, dados({ nome: 'Renomeada', concelho_id }), [t(r1, 'T1 alterada', '2027-01-01'), t(r4, 'T4')]);

      const { rows } = await q('select regra_id, tarefa, prazo::text, tratada from public.tarefa_checklist where evento_id=$1', [id]);
      const por = Object.fromEntries(rows.map((x) => [x.regra_id, x]));
      expect(Object.keys(por).sort()).toEqual([r1, r2, r4].sort());
      expect(por[r1]).toMatchObject({ tarefa: 'T1', prazo: '2026-11-20', tratada: true });
      expect(por[r2].tratada).toBe(true);
      expect(por[r4]).toMatchObject({ tarefa: 'T4', tratada: false });
      expect((await q('select nome from public.evento where id=$1', [id])).rows[0].nome).toBe('Renomeada');
    });
  });

  it('não edita eventos de outra associação', async () => {
    await emTransacao(async (q) => {
      await q('savepoint s');
      const { rows: [{ id: concelho_id }] } = await q('select id from public.concelho limit 1');
      await expect(
        q('select public.guardar_evento($1, $2, $3::jsonb, $4::jsonb, $5)', [
          '22222222-2222-4222-8222-222222222202', EV_SEED, JSON.stringify(dados({ concelho_id })), '[]', INES,
        ]),
      ).rejects.toThrow(/evento_inexistente/);
    });
  });
});
