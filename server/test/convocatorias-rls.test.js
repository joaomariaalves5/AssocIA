import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { prepararBd } from './ajuda/bd.js';

const INES = '11111111-1111-4111-8111-111111111101'; // Direção
const MESA = '11111111-1111-4111-8111-111111111104'; // Mesa da AG
const MARTA = '11111111-1111-4111-8111-111111111105'; // Colaborador
const ESTIMULO = '22222222-2222-4222-8222-222222222201';
const OUTRA = '22222222-2222-4222-8222-222222222202';
const OUTRO_UTIL = '11111111-1111-4111-8111-111111111199';
const C_ESTIMULO = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01';
const C_OUTRA = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb02';

const INSERIR = `insert into public.convocatoria
  (id, associacao_id, data, hora, local, ordem_trabalhos, criado_por, criado_perfil)
  values (coalesce($1::uuid, gen_random_uuid()), $2, '2027-03-31', '21:00', $3, $4::text[], $5, $6) returning id`;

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

const visiveis = (uuid) =>
  comoUtilizador(uuid, async (q) => (await q('select id from public.convocatoria order by id')).rows.map((r) => r.id));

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
  // Sem indicar a antecedência: fica o valor por omissão.
  await cliente.query(
    `insert into public.associacao (id, nome, nif, concelho_id, plano_id)
     select $1, 'Outra Associação', '500000000', (select id from public.concelho limit 1), (select id from public.plano limit 1)`,
    [OUTRA],
  );
  await cliente.query(`insert into public.membro (utilizador_id, associacao_id, perfis) values ($1, $2, '{direcao}')`, [
    OUTRO_UTIL,
    OUTRA,
  ]);
  // Como superutilizador (equivale ao service_role): uma convocatória em cada associação.
  await cliente.query(INSERIR, [C_ESTIMULO, ESTIMULO, 'Sede', ['Aprovação de contas'], MESA, 'mesa_ag']);
  await cliente.query(INSERIR, [C_OUTRA, OUTRA, 'Sede', ['Eleições'], OUTRO_UTIL, 'direcao']);
}, 180_000);

afterAll(async () => {
  await cliente?.end().catch(() => {});
  await bd?.limpar();
}, 60_000);

describe('convocatória: leitura por perfil e associação', () => {
  it('a Direção vê só as da sua associação', async () => {
    expect(await visiveis(INES)).toEqual([C_ESTIMULO]);
  });

  it('a Mesa da AG vê só as da sua associação', async () => {
    expect(await visiveis(MESA)).toEqual([C_ESTIMULO]);
  });

  it('o Colaborador não vê nada', async () => {
    expect(await visiveis(MARTA)).toEqual([]);
  });

  it('o membro da outra associação não vê as da Estímulo', async () => {
    expect(await visiveis(OUTRO_UTIL)).toEqual([C_OUTRA]);
  });

  it('quem acumula Mesa da AG e Colaborador vê', async () => {
    await emTransacao(async () => {
      await cliente.query("update public.membro set perfis = '{mesa_ag,colaborador}' where utilizador_id = $1", [MARTA]);
      await cliente.query('set local role authenticated');
      await cliente.query("select set_config('request.jwt.claim.sub', $1, true)", [MARTA]);
      expect((await cliente.query('select id from public.convocatoria')).rows.map((r) => r.id)).toEqual([C_ESTIMULO]);
    });
  });

  it('o anónimo não lê', async () => {
    await comoPapel('anon', null, async (q) => {
      await expect(q('select 1 from public.convocatoria')).rejects.toThrow(/permission denied/);
    });
  });
});

describe('convocatória: sem escrita pela API', () => {
  const casos = [
    [
      'insert',
      `insert into public.convocatoria (associacao_id, data, hora, local, ordem_trabalhos, criado_por, criado_perfil)
       values ('${ESTIMULO}', '2027-01-01', '21:00', 'Sede', '{Ponto}', '${INES}', 'direcao')`,
    ],
    ['update', "update public.convocatoria set local = 'X'"],
    ['delete', 'delete from public.convocatoria'],
    ['update da antecedência', 'update public.associacao set antecedencia_convocatoria_dias = 15'],
  ];
  for (const [nome, sql] of casos) {
    it(`${nome} é recusado`, async () => {
      // Um erro aborta a transação: uma por utilizador.
      for (const u of [INES, MESA, MARTA]) {
        await comoUtilizador(u, async (q) => {
          await expect(q(sql)).rejects.toThrow(/permission denied/);
        });
      }
    });
  }

  it('o service_role cria, edita e apaga', async () => {
    await comoPapel('service_role', null, async (q) => {
      const { rows } = await q(INSERIR, [null, ESTIMULO, 'Salão', ['Um', 'Dois'], INES, 'direcao']);
      const r = await q(
        `update public.convocatoria set ordem_trabalhos = '{Três}', atualizado_em = '2000-01-01' where id = $1
         returning orgao, estado, hora::text, ordem_trabalhos, criado_por, atualizado_em = now() as atualizado`,
        [rows[0].id],
      );
      expect(r.rows[0]).toEqual({
        orgao: 'assembleia_geral',
        estado: 'rascunho',
        hora: '21:00:00',
        ordem_trabalhos: ['Três'],
        criado_por: INES,
        atualizado: true,
      });
      expect((await q('delete from public.convocatoria where id = $1', [rows[0].id])).rowCount).toBe(1);
    });
  });
});

