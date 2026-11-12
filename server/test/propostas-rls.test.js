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

const PROPOSTA = (desc) => ({ descricao: desc, data: '2027-03-31', trecho_origem: 'Trecho fictício.', inferida: false });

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
    `insert into public.documento (id, associacao_id, tipo, titulo, caminho, formato, tamanho_bytes, carregado_por, carregado_perfil)
     values ($1, $2, 'ata_ag', 'Ata outra', $3, 'pdf', 1000, $4, 'direcao')`,
    [DOC_OUTRA, OUTRA, `${OUTRA}/x.pdf`, OUTRO_UTIL],
  );
  // Como superutilizador (equivale ao service_role): grava as propostas pela função.
  await cliente.query('select public.substituir_propostas_documento($1, $2::jsonb)', [
    DOC_ESTIMULO,
    JSON.stringify([PROPOSTA('Prazo Estímulo')]),
  ]);
  await cliente.query('select public.substituir_propostas_documento($1, $2::jsonb)', [
    DOC_OUTRA,
    JSON.stringify([PROPOSTA('Prazo Outra')]),
  ]);
}, 180_000);

afterAll(async () => {
  await cliente?.end().catch(() => {});
  await bd?.limpar();
}, 60_000);

describe('propostas: leitura por perfil e associação', () => {
  it('Direção e Mesa da AG veem só as propostas da sua associação', async () => {
    for (const u of [INES, MESA]) {
      await comoUtilizador(u, async (q) => {
        expect((await q('select descricao from public.proposta_prazo')).rows.map((r) => r.descricao)).toEqual(['Prazo Estímulo']);
      });
    }
  });

  it('o membro da outra associação não vê as propostas da Estímulo', async () => {
    await comoUtilizador(OUTRO_UTIL, async (q) => {
      expect((await q('select descricao from public.proposta_prazo')).rows.map((r) => r.descricao)).toEqual(['Prazo Outra']);
    });
  });

  it('o Colaborador não vê propostas', async () => {
    await comoUtilizador(MARTA, async (q) => {
      expect((await q('select 1 from public.proposta_prazo')).rows).toHaveLength(0);
    });
  });

  it('o anónimo não lê', async () => {
    await cliente.query('begin');
    try {
      await cliente.query('set local role anon');
      await expect(cliente.query('select 1 from public.proposta_prazo')).rejects.toThrow(/permission denied/);
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });
});

describe('propostas: sem escrita pela API', () => {
  const casos = [
    [
      'insert',
      `insert into public.proposta_prazo (associacao_id, documento_id, descricao, data, trecho_origem)
       values ('${ESTIMULO}', '${DOC_ESTIMULO}', 'X', '2027-01-01', 'Y')`,
    ],
    ['update', "update public.proposta_prazo set descricao = 'X'"],
    ['delete', 'delete from public.proposta_prazo'],
    ['função', `select public.substituir_propostas_documento('${DOC_ESTIMULO}', '[]'::jsonb)`],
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

describe('propostas: integridade e função de substituição', () => {
  it('a associação da proposta tem de coincidir com a do documento', async () => {
    await cliente.query('begin');
    try {
      await expect(
        cliente.query(
          `insert into public.proposta_prazo (associacao_id, documento_id, descricao, data, trecho_origem)
           values ($1, $2, 'X', '2027-01-01', 'Y')`,
          [ESTIMULO, DOC_OUTRA],
        ),
      ).rejects.toThrow(/foreign key/);
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });

  it('a função marca o documento como lido e substitui as pendentes', async () => {
    await cliente.query('begin');
    try {
      const { rows } = await cliente.query('select public.substituir_propostas_documento($1, $2::jsonb) as n', [
        DOC_ESTIMULO,
        JSON.stringify([PROPOSTA('A'), { ...PROPOSTA('B'), inferida: true }]),
      ]);
      expect(rows[0].n).toBe(2);
      const p = await cliente.query('select descricao, inferida, estado from public.proposta_prazo where documento_id = $1 order by descricao', [DOC_ESTIMULO]);
      expect(p.rows).toEqual([
        { descricao: 'A', inferida: false, estado: 'pendente' },
        { descricao: 'B', inferida: true, estado: 'pendente' },
      ]);
      const d = await cliente.query('select estado_leitura, leitura_em from public.documento where id = $1', [DOC_ESTIMULO]);
      expect(d.rows[0].estado_leitura).toBe('lido');
      expect(d.rows[0].leitura_em).not.toBeNull();
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });

  it('se uma proposta é inválida, nada fica gravado (nem o estado do documento)', async () => {
    await cliente.query('begin');
    try {
      await cliente.query('savepoint antes');
      await expect(
        cliente.query('select public.substituir_propostas_documento($1, $2::jsonb)', [
          DOC_ESTIMULO,
          JSON.stringify([PROPOSTA('Boa'), { descricao: 'Sem data', trecho_origem: 'T' }]),
        ]),
      ).rejects.toThrow(/null value|not-null/);
      await cliente.query('rollback to savepoint antes');
      const p = await cliente.query('select descricao from public.proposta_prazo where documento_id = $1', [DOC_ESTIMULO]);
      expect(p.rows.map((r) => r.descricao)).toEqual(['Prazo Estímulo']);
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });

  it('um documento inexistente é recusado', async () => {
    await expect(
      cliente.query("select public.substituir_propostas_documento('99999999-9999-4999-8999-999999999999', '[]'::jsonb)"),
    ).rejects.toThrow(/Documento não encontrado/);
  });
});
