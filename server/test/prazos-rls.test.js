import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { prepararBd } from './ajuda/bd.js';

const INES = '11111111-1111-4111-8111-111111111101'; // Direção
const MESA = '11111111-1111-4111-8111-111111111104'; // Mesa da AG
const MARTA = '11111111-1111-4111-8111-111111111105'; // Colaborador
const ESTIMULO = '22222222-2222-4222-8222-222222222201';
const OUTRA = '22222222-2222-4222-8222-222222222202';
const OUTRO_UTIL = '11111111-1111-4111-8111-111111111199';
const DOC_ESTIMULO = '88888888-8888-4888-8888-888888888801';
const DOC_OUTRA = '88888888-8888-4888-8888-888888888802';
const ZERO = '00000000-0000-0000-0000-000000000000';

const PROPOSTA = (desc) => ({ descricao: desc, data: '2027-03-31', trecho_origem: 'Trecho fictício.', inferida: false });

let bd;
let cliente;
let propEstimulo;
let propOutra;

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

async function confirmar(id, utilizador, perfil = 'direcao', desc = 'Prazo final', data = '2027-04-15') {
  return cliente.query('select public.confirmar_proposta($1, $2, $3, $4, $5) as id', [id, utilizador, perfil, desc, data]);
}

async function pendente(desc) {
  await cliente.query('select public.substituir_propostas_documento($1, $2::jsonb)', [DOC_ESTIMULO, JSON.stringify([PROPOSTA(desc)])]);
  const r = await cliente.query("select id from public.proposta_prazo where documento_id = $1 and estado = 'pendente'", [DOC_ESTIMULO]);
  return r.rows[0].id;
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
    `insert into public.associacao (id, nome, nif, concelho_id, plano_id)
     select $1, 'Outra Associação', '500000000', (select id from public.concelho limit 1), (select id from public.plano limit 1)`,
    [OUTRA],
  );
  await cliente.query(`insert into public.membro (utilizador_id, associacao_id, perfis) values ($1, $2, '{direcao}')`, [OUTRO_UTIL, OUTRA]);
  await cliente.query(
    `insert into public.documento (id, associacao_id, tipo, titulo, caminho, formato, tamanho_bytes, carregado_por, carregado_perfil)
     values ($1, $2, 'ata_ag', 'Ata outra', $3, 'pdf', 1000, $4, 'direcao')`,
    [DOC_OUTRA, OUTRA, `${OUTRA}/x.pdf`, OUTRO_UTIL],
  );
  await cliente.query('select public.substituir_propostas_documento($1, $2::jsonb)', [DOC_ESTIMULO, JSON.stringify([PROPOSTA('Prazo Estímulo')])]);
  await cliente.query('select public.substituir_propostas_documento($1, $2::jsonb)', [DOC_OUTRA, JSON.stringify([PROPOSTA('Prazo Outra')])]);
  propEstimulo = (await cliente.query('select id from public.proposta_prazo where associacao_id = $1', [ESTIMULO])).rows[0].id;
  propOutra = (await cliente.query('select id from public.proposta_prazo where associacao_id = $1', [OUTRA])).rows[0].id;
  // Como superutilizador (equivale ao service_role): um prazo confirmado em cada associação.
  await confirmar(propEstimulo, INES, 'direcao', 'Prazo Estímulo confirmado');
  await confirmar(propOutra, OUTRO_UTIL, 'direcao', 'Prazo Outra confirmado');
}, 180_000);

afterAll(async () => {
  await cliente?.end().catch(() => {});
  await bd?.limpar();
}, 60_000);

