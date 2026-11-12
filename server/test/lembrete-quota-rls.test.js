import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { prepararBd } from './ajuda/bd.js';

const INES = '11111111-1111-4111-8111-111111111101'; // Direção
const MESA = '11111111-1111-4111-8111-111111111104'; // Mesa da AG
const MARTA = '11111111-1111-4111-8111-111111111105'; // Colaborador
const ESTIMULO = '22222222-2222-4222-8222-222222222201';
const OUTRA = '22222222-2222-4222-8222-222222222202';
const OUTRO_UTIL = '11111111-1111-4111-8111-111111111199';
const SOCIO_OUTRA = '99999999-9999-4999-8999-999999990001';
const SOCIO_1 = '99999999-9999-4999-8999-999999000001';
const L_ESTIMULO = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaa0001';
const L_OUTRA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaa0002';

let bd;
let cliente;

async function como(uuid, fn) {
  await cliente.query('begin');
  try {
    await cliente.query('set local role authenticated');
    await cliente.query("select set_config('request.jwt.claim.sub', $1, true)", [uuid]);
    return await fn((sql, params) => cliente.query(sql, params));
  } finally {
    await cliente.query('rollback');
  }
}

beforeAll(async () => {
  bd = await prepararBd();
  cliente = new pg.Client({ connectionString: bd.url });
  await cliente.connect();
  await cliente.query(
    `insert into auth.users (id, instance_id, aud, role, email)
     values ($1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'outro@exemplo.pt')
     on conflict do nothing`,
    [OUTRO_UTIL],
  );
  await cliente.query(
    `insert into public.associacao (id, nome, nif, concelho_id, plano_id, inicio_mandato)
     select $1, 'Outra Associação', '500000000', (select id from public.concelho limit 1), (select id from public.plano limit 1), date '2025-03-15'`,
    [OUTRA],
  );
  await cliente.query(
    `insert into public.membro (utilizador_id, associacao_id, perfis) values ($1, $2, '{direcao}')`,
    [OUTRO_UTIL, OUTRA],
  );
  await cliente.query(
    `insert into public.socio (id, associacao_id, numero, nome) values ($1, $2, 1, 'Sócio Outra')`,
    [SOCIO_OUTRA, OUTRA],
  );
  await cliente.query(
    `insert into public.lembrete_quota (id, associacao_id, socio_id, inicio_mandato, enviado_por)
     values ($1, $2, $3, date '2025-03-15', $4), ($5, $6, $7, date '2025-03-15', $8)`,
    [L_ESTIMULO, ESTIMULO, SOCIO_1, INES, L_OUTRA, OUTRA, SOCIO_OUTRA, OUTRO_UTIL],
  );
}, 180_000);

afterAll(async () => {
  await cliente?.end().catch(() => {});
  await bd?.limpar();
}, 60_000);

describe('lembrete_quota: leitura', () => {
  for (const [nome, u] of [['Direção', INES], ['Mesa da AG', MESA], ['Colaborador', MARTA]]) {
    it(`${nome} vê só os lembretes da sua associação`, async () => {
      await como(u, async (q) => {
        expect((await q('select id from public.lembrete_quota')).rows.map((r) => r.id)).toEqual([L_ESTIMULO]);
      });
    });
  }

  it('o membro da outra associação só vê os seus', async () => {
    await como(OUTRO_UTIL, async (q) => {
      expect((await q('select id from public.lembrete_quota')).rows.map((r) => r.id)).toEqual([L_OUTRA]);
    });
  });

  it('o anónimo não lê', async () => {
    await cliente.query('begin');
    try {
      await cliente.query('set local role anon');
      await expect(cliente.query('select 1 from public.lembrete_quota')).rejects.toThrow(/permission denied/);
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });
});

describe('lembrete_quota: sem escrita pela API (escreve o servidor)', () => {
  const casos = [
    [
      'insert',
      `insert into public.lembrete_quota (associacao_id, socio_id, inicio_mandato, enviado_por)
       values ('${ESTIMULO}', '${SOCIO_1}', date '2025-03-15', '${INES}')`,
    ],
    ['update', "update public.lembrete_quota set inicio_mandato = date '2000-01-01'"],
    ['delete', 'delete from public.lembrete_quota'],
  ];
  for (const [perfil, u] of [['Direção', INES], ['Mesa da AG', MESA], ['Colaborador', MARTA], ['outra associação', OUTRO_UTIL]]) {
    for (const [nome, sql] of casos) {
      it(`${perfil}: ${nome} é recusado`, async () => {
        await cliente.query('begin');
        try {
          await cliente.query('set local role authenticated');
          await cliente.query("select set_config('request.jwt.claim.sub', $1, true)", [u]);
          let bloqueado;
          try {
            bloqueado = (await cliente.query(sql)).rowCount === 0;
          } catch (e) {
            bloqueado = /permission denied|row-level security/.test(e.message);
          }
          expect(bloqueado).toBe(true);
        } finally {
          await cliente.query('rollback').catch(() => {});
        }
      });
    }
  }

  it('o servidor (service_role) escreve', async () => {
    await cliente.query('begin');
    try {
      await cliente.query('set local role service_role');
      const r = await cliente.query(
        `insert into public.lembrete_quota (associacao_id, socio_id, inicio_mandato, enviado_por)
         values ($1, $2, date '2025-03-15', $3) returning enviado_em`,
        [ESTIMULO, SOCIO_1, INES],
      );
      expect(r.rows[0].enviado_em).toBeTruthy();
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });

  it('o lembrete tem de ser de um sócio da mesma associação', async () => {
    await cliente.query('begin');
    try {
      await cliente.query('set local role service_role');
      await expect(
        cliente.query(
          `insert into public.lembrete_quota (associacao_id, socio_id, inicio_mandato, enviado_por)
           values ($1, $2, date '2025-03-15', $3)`,
          [OUTRA, SOCIO_1, INES],
        ),
      ).rejects.toThrow(/foreign key/);
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });
});
