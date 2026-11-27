import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { prepararBd } from './ajuda/bd.js';

const INES = '11111111-1111-4111-8111-111111111101'; // Direção
const MESA = '11111111-1111-4111-8111-111111111104'; // Mesa da AG
const MARTA = '11111111-1111-4111-8111-111111111105'; // Colaborador
const ESTIMULO = '22222222-2222-4222-8222-222222222201';
const OUTRA = '22222222-2222-4222-8222-222222222202';
const OUTRO_UTIL = '11111111-1111-4111-8111-111111111199';
const P_AG = '99999999-9999-4999-8999-999999999901';
const P_LEGAL = '99999999-9999-4999-8999-999999999902';
const P_OUTRA_AG = '99999999-9999-4999-8999-999999999903';
const P_OUTRA_LEGAL = '99999999-9999-4999-8999-999999999904';

const INSERIR_PRAZO = `insert into public.prazo_manual (id, associacao_id, descricao, data, area, criado_por, criado_perfil)
  values (coalesce($1::uuid, gen_random_uuid()), $2, $3, $4, $5, $6, $7) returning id`;
const INSERIR_ALERTA = `insert into public.alerta_prazo_manual_enviado
  (associacao_id, prazo_manual_id, utilizador_id, antecedencia_dias, data_prazo) values ($1, $2, $3, $4, $5)`;

let bd;
let cliente;

async function comoPapel(papel, uuid, fn) {
  await cliente.query('begin');
  try {
    await cliente.query(`set local role ${papel}`);
    if (uuid) await cliente.query("select set_config('request.jwt.claim.sub', $1, true)", [uuid]);
    return await fn((sql, params) => cliente.query(sql, params));
  } finally {
    await cliente.query('rollback');
  }
}

const comoUtilizador = (uuid, fn) => comoPapel('authenticated', uuid, fn);

async function emTransacao(fn) {
  await cliente.query('begin');
  try {
    return await fn();
  } finally {
    await cliente.query('rollback');
  }
}

const prazosVisiveis = (uuid) =>
  comoUtilizador(uuid, async (q) => (await q('select id from public.prazo_manual order by id')).rows.map((r) => r.id));

const alertasVisiveis = (uuid) =>
  comoUtilizador(uuid, async (q) =>
    (await q('select prazo_manual_id from public.alerta_prazo_manual_enviado order by prazo_manual_id')).rows.map(
      (r) => r.prazo_manual_id,
    ),
  );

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
  await cliente.query(`insert into public.membro (utilizador_id, associacao_id, perfis) values ($1, $2, '{direcao}')`, [
    OUTRO_UTIL,
    OUTRA,
  ]);
  // Como superutilizador (equivale ao service_role): um prazo de cada área em cada associação, com um alerta.
  const prazos = [
    [P_AG, ESTIMULO, 'ag', MESA, 'mesa_ag'],
    [P_LEGAL, ESTIMULO, 'legal', INES, 'direcao'],
    [P_OUTRA_AG, OUTRA, 'ag', OUTRO_UTIL, 'direcao'],
    [P_OUTRA_LEGAL, OUTRA, 'legal', OUTRO_UTIL, 'direcao'],
  ];
  for (const [id, associacao, area, autor, perfil] of prazos) {
    await cliente.query(INSERIR_PRAZO, [id, associacao, `Prazo ${area}`, '2027-03-31', area, autor, perfil]);
    await cliente.query(INSERIR_ALERTA, [associacao, id, autor, 30, '2027-03-31']);
  }
}, 180_000);

afterAll(async () => {
  await cliente?.end().catch(() => {});
  await bd?.limpar();
}, 60_000);

describe('prazos manuais: leitura por perfil e associação', () => {
  for (const [tabela, visiveis] of [
    ['prazo_manual', prazosVisiveis],
    ['alerta_prazo_manual_enviado', alertasVisiveis],
  ]) {
    describe(tabela, () => {
      it('a Direção vê as duas áreas, só da sua associação', async () => {
        expect(await visiveis(INES)).toEqual([P_AG, P_LEGAL]);
      });

      it('a Mesa da AG vê só a área AG da sua associação', async () => {
        expect(await visiveis(MESA)).toEqual([P_AG]);
      });

      it('o Colaborador não vê nada', async () => {
        expect(await visiveis(MARTA)).toEqual([]);
      });

      it('o membro da outra associação não vê os da Estímulo', async () => {
        expect(await visiveis(OUTRO_UTIL)).toEqual([P_OUTRA_AG, P_OUTRA_LEGAL]);
      });

      it('o anónimo não lê', async () => {
        await comoPapel('anon', null, async (q) => {
          await expect(q(`select 1 from public.${tabela}`)).rejects.toThrow(/permission denied/);
        });
      });
    });
  }

  it('quem acumula Mesa da AG e Colaborador vê só a área AG', async () => {
    await emTransacao(async () => {
      await cliente.query("update public.membro set perfis = '{mesa_ag,colaborador}' where utilizador_id = $1", [MARTA]);
      await cliente.query('set local role authenticated');
      await cliente.query("select set_config('request.jwt.claim.sub', $1, true)", [MARTA]);
      expect((await cliente.query('select id from public.prazo_manual')).rows.map((r) => r.id)).toEqual([P_AG]);
    });
  });
});

