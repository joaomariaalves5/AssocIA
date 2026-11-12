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
    `insert into public.pagamento_quota (associacao_id, socio_id, inicio_mandato, valor, data_pagamento)
     values ($1, $2, date '2025-03-15', 10, date '2025-04-01')`,
    [OUTRA, SOCIO_OUTRA],
  );
}, 180_000);

afterAll(async () => {
  await cliente?.end().catch(() => {});
  await bd?.limpar();
}, 60_000);

describe('sócios: seed', () => {
  it('a Estímulo tem 84 sócios ativos e 72 com a quota do mandato atual paga', async () => {
    const s = await cliente.query(
      'select count(*)::int n from public.socio where associacao_id = $1 and estado = $2',
      [ESTIMULO, 'ativo'],
    );
    expect(s.rows[0].n).toBe(84);
    const p = await cliente.query(
      `select count(*)::int n from public.pagamento_quota p join public.associacao a on a.id = p.associacao_id
       where a.id = $1 and p.inicio_mandato = a.inicio_mandato and p.valor = 10`,
      [ESTIMULO],
    );
    expect(p.rows[0].n).toBe(72);
  });

  it('a vista socio_com_voto devolve 72 sócios', async () => {
    const { rows } = await cliente.query(
      'select count(*)::int n from public.socio_com_voto where associacao_id = $1',
      [ESTIMULO],
    );
    expect(rows[0].n).toBe(72);
  });
});

describe('sócios: leitura por perfil e associação', () => {
  for (const [nome, u] of [['Direção', INES], ['Mesa da AG', MESA], ['Colaborador', MARTA]]) {
    it(`${nome} vê os 84 sócios, os 72 pagamentos e os 72 com voto da sua associação`, async () => {
      await como(u, async (q) => {
        expect((await q('select count(*)::int n from public.socio')).rows[0].n).toBe(84);
        expect((await q('select count(*)::int n from public.pagamento_quota')).rows[0].n).toBe(72);
        expect((await q('select count(*)::int n from public.socio_com_voto')).rows[0].n).toBe(72);
      });
    });
  }

  it('o membro da outra associação só vê os seus', async () => {
    await como(OUTRO_UTIL, async (q) => {
      expect((await q('select id from public.socio')).rows.map((r) => r.id)).toEqual([SOCIO_OUTRA]);
      expect((await q('select socio_id from public.pagamento_quota')).rows.map((r) => r.socio_id)).toEqual([SOCIO_OUTRA]);
      expect((await q('select id from public.socio_com_voto')).rows.map((r) => r.id)).toEqual([SOCIO_OUTRA]);
    });
  });

  it('o anónimo não lê', async () => {
    await cliente.query('begin');
    try {
      await cliente.query('set local role anon');
      await expect(cliente.query('select 1 from public.socio')).rejects.toThrow(/permission denied/);
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });
});

describe('sócios: sem escrita pela API (escreve o servidor)', () => {
  const casos = [
    ['insert socio', `insert into public.socio (associacao_id, numero, nome) values ('${ESTIMULO}', 500, 'X')`],
    ['update socio', "update public.socio set nome = 'X'"],
    ['delete socio', 'delete from public.socio'],
    [
      'insert pagamento',
      `insert into public.pagamento_quota (associacao_id, socio_id, inicio_mandato, valor, data_pagamento)
       values ('${ESTIMULO}', '${SOCIO_1}', date '2020-01-01', 10, date '2020-02-01')`,
    ],
    ['update pagamento', 'update public.pagamento_quota set valor = 1'],
    ['delete pagamento', 'delete from public.pagamento_quota'],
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
        `insert into public.socio (associacao_id, numero, nome) values ($1, 500, 'Sócio Novo') returning estado`,
        [ESTIMULO],
      );
      expect(r.rows[0].estado).toBe('ativo');
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });
});