describe('prazo_documento: leitura por perfil e associação', () => {
  it('Direção e Mesa da AG veem só os prazos da sua associação', async () => {
    for (const u of [INES, MESA]) {
      await comoUtilizador(u, async (q) => {
        expect((await q('select descricao from public.prazo_documento')).rows.map((r) => r.descricao)).toEqual(['Prazo Estímulo confirmado']);
      });
    }
  });

  it('o membro da outra associação não vê os prazos da Estímulo', async () => {
    await comoUtilizador(OUTRO_UTIL, async (q) => {
      expect((await q('select descricao from public.prazo_documento')).rows.map((r) => r.descricao)).toEqual(['Prazo Outra confirmado']);
    });
  });

  it('o Colaborador não vê prazos de documentos', async () => {
    await comoUtilizador(MARTA, async (q) => {
      expect((await q('select 1 from public.prazo_documento')).rows).toHaveLength(0);
    });
  });

  it('o anónimo não lê', async () => {
    await cliente.query('begin');
    try {
      await cliente.query('set local role anon');
      await expect(cliente.query('select 1 from public.prazo_documento')).rejects.toThrow(/permission denied/);
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });
});

describe('prazo_documento: sem escrita pela API', () => {
  const casos = [
    [
      'insert',
      `insert into public.prazo_documento (associacao_id, documento_id, proposta_id, descricao, data, trecho_origem, confirmado_por, confirmado_perfil)
       values ('${ESTIMULO}', '${DOC_ESTIMULO}', '${ZERO}', 'X', '2027-01-01', 'Y', '${INES}', 'direcao')`,
    ],
    ['update', "update public.prazo_documento set descricao = 'X'"],
    ['delete', 'delete from public.prazo_documento'],
    ['update da proposta', "update public.proposta_prazo set estado = 'rejeitada'"],
    ['função', `select public.confirmar_proposta('${ZERO}', '${ZERO}', 'direcao', 'X', '2027-01-01')`],
  ];
  for (const [nome, sql] of casos) {
    it(`${nome} é recusado`, async () => {
      await cliente.query('begin');
      try {
        await cliente.query('set local role authenticated');
        await cliente.query("select set_config('request.jwt.claim.sub', $1, true)", [INES]);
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
});

describe('confirmar_proposta', () => {
  it('cria o prazo com os valores editados e marca a proposta como confirmada', async () => {
    await cliente.query('begin');
    try {
      const id = await pendente('Original');
      const r = await confirmar(id, MESA, 'mesa_ag', '  Editado ', '2027-05-01');
      const p = await cliente.query('select * from public.prazo_documento where id = $1', [r.rows[0].id]);
      expect(p.rows[0]).toMatchObject({
        proposta_id: id,
        associacao_id: ESTIMULO,
        documento_id: DOC_ESTIMULO,
        descricao: 'Editado',
        trecho_origem: 'Trecho fictício.',
        confirmado_por: MESA,
        confirmado_perfil: 'mesa_ag',
      });
      const pr = await cliente.query('select estado, decidido_por, decidido_perfil, decidido_em from public.proposta_prazo where id = $1', [id]);
      expect(pr.rows[0]).toMatchObject({ estado: 'confirmada', decidido_por: MESA, decidido_perfil: 'mesa_ag' });
      expect(pr.rows[0].decidido_em).not.toBeNull();
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });

  it('recusa uma proposta já decidida com o código AS015', async () => {
    await expect(confirmar(propEstimulo, INES)).rejects.toMatchObject({ code: 'AS015' });
  });

  it('recusa uma proposta inexistente (P0002)', async () => {
    await expect(confirmar('99999999-9999-4999-8999-999999999999', INES)).rejects.toMatchObject({ code: 'P0002' });
  });

  it('recusa utilizador de outra associação ou sem o perfil (42501)', async () => {
    await cliente.query('begin');
    try {
      const id = await pendente('Para recusar');
      await cliente.query('savepoint a');
      await expect(confirmar(id, OUTRO_UTIL)).rejects.toMatchObject({ code: '42501' });
      await cliente.query('rollback to savepoint a');
      await expect(confirmar(id, MARTA, 'direcao')).rejects.toMatchObject({ code: '42501' });
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });

  it('a restrição exige quem decidiu quando o estado não é pendente', async () => {
    await cliente.query('begin');
    try {
      const id = await pendente('Rejeitar');
      await cliente.query('savepoint a');
      await expect(
        cliente.query("update public.proposta_prazo set estado = 'rejeitada' where id = $1", [id]),
      ).rejects.toThrow(/proposta_prazo_decisao_completa/);
      await cliente.query('rollback to savepoint a');
      await cliente.query(
        "update public.proposta_prazo set estado = 'rejeitada', decidido_por = $2, decidido_perfil = 'direcao', decidido_em = now() where id = $1",
        [id, INES],
      );
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });
});

describe('eliminar um documento', () => {
  // Tem de ficar no fim do ficheiro: apaga os dados que os testes anteriores usam.
  it('o servidor apaga o documento e, em cascata, as propostas e os prazos confirmados', async () => {
    const total = async (tabela) =>
      Number((await cliente.query(`select count(*) from public.${tabela} where documento_id = $1`, [DOC_ESTIMULO])).rows[0].count);
    expect(await total('prazo_documento')).toBeGreaterThan(0);

    await cliente.query('begin');
    try {
      await cliente.query('set local role service_role');
      await cliente.query('delete from public.documento where id = $1', [DOC_ESTIMULO]);
      await cliente.query('commit');
    } catch (e) {
      await cliente.query('rollback');
      throw e;
    }

    expect(await total('prazo_documento')).toBe(0);
    expect(await total('proposta_prazo')).toBe(0);
    const outra = await cliente.query('select count(*) from public.prazo_documento where documento_id = $1', [DOC_OUTRA]);
    expect(Number(outra.rows[0].count)).toBe(1);
  });
});
