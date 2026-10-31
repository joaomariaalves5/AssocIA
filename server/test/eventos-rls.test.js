import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { prepararBd } from './ajuda/bd.js';

const INES = '11111111-1111-4111-8111-111111111101'; // Direção
const TIAGO = '11111111-1111-4111-8111-111111111102'; // Direção
const MESA = '11111111-1111-4111-8111-111111111104'; // Mesa da AG
const MARTA = '11111111-1111-4111-8111-111111111105'; // Colaborador
const ESTIMULO = '22222222-2222-4222-8222-222222222201';
const OUTRA = '22222222-2222-4222-8222-222222222202';
const OUTRO_UTIL = '11111111-1111-4111-8111-111111111199';
const SEM_PERTENCA = '11111111-1111-4111-8111-111111111198';
const EV_ESTIMULO = '77777777-7777-4777-8777-777777777701';
const EV_OUTRA = '77777777-7777-4777-8777-777777777702';

let bd;
let cliente;

async function comoUtilizador(uuid, fn) {
  await cliente.query('begin');
  try {
    await cliente.query('set local role authenticated');
    await cliente.query("select set_config('request.jwt.claim.sub', $1, true)", [uuid]);
    return await fn((sql, params) => cliente.query(sql, params));
  } finally {
    await cliente.query('rollback');
  }
}

/** Corre como superutilizador (equivalente ao servidor) e reverte. */
async function comoServidor(fn) {
  await cliente.query('begin');
  try {
    return await fn((sql, params) => cliente.query(sql, params));
  } finally {
    await cliente.query('rollback');
  }
}

const INSERIR = `insert into public.evento (associacao_id, tipo, nome, local, concelho_id, inicio, fim, lotacao)
  select $1, 'feira', 'X', 'Y', id, $2::date, $3::date, $4 from public.concelho limit 1`;

beforeAll(async () => {
  bd = await prepararBd();
  cliente = new pg.Client({ connectionString: bd.url });
  await cliente.connect();
  // Segunda associação com um evento e uma tarefa, e um utilizador que só pertence a ela.
  await cliente.query(
    `insert into auth.users (id, instance_id, aud, role, email) values
      ($1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'outro@exemplo.pt'),
      ($2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sem@exemplo.pt')
     on conflict do nothing`,
    [OUTRO_UTIL, SEM_PERTENCA],
  );
  await cliente.query(
    `insert into public.associacao (id, nome, nif, concelho_id, plano_id)
     select $1, 'Outra Associação', '500000000', (select id from public.concelho limit 1), (select id from public.plano limit 1)`,
    [OUTRA],
  );
  await cliente.query(
    `insert into public.membro (utilizador_id, associacao_id, perfis) values ($1, $2, '{direcao}')`,
    [OUTRO_UTIL, OUTRA],
  );
  await cliente.query(
    `insert into public.evento (id, associacao_id, tipo, nome, local, concelho_id, inicio, fim)
     select $1, $2, 'feira', 'Feira da outra', 'Largo', id, '2026-12-01', '2026-12-01' from public.concelho limit 1`,
    [EV_OUTRA, OUTRA],
  );
  await cliente.query(
    `insert into public.tarefa_checklist (evento_id, associacao_id, regra_id, tarefa)
     select $1, $2, id, 'T outra' from public.regra_licenciamento limit 1`,
    [EV_OUTRA, OUTRA],
  );
  await cliente.query(
    `insert into public.tarefa_checklist (evento_id, associacao_id, regra_id, tarefa)
     select $1, $2, id, 'T estímulo' from public.regra_licenciamento limit 1`,
    [EV_ESTIMULO, ESTIMULO],
  );
}, 180_000);

afterAll(async () => {
  await cliente?.end().catch(() => {});
  await bd?.limpar();
}, 60_000);

describe('eventos: seed', () => {
  it('o evento de exemplo tem os dados do caso de referência', async () => {
    const { rows } = await comoServidor((q) => q('select * from public.evento where id = $1', [EV_ESTIMULO]));
    expect(rows).toHaveLength(1);
    expect(rows[0].tipo).toBe('festa_baile_musica');
    expect(rows[0].lotacao).toBe(300);
    expect(rows[0].hora_inicio).toBe('22:00:00');
    expect(rows[0].hora_fim).toBe('04:00:00');
    expect(rows[0].inclui).toEqual({
      musica_gravada: true, musica_ao_vivo: false, venda_bebidas: true, espaco_municipal: true,
    });
  });
});