describe('convocatória: restrições', () => {
  const base = { local: 'Sede', pontos: ['Ponto'], perfil: 'direcao' };
  const inserir = (alteracao) => {
    const v = { ...base, ...alteracao };
    return cliente.query(INSERIR, [null, ESTIMULO, v.local, v.pontos, INES, v.perfil]);
  };

  for (const [nome, alteracao, restricao] of [
    ['local vazio', { local: '   ' }, 'convocatoria_local_valido'],
    ['local com 201 caracteres', { local: 'a'.repeat(201) }, 'convocatoria_local_valido'],
    ['ordem de trabalhos vazia', { pontos: [] }, 'convocatoria_ordem_trabalhos_valida'],
    ['31 pontos', { pontos: Array(31).fill('Ponto') }, 'convocatoria_ordem_trabalhos_valida'],
    ['um ponto vazio', { pontos: ['Ponto', ''] }, 'convocatoria_ordem_trabalhos_valida'],
    ['um ponto só com espaços', { pontos: [' \n\t '] }, 'convocatoria_ordem_trabalhos_valida'],
    ['um ponto nulo', { pontos: ['Ponto', null] }, 'convocatoria_ordem_trabalhos_valida'],
    ['um ponto com 301 caracteres', { pontos: ['a'.repeat(301)] }, 'convocatoria_ordem_trabalhos_valida'],
    ['uma lista com duas dimensões', { pontos: [['Um'], ['Dois']] }, 'convocatoria_ordem_trabalhos_valida'],
    ['criada pelo Colaborador', { perfil: 'colaborador' }, 'convocatoria_criado_perfil_valido'],
  ]) {
    it(`recusa ${nome}`, async () => {
      await emTransacao(async () => {
        await expect(inserir(alteracao)).rejects.toMatchObject({ code: '23514', constraint: restricao });
      });
    });
  }

  it('aceita os limites: 30 pontos de 300 caracteres e um local com 200', async () => {
    await comoPapel('service_role', null, async (q) => {
      const pontos = Array(30).fill('a'.repeat(300));
      const r = await q(INSERIR, [null, ESTIMULO, 'a'.repeat(200), pontos, INES, 'direcao']);
      expect(r.rowCount).toBe(1);
    });
  });

  for (const [nome, sql, restricao] of [
    ['outro órgão', "update public.convocatoria set orgao = 'direcao'", 'convocatoria_orgao_valido'],
    ['outro estado', "update public.convocatoria set estado = 'enviada'", 'convocatoria_estado_valido'],
  ]) {
    it(`recusa ${nome}`, async () => {
      await emTransacao(async () => {
        await expect(cliente.query(sql)).rejects.toMatchObject({ code: '23514', constraint: restricao });
      });
    });
  }
});

describe('associacao: antecedência da convocatória', () => {
  const definir = (dias) =>
    cliente.query('update public.associacao set antecedencia_convocatoria_dias = $1 where id = $2', [dias, ESTIMULO]);

  it('a associação da seed tem 8 dias e uma nova fica com 8 por omissão', async () => {
    const { rows } = await cliente.query(
      'select id, antecedencia_convocatoria_dias as dias from public.associacao where id = any($1::uuid[]) order by id',
      [[ESTIMULO, OUTRA]],
    );
    expect(rows).toEqual([
      { id: ESTIMULO, dias: 8 },
      { id: OUTRA, dias: 8 },
    ]);
  });

  it('cada membro lê só a da sua associação', async () => {
    for (const u of [INES, MESA, MARTA]) {
      await comoUtilizador(u, async (q) => {
        const { rows } = await q('select id, antecedencia_convocatoria_dias as dias from public.associacao');
        expect(rows).toEqual([{ id: ESTIMULO, dias: 8 }]);
      });
    }
  });

  for (const dias of [0, 61]) {
    it(`recusa ${dias} dias`, async () => {
      await emTransacao(async () => {
        await expect(definir(dias)).rejects.toMatchObject({
          code: '23514',
          constraint: 'associacao_antecedencia_convocatoria_valida',
        });
      });
    });
  }

  it('o service_role altera para 1 e para 60 dias', async () => {
    await comoPapel('service_role', null, async () => {
      expect((await definir(1)).rowCount).toBe(1);
      expect((await definir(60)).rowCount).toBe(1);
    });
  });
});
