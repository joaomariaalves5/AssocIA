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
  await cliente.query(
    `insert into storage.objects (bucket_id, name) values ('documentos', $1), ('documentos', $2)`,
    [`${ESTIMULO}/ata-ag-ficticia.pdf`, `${OUTRA}/x.pdf`],
  );
}, 180_000);

afterAll(async () => {
  await cliente?.end().catch(() => {});
  await bd?.limpar();
}, 60_000);

describe('documentos: leitura por perfil e associação', () => {
  it('a seed tem a ata fictícia da AG carregada pela Mesa da AG', async () => {
    const { rows } = await cliente.query('select * from public.documento where id = $1', [DOC_ESTIMULO]);
    expect(rows).toHaveLength(1);
    expect(rows[0].tipo).toBe('ata_ag');
    expect(rows[0].carregado_perfil).toBe('mesa_ag');
  });

  it('Direção e Mesa da AG veem os documentos da sua associação', async () => {
    for (const u of [INES, MESA]) {
      await comoUtilizador(u, async (q) => {
        expect((await q('select id from public.documento')).rows.map((r) => r.id)).toEqual([DOC_ESTIMULO]);
      });
    }
  });

  it('o Colaborador não vê documentos', async () => {
    await comoUtilizador(MARTA, async (q) => {
      expect((await q('select id from public.documento')).rows).toHaveLength(0);
    });
  });

  it('o membro da outra associação não vê os documentos da Estímulo', async () => {
    await comoUtilizador(OUTRO_UTIL, async (q) => {
      expect((await q('select id from public.documento')).rows.map((r) => r.id)).toEqual([DOC_OUTRA]);
    });
  });

  it('o anónimo não lê', async () => {
    await cliente.query('begin');
    try {
      await cliente.query('set local role anon');
      await expect(cliente.query('select 1 from public.documento')).rejects.toThrow(/permission denied/);
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });
});

describe('documentos: sem escrita pela API', () => {
  const casos = [
    [
      'insert',
      `insert into public.documento (associacao_id, tipo, titulo, caminho, formato, tamanho_bytes)
       values ('${ESTIMULO}', 'ata_ag', 'X', 'a/b.pdf', 'pdf', 10)`,
    ],
    ['update', "update public.documento set titulo = 'X'"],
    ['delete', 'delete from public.documento'],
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

describe('documentos: constraints e bucket', () => {
  async function rejeita(tamanho, formato) {
    await cliente.query('begin');
    try {
      await expect(
        cliente.query(
          `insert into public.documento (associacao_id, tipo, titulo, caminho, formato, tamanho_bytes)
           values ($1, 'ata_ag', 'X', 'c/d', $2, $3)`,
          [ESTIMULO, formato, tamanho],
        ),
      ).rejects.toThrow(/check constraint/);
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  }
  it('mais de 10 MB é rejeitado', () => rejeita(10485761, 'pdf'));
  it('tamanho 0 é rejeitado', () => rejeita(0, 'pdf'));
  it('formato inválido é rejeitado', () => rejeita(100, 'exe'));

  it('o bucket documentos é privado, com limite de 10 MB', async () => {
    const { rows } = await cliente.query("select public, file_size_limit from storage.buckets where id = 'documentos'");
    expect(rows[0]).toEqual({ public: false, file_size_limit: '10485760' });
  });

  it('os objetos seguem a mesma regra: Direção e Mesa veem os seus, o Colaborador e a outra associação não', async () => {
    for (const u of [INES, MESA]) {
      await comoUtilizador(u, async (q) => {
        expect((await q('select name from storage.objects')).rows.map((r) => r.name)).toEqual([`${ESTIMULO}/ata-ag-ficticia.pdf`]);
      });
    }
    await comoUtilizador(MARTA, async (q) => {
      expect((await q('select name from storage.objects')).rows).toHaveLength(0);
    });
    await comoUtilizador(OUTRO_UTIL, async (q) => {
      expect((await q('select name from storage.objects')).rows.map((r) => r.name)).toEqual([`${OUTRA}/x.pdf`]);
    });
  });
});
