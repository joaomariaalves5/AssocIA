import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { prepararBd } from './ajuda/bd.js';

const INES = '11111111-1111-4111-8111-111111111101';
const U1 = '77777777-7777-4777-8777-777777777701';
const U2 = '77777777-7777-4777-8777-777777777702';
const U3 = '77777777-7777-4777-8777-777777777703';

let bd;
let cliente;
let concelho;
let plano;

const criarUtilizador = (id, email) =>
  cliente.query(
    `insert into auth.users (id, aud, role, email, created_at, updated_at)
     values ($1, 'authenticated', 'authenticated', $2, now(), now())`,
    [id, email],
  );

/** Executa como service_role numa transação revertida só se reverter=true. */
async function comoPapel(papel, fn, { confirmar = false } = {}) {
  await cliente.query('begin');
  try {
    await cliente.query(`set local role ${papel}`);
    const r = await fn((sql, p) => cliente.query(sql, p));
    await cliente.query(confirmar ? 'commit' : 'rollback');
    return r;
  } catch (e) {
    await cliente.query('rollback');
    throw e;
  }
}

const registar = (q, utilizador, nif, nome = '  Associação Fictícia Nova ') =>
  q('select public.registar_associacao($1, $2, $3, $4, $5, $6, $7) as id', [
    utilizador, nome, nif, concelho, plano, '2026-01-01', '2028-12-31',
  ]);

beforeAll(async () => {
  bd = await prepararBd();
  cliente = new pg.Client({ connectionString: bd.url });
  await cliente.connect();
  concelho = (await cliente.query("select id from public.concelho where nome = 'Sardoal'")).rows[0].id;
  plano = (await cliente.query("select id from public.plano where nome = 'Normal'")).rows[0].id;
  await criarUtilizador(U1, 'novo.um@exemplo.pt');
  await criarUtilizador(U2, 'novo.dois@exemplo.pt');
  await criarUtilizador(U3, 'novo.tres@exemplo.pt');
}, 180_000);

afterAll(async () => {
  await cliente?.end().catch(() => {});
  await bd?.limpar();
}, 60_000);

describe('public.registar_associacao', () => {
  it('cria a associação experimental e o membro Direção administrador', async () => {
    const id = (await comoPapel('service_role', (q) => registar(q, U1, '509999999'), { confirmar: true })).rows[0].id;
    const a = (
      await cliente.query(
        `select nome, estado, fim_experimental::text as fim,
                ((now() at time zone 'Europe/Lisbon')::date + interval '1 month')::date::text as esperado
         from public.associacao where id = $1`,
        [id],
      )
    ).rows[0];
    expect(a.nome).toBe('Associação Fictícia Nova');
    expect(a.estado).toBe('experimental');
    expect(a.fim).toBe(a.esperado);
    const m = (
      await cliente.query(
        'select perfis::text[] as perfis, admin_conta, acesso_financas from public.membro where utilizador_id = $1 and associacao_id = $2',
        [U1, id],
      )
    ).rows;
    expect(m).toEqual([{ perfis: ['direcao'], admin_conta: true, acesso_financas: true }]);
  });

  it('segunda chamada do mesmo utilizador falha com ja_tem_associacao', async () => {
    await expect(
      comoPapel('service_role', (q) => registar(q, U1, '200000020')),
    ).rejects.toMatchObject({ code: 'P0001', message: 'ja_tem_associacao' });
    const { rows } = await cliente.query("select 1 from public.associacao where nif = '200000020'");
    expect(rows).toHaveLength(0);
  });

  it('NIF duplicado falha com 23505 e não deixa nada', async () => {
    await expect(
      comoPapel('service_role', (q) => registar(q, U2, '509999999', 'Outra Associação')),
    ).rejects.toMatchObject({ code: '23505', constraint: 'associacao_nif_key' });
    expect((await cliente.query('select 1 from public.membro where utilizador_id = $1', [U2])).rows).toHaveLength(0);
    expect((await cliente.query("select 1 from public.associacao where nome = 'Outra Associação'")).rows).toHaveLength(0);
  });

  it('as constraints de formato do NIF e do mandato têm os nomes esperados', async () => {
    const { rows } = await cliente.query(
      `select conname from pg_constraint
       where conrelid = 'public.associacao'::regclass and contype = 'c' order by conname`,
    );
    const nomes = rows.map((r) => r.conname);
    expect(nomes).toContain('associacao_nif_check');
    expect(nomes).toContain('associacao_check');
    const nif = await cliente
      .query("insert into public.associacao (nome, nif, concelho_id, plano_id) values ('X', 'abc', $1, $2)", [concelho, plano])
      .catch((e) => e);
    expect(nif).toMatchObject({ code: '23514', constraint: 'associacao_nif_check' });
    const mand = await cliente
      .query(
        "insert into public.associacao (nome, nif, concelho_id, plano_id, inicio_mandato, fim_mandato) values ('X', '500000000', $1, $2, '2026-02-01', '2026-01-01')",
        [concelho, plano],
      )
      .catch((e) => e);
    expect(mand).toMatchObject({ code: '23514', constraint: 'associacao_check' });
  });

  it('concorrência: o mesmo utilizador em duas ligações cria só uma associação', async () => {
    for (let ronda = 0; ronda < 5; ronda++) {
      const uid = `88888888-8888-4888-8888-88888888880${ronda}`;
      await criarUtilizador(uid, `concorrente.${ronda}@exemplo.pt`);
      const a = new pg.Client({ connectionString: bd.url });
      const b = new pg.Client({ connectionString: bd.url });
      await Promise.all([a.connect(), b.connect()]);
      try {
        const chamar = (c, nif) =>
          c.query('select public.registar_associacao($1, $2, $3, $4, $5, $6, $7) as id', [
            uid, `Concorrente ${ronda} ${nif}`, nif, concelho, plano, '2026-01-01', '2028-12-31',
          ]);
        const nifA = `5000001${ronda}1`;
        const nifB = `5000001${ronda}2`;
        const r = await Promise.allSettled([chamar(a, nifA), chamar(b, nifB)]);
        const ok = r.filter((x) => x.status === 'fulfilled');
        const falhas = r.filter((x) => x.status === 'rejected');
        expect(ok).toHaveLength(1);
        expect(falhas).toHaveLength(1);
        expect(falhas[0].reason).toMatchObject({ code: 'P0001', message: 'ja_tem_associacao' });
        const membros = await cliente.query('select associacao_id from public.membro where utilizador_id = $1', [uid]);
        expect(membros.rows).toHaveLength(1);
        const assocs = await cliente.query(
          'select id from public.associacao where nif in ($1, $2)',
          [nifA, nifB],
        );
        expect(assocs.rows).toHaveLength(1);
        expect(assocs.rows[0].id).toBe(membros.rows[0].associacao_id);
      } finally {
        await Promise.all([a.end().catch(() => {}), b.end().catch(() => {})]);
      }
    }
  }, 60_000);

  it('a Direção (authenticated) não pode chamar a função', async () => {
    await expect(
      comoPapel('authenticated', async (q) => {
        await q("select set_config('request.jwt.claim.sub', $1, true)", [INES]);
        return registar(q, U3, '200000020');
      }),
    ).rejects.toThrow(/permission denied/);
  });
});