describe('sócios: constraints', () => {
  async function rejeita(sql, params, erro) {
    await cliente.query('begin');
    try {
      await expect(cliente.query(sql, params)).rejects.toThrow(erro);
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  }

  it('o número é único por associação', () =>
    rejeita('insert into public.socio (associacao_id, numero, nome) values ($1, 1, $2)', [ESTIMULO, 'Duplicado'], /unique|duplicate/));

  it('no máximo um pagamento por sócio e mandato', () =>
    rejeita(
      `insert into public.pagamento_quota (associacao_id, socio_id, inicio_mandato, valor, data_pagamento)
       values ($1, $2, date '2025-03-15', 10, date '2025-05-01')`,
      [ESTIMULO, SOCIO_1],
      /unique|duplicate/,
    ));

  it('o pagamento tem de ser da mesma associação do sócio', () =>
    rejeita(
      `insert into public.pagamento_quota (associacao_id, socio_id, inicio_mandato, valor, data_pagamento)
       values ($1, $2, date '2030-01-01', 10, date '2030-02-01')`,
      [OUTRA, SOCIO_1],
      /foreign key/,
    ));

  it('um sócio inativo não tem direito a voto', async () => {
    await cliente.query('begin');
    try {
      await cliente.query('update public.socio set estado = $1 where id = $2', ['inativo', SOCIO_1]);
      const { rows } = await cliente.query(
        'select count(*)::int n from public.socio_com_voto where associacao_id = $1',
        [ESTIMULO],
      );
      expect(rows[0].n).toBe(71);
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });
});

describe('quota por mandato: associacao.valor_quota', () => {
  it('a seed define 10,00 € para a Estímulo e a outra associação não tem valor', async () => {
    const { rows } = await cliente.query(
      'select id, valor_quota from public.associacao where id in ($1, $2)',
      [ESTIMULO, OUTRA],
    );
    const v = Object.fromEntries(rows.map((r) => [r.id, r.valor_quota]));
    expect(v[ESTIMULO]).toBe('10.00');
    expect(v[OUTRA]).toBeNull();
  });

  it('cada membro lê o valor_quota só da sua associação', async () => {
    await como(INES, async (q) => {
      const { rows } = await q('select id, valor_quota from public.associacao');
      expect(rows).toEqual([{ id: ESTIMULO, valor_quota: '10.00' }]);
    });
    await como(OUTRO_UTIL, async (q) => {
      const { rows } = await q('select id, valor_quota from public.associacao');
      expect(rows).toEqual([{ id: OUTRA, valor_quota: null }]);
    });
  });

  for (const [perfil, u] of [['Direção', INES], ['Mesa da AG', MESA], ['Colaborador', MARTA], ['outra associação', OUTRO_UTIL]]) {
    it(`${perfil}: não altera valor_quota pela API`, async () => {
      await cliente.query('begin');
      try {
        await cliente.query('set local role authenticated');
        await cliente.query("select set_config('request.jwt.claim.sub', $1, true)", [u]);
        let bloqueado;
        try {
          bloqueado = (await cliente.query('update public.associacao set valor_quota = 99')).rowCount === 0;
        } catch (e) {
          bloqueado = /permission denied|row-level security/.test(e.message);
        }
        expect(bloqueado).toBe(true);
      } finally {
        await cliente.query('rollback').catch(() => {});
      }
    });
  }

  it('o servidor (service_role) altera o valor_quota', async () => {
    await cliente.query('begin');
    try {
      await cliente.query('set local role service_role');
      const r = await cliente.query(
        'update public.associacao set valor_quota = 12.50 where id = $1 returning valor_quota',
        [ESTIMULO],
      );
      expect(r.rows[0].valor_quota).toBe('12.50');
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });

  async function rejeita(sql, params, erro) {
    await cliente.query('begin');
    try {
      await expect(cliente.query(sql, params)).rejects.toThrow(erro);
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  }

  it('rejeita valor_quota negativo', () =>
    rejeita('update public.associacao set valor_quota = -1 where id = $1', [ESTIMULO], /check/));

  it('rejeita mandato com fim anterior ou igual ao início', async () => {
    await rejeita(
      "update public.associacao set fim_mandato = date '2025-03-15' where id = $1",
      [ESTIMULO],
      /check/,
    );
    await rejeita(
      "update public.associacao set fim_mandato = date '2024-01-01' where id = $1",
      [ESTIMULO],
      /check/,
    );
  });
});
