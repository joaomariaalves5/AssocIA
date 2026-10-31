import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { prepararBd } from './ajuda/bd.js';

const INES = '11111111-1111-4111-8111-111111111101'; // Direção
const MESA = '11111111-1111-4111-8111-111111111104'; // Mesa da AG
const ESTIMULO = '22222222-2222-4222-8222-222222222201';
const OUTRA = '22222222-2222-4222-8222-222222222202';
const OUTRO_UTIL = '11111111-1111-4111-8111-111111111199';
const EV_ESTIMULO = '77777777-7777-4777-8777-777777777701';
const EV_OUTRA = '77777777-7777-4777-8777-777777777702';

let bd;
let cliente;
let tarefaEst;
let tarefaOutra;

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

const INSERIR = `insert into public.alerta_enviado (associacao_id, tarefa_id, utilizador_id, antecedencia_dias)
  values ($1, $2, $3, $4)`;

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
  tarefaOutra = (await cliente.query(
    `insert into public.tarefa_checklist (evento_id, associacao_id, regra_id, tarefa)
     select $1, $2, id, 'T outra' from public.regra_licenciamento limit 1 returning id`,
    [EV_OUTRA, OUTRA],
  )).rows[0].id;
  tarefaEst = (await cliente.query(
    `insert into public.tarefa_checklist (evento_id, associacao_id, regra_id, tarefa)
     select $1, $2, id, 'T estímulo' from public.regra_licenciamento limit 1 returning id`,
    [EV_ESTIMULO, ESTIMULO],
  )).rows[0].id;
  await cliente.query(INSERIR, [ESTIMULO, tarefaEst, INES, 30]);
  await cliente.query(INSERIR, [OUTRA, tarefaOutra, OUTRO_UTIL, 30]);
}, 180_000);

afterAll(async () => {
  await cliente?.end().catch(() => {});
  await bd?.limpar();
}, 60_000);

describe('alerta_enviado: isolamento por associação', () => {
  it('a Direção vê só os alertas da sua associação', async () => {
    await comoUtilizador(INES, async (q) => {
      const r = (await q('select associacao_id from public.alerta_enviado')).rows;
      expect(r).toHaveLength(1);
      expect(r[0].associacao_id).toBe(ESTIMULO);
    });
  });

  it('o membro da outra associação não vê os alertas da Estímulo', async () => {
    await comoUtilizador(OUTRO_UTIL, async (q) => {
      const r = (await q('select associacao_id from public.alerta_enviado')).rows;
      expect(r).toHaveLength(1);
      expect(r[0].associacao_id).toBe(OUTRA);
      expect((await q('select 1 from public.alerta_enviado where tarefa_id = $1', [tarefaEst])).rows).toHaveLength(0);
    });
  });

  it('a Mesa da AG não vê alertas', async () => {
    await comoUtilizador(MESA, async (q) => {
      expect((await q('select 1 from public.alerta_enviado')).rows).toHaveLength(0);
    });
  });
});

describe('alerta_enviado: sem escrita pela API', () => {
  const casos = [
    ['insert', INSERIR, () => [ESTIMULO, tarefaEst, INES, 15]],
    ['update', 'update public.alerta_enviado set antecedencia_dias = 7'],
    ['delete', 'delete from public.alerta_enviado'],
  ];
  for (const [nome, sql, params] of casos) {
    it(`${nome} por utilizador autenticado é recusado`, async () => {
      await cliente.query('begin');
      try {
        await cliente.query('set local role authenticated');
        await cliente.query("select set_config('request.jwt.claim.sub', $1, true)", [INES]);
        let bloqueado;
        try {
          bloqueado = (await cliente.query(sql, params?.())).rowCount === 0;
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

describe('alerta_enviado: constraints', () => {
  async function rejeita(params, padrao) {
    await cliente.query('begin');
    try {
      await expect(cliente.query(INSERIR, params)).rejects.toThrow(padrao);
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  }

  it('a chave única rejeita duplicados', () =>
    rejeita([ESTIMULO, tarefaEst, INES, 30], /unique|duplicate/));
  it('antecedência diferente para a mesma tarefa e utilizador é aceite', async () => {
    await cliente.query('begin');
    try {
      expect((await cliente.query(INSERIR, [ESTIMULO, tarefaEst, INES, 7])).rowCount).toBe(1);
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });
  it('antecedência fora de 30/15/7 é rejeitada', () =>
    rejeita([ESTIMULO, tarefaEst, INES, 10], /check constraint/));
});