describe('eventos e tarefas: isolamento por associação', () => {
  it('Direção e Colaborador veem só os eventos e tarefas da sua associação', async () => {
    for (const u of [INES, TIAGO, MARTA]) {
      await comoUtilizador(u, async (q) => {
        expect((await q('select id from public.evento')).rows.map((r) => r.id)).toEqual([EV_ESTIMULO]);
        const t = (await q('select associacao_id from public.tarefa_checklist')).rows;
        expect(t).toHaveLength(1);
        expect(t[0].associacao_id).toBe(ESTIMULO);
      });
    }
  });

  it('o membro da outra associação não vê os eventos da Estímulo', async () => {
    await comoUtilizador(OUTRO_UTIL, async (q) => {
      expect((await q('select id from public.evento')).rows.map((r) => r.id)).toEqual([EV_OUTRA]);
      expect((await q('select id from public.evento where id = $1', [EV_ESTIMULO])).rows).toHaveLength(0);
      expect((await q('select id from public.tarefa_checklist where evento_id = $1', [EV_ESTIMULO])).rows).toHaveLength(0);
    });
  });

  it('a Mesa da AG não vê eventos nem tarefas', async () => {
    await comoUtilizador(MESA, async (q) => {
      expect((await q('select id from public.evento')).rows).toHaveLength(0);
      expect((await q('select id from public.tarefa_checklist')).rows).toHaveLength(0);
    });
  });

  it('um utilizador sem pertença não vê nada', async () => {
    await comoUtilizador(SEM_PERTENCA, async (q) => {
      expect((await q('select id from public.evento')).rows).toHaveLength(0);
      expect((await q('select id from public.tarefa_checklist')).rows).toHaveLength(0);
    });
  });

  it('o anónimo não lê', async () => {
    await cliente.query('begin');
    try {
      await cliente.query('set local role anon');
      await expect(cliente.query('select 1 from public.evento')).rejects.toThrow(/permission denied/);
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });
});

describe('eventos e tarefas: sem escrita pela API', () => {
  const casos = [
    ['insert em evento', INSERIR, [ESTIMULO, '2026-12-01', '2026-12-02', 10]],
    ['update em evento', "update public.evento set nome = 'X'"],
    ['delete em evento', 'delete from public.evento'],
    ['update em tarefa_checklist', 'update public.tarefa_checklist set tratada = true'],
    ['delete em tarefa_checklist', 'delete from public.tarefa_checklist'],
  ];
  for (const [nome, sql, params] of casos) {
    it(`${nome} é recusado`, async () => {
      await cliente.query('begin');
      try {
        await cliente.query('set local role authenticated');
        await cliente.query("select set_config('request.jwt.claim.sub', $1, true)", [INES]);
        let bloqueado;
        try {
          bloqueado = (await cliente.query(sql, params)).rowCount === 0;
        } catch (e) {
          bloqueado = /permission denied|row-level security/.test(e.message);
        }
        expect(bloqueado).toBe(true);
      } finally {
        await cliente.query('rollback').catch(() => {});
      }
    });
  }
});

describe('eventos: constraints', () => {
  async function rejeita(sql, params, padrao) {
    await cliente.query('begin');
    try {
      await expect(cliente.query(sql, params)).rejects.toThrow(padrao);
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  }

  it('fim antes do início é rejeitado', () =>
    rejeita(INSERIR, [ESTIMULO, '2026-11-02', '2026-11-01', 10], /check constraint/));
  it('lotação 0 é rejeitada', () =>
    rejeita(INSERIR, [ESTIMULO, '2026-11-01', '2026-11-01', 0], /check constraint/));
  it('lotação negativa é rejeitada', () =>
    rejeita(INSERIR, [ESTIMULO, '2026-11-01', '2026-11-01', -5], /check constraint/));
  it('tipo inválido é rejeitado', () =>
    rejeita(
      `insert into public.evento (associacao_id, tipo, nome, local, concelho_id, inicio, fim)
       select $1, 'bingo', 'X', 'Y', id, '2026-11-01', '2026-11-01' from public.concelho limit 1`,
      [ESTIMULO], /check constraint/));
  it('inclui que não é objeto é rejeitado', () =>
    rejeita(
      `insert into public.evento (associacao_id, tipo, nome, local, concelho_id, inicio, fim, inclui)
       select $1, 'feira', 'X', 'Y', id, '2026-11-01', '2026-11-01', '[]'::jsonb from public.concelho limit 1`,
      [ESTIMULO], /check constraint/));

  it('hora de fim anterior à de início (dia seguinte) é aceite', async () => {
    await comoServidor(async (q) => {
      const r = await q(
        `insert into public.evento (associacao_id, tipo, nome, local, concelho_id, inicio, fim, hora_inicio, hora_fim)
         select $1, 'feira', 'X', 'Y', id, '2026-11-01', '2026-11-02', '22:00', '04:00' from public.concelho limit 1`,
        [ESTIMULO],
      );
      expect(r.rowCount).toBe(1);
    });
  });

  it('uma tarefa não pode ter associação diferente da do evento', () =>
    rejeita(
      `insert into public.tarefa_checklist (evento_id, associacao_id, regra_id, tarefa)
       select $1, $2, id, 'X' from public.regra_licenciamento offset 1 limit 1`,
      [EV_ESTIMULO, OUTRA], /foreign key/));

  it('(evento, regra) é único', () =>
    rejeita(
      `insert into public.tarefa_checklist (evento_id, associacao_id, regra_id, tarefa)
       select $1, $2, id, 'dup' from public.regra_licenciamento limit 1`,
      [EV_ESTIMULO, ESTIMULO], /unique|duplicate/));
});