describe('prazos manuais: sem escrita pela API', () => {
  const casos = [
    [
      'insert de prazo',
      `insert into public.prazo_manual (associacao_id, descricao, data, area, criado_por, criado_perfil)
       values ('${ESTIMULO}', 'X', '2027-01-01', 'ag', '${INES}', 'direcao')`,
    ],
    ['update de prazo', "update public.prazo_manual set descricao = 'X'"],
    ['delete de prazo', 'delete from public.prazo_manual'],
    [
      'insert de alerta',
      `insert into public.alerta_prazo_manual_enviado (associacao_id, prazo_manual_id, utilizador_id, antecedencia_dias, data_prazo)
       values ('${ESTIMULO}', '${P_AG}', '${INES}', 7, '2027-03-31')`,
    ],
    ['update de alerta', 'update public.alerta_prazo_manual_enviado set antecedencia_dias = 7'],
    ['delete de alerta', 'delete from public.alerta_prazo_manual_enviado'],
  ];
  for (const [nome, sql] of casos) {
    it(`${nome} é recusado`, async () => {
      for (const u of [INES, MESA, MARTA]) {
        await comoUtilizador(u, async (q) => {
          await expect(q(sql)).rejects.toThrow(/permission denied/);
        });
      }
    });
  }

  it('o service_role cria, edita e apaga', async () => {
    await comoPapel('service_role', null, async (q) => {
      const { rows } = await q(INSERIR_PRAZO, [null, ESTIMULO, 'Novo', '2027-05-01', 'ag', MESA, 'mesa_ag']);
      await q(INSERIR_ALERTA, [ESTIMULO, rows[0].id, MESA, 15, '2027-05-01']);
      expect((await q("update public.prazo_manual set area = 'legal' where id = $1", [rows[0].id])).rowCount).toBe(1);
      expect((await q('delete from public.prazo_manual where id = $1', [rows[0].id])).rowCount).toBe(1);
    });
  });
});

describe('prazo_manual: restrições', () => {
  const base = { descricao: 'Prazo', area: 'ag', perfil: 'direcao' };
  const inserir = (alteracao) => {
    const v = { ...base, ...alteracao };
    return cliente.query(INSERIR_PRAZO, [null, ESTIMULO, v.descricao, '2027-01-01', v.area, INES, v.perfil]);
  };

  for (const [nome, alteracao, restricao] of [
    ['descrição vazia', { descricao: '   ' }, 'prazo_manual_descricao_valida'],
    ['descrição com 201 caracteres', { descricao: 'a'.repeat(201) }, 'prazo_manual_descricao_valida'],
    ['área desconhecida', { area: 'outra' }, 'prazo_manual_area_valida'],
    ['criado pelo Colaborador', { perfil: 'colaborador' }, 'prazo_manual_criado_perfil_valido'],
  ]) {
    it(`recusa ${nome}`, async () => {
      await emTransacao(async () => {
        await expect(inserir(alteracao)).rejects.toMatchObject({ code: '23514', constraint: restricao });
      });
    });
  }

  it('aceita uma descrição com 200 caracteres', async () => {
    await emTransacao(async () => {
      expect((await inserir({ descricao: 'a'.repeat(200) })).rowCount).toBe(1);
    });
  });

  it('a área de um prazo criado pela Mesa da AG pode mudar para legal, sem mudar quem criou', async () => {
    await emTransacao(async () => {
      const r = await cliente.query(
        `update public.prazo_manual set area = 'legal', atualizado_em = '2000-01-01' where id = $1
         returning criado_por, criado_perfil, atualizado_em = now() as atualizado`,
        [P_AG],
      );
      expect(r.rows[0]).toEqual({ criado_por: MESA, criado_perfil: 'mesa_ag', atualizado: true });
    });
  });
});

describe('alerta_prazo_manual_enviado: registo', () => {
  it('bloqueia o mesmo alerta para a mesma data', async () => {
    await emTransacao(async () => {
      await expect(cliente.query(INSERIR_ALERTA, [ESTIMULO, P_AG, MESA, 30, '2027-03-31'])).rejects.toMatchObject({
        code: '23505',
        constraint: 'alerta_prazo_manual_enviado_uniq',
      });
    });
  });

  it('permite o mesmo alerta quando a data do prazo é outra', async () => {
    await emTransacao(async () => {
      expect((await cliente.query(INSERIR_ALERTA, [ESTIMULO, P_AG, MESA, 30, '2027-04-30'])).rowCount).toBe(1);
    });
  });

  it('recusa um alerta cuja associação não é a do prazo', async () => {
    await emTransacao(async () => {
      await expect(cliente.query(INSERIR_ALERTA, [OUTRA, P_AG, OUTRO_UTIL, 7, '2027-03-31'])).rejects.toMatchObject({
        code: '23503',
        constraint: 'alerta_prazo_manual_enviado_prazo_associacao_fk',
      });
    });
  });

  it('apagar o prazo apaga os seus alertas e mantém os restantes', async () => {
    await comoPapel('service_role', null, async (q) => {
      await q('delete from public.prazo_manual where id = $1', [P_AG]);
      const r = await q('select prazo_manual_id from public.alerta_prazo_manual_enviado order by prazo_manual_id');
      expect(r.rows.map((x) => x.prazo_manual_id)).toEqual([P_LEGAL, P_OUTRA_AG, P_OUTRA_LEGAL]);
    });
  });
});
