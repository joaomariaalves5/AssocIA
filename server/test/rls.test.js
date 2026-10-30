import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { prepararBd } from './ajuda/bd.js';

const ESTIMULO = '22222222-2222-4222-8222-222222222201';
const INES = '11111111-1111-4111-8111-111111111101';
const MARTA = '11111111-1111-4111-8111-111111111105';

// Associação B fictícia, criada no teste.
const ASSOC_B = '33333333-3333-4333-8333-333333333301';
const USER_B = '44444444-4444-4444-8444-444444444401';
const MEMBRO_B = '55555555-5555-4555-8555-555555555501';

let bd;
let cliente;

/** Executa fn como o papel (e utilizador) indicado, numa transação que é sempre revertida. */
async function como(papel, uuid, fn) {
  await cliente.query('begin');
  try {
    await cliente.query(`set local role ${papel}`);
    if (uuid) await cliente.query("select set_config('request.jwt.claim.sub', $1, true)", [uuid]);
    return await fn((sql, params) => cliente.query(sql, params));
  } finally {
    await cliente.query('rollback');
  }
}
const comoUtilizador = (uuid, fn) => como('authenticated', uuid, fn);
const TIAGO = '11111111-1111-4111-8111-111111111102';
const NEGADO = /permission denied/;

beforeAll(async () => {
  bd = await prepararBd();
  cliente = new pg.Client({ connectionString: bd.url });
  await cliente.connect();

  // Preparação com papel privilegiado: associação B e o seu utilizador.
  await cliente.query(
    `insert into auth.users (id, aud, role, email, created_at, updated_at)
     values ($1, 'authenticated', 'authenticated', 'carla.b@exemplo.pt', now(), now())`,
    [USER_B],
  );
  await cliente.query(
    `insert into public.utilizador (id, nome, email) values ($1, 'Carla Ribeiro', 'carla.b@exemplo.pt')
     on conflict (id) do update set nome = excluded.nome`,
    [USER_B],
  );
  await cliente.query(
    `insert into public.associacao (id, nome, nif, concelho_id, plano_id)
     select $1, 'Associação Fictícia B', '509999990', c.id, p.id
     from public.concelho c, public.plano p where c.nome = 'Sardoal' and p.nome = 'Normal'`,
    [ASSOC_B],
  );
  await cliente.query(
    `insert into public.membro (id, utilizador_id, associacao_id, perfis, admin_conta)
     values ($1, $2, $3, '{direcao}', true)`,
    [MEMBRO_B, USER_B, ASSOC_B],
  );
}, 180_000);

afterAll(async () => {
  await cliente?.end().catch(() => {});
  await bd?.limpar();
}, 60_000);

describe('seed e dados de referência', () => {
  it('carrega a Estímulo (Premium, Sardoal, mandato)', async () => {
    const { rows } = await cliente.query(
      `select a.nome, p.nome as plano, c.nome as concelho,
              to_char(a.inicio_mandato, 'YYYY-MM-DD') as inicio, to_char(a.fim_mandato, 'YYYY-MM-DD') as fim
       from public.associacao a
       join public.plano p on p.id = a.plano_id
       join public.concelho c on c.id = a.concelho_id
       where a.id = $1`,
      [ESTIMULO],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      plano: 'Premium', concelho: 'Sardoal', inicio: '2025-03-15', fim: '2027-03-15',
    });
    expect(rows[0].nome).toMatch(/Est[ií]mulo/);
  });

  it('carrega os 5 utilizadores com os perfis certos', async () => {
    const { rows } = await cliente.query(
      `select u.nome, m.perfis::text as perfis, m.cargo, m.admin_conta, m.acesso_financas
       from public.membro m join public.utilizador u on u.id = m.utilizador_id
       where m.associacao_id = $1 order by u.email`,
      [ESTIMULO],
    );
    const por = Object.fromEntries(rows.map((r) => [r.nome, r]));
    expect(rows).toHaveLength(5);
    expect(por['Inês Martins']).toMatchObject({ perfis: '{direcao}', admin_conta: true, acesso_financas: true });
    expect(por['Tiago Lopes']).toMatchObject({ perfis: '{direcao}', admin_conta: false, acesso_financas: true });
    expect(por['Ana Costa']).toMatchObject({ perfis: '{direcao}', acesso_financas: true });
    expect(por['Rui Fernandes']).toMatchObject({ perfis: '{mesa_ag}', acesso_financas: false });
    expect(por['Marta Sousa']).toMatchObject({ perfis: '{colaborador}', acesso_financas: false });
  });

  it('planos Normal e Premium têm preços e limites certos', async () => {
    const { rows } = await cliente.query(
      `select nome, preco_anual::float8 as preco, perfis_permitidos::text as perfis, max_contas
       from public.plano order by nome`,
    );
    expect(rows).toEqual([
      { nome: 'Normal', preco: 200, perfis: '{direcao}', max_contas: 3 },
      { nome: 'Premium', preco: 300, perfis: '{direcao,mesa_ag,colaborador}', max_contas: null },
    ]);
  });
});

describe('isolamento entre associações (RLS)', () => {
  it('A não lê a associação B, os seus membros nem o seu utilizador', async () => {
    await comoUtilizador(INES, async (q) => {
      expect((await q('select id from public.associacao where id = $1', [ASSOC_B])).rows).toHaveLength(0);
      expect((await q('select id from public.membro where associacao_id = $1', [ASSOC_B])).rows).toHaveLength(0);
      expect((await q('select id from public.utilizador where id = $1', [USER_B])).rows).toHaveLength(0);
      const todas = await q('select id from public.associacao');
      expect(todas.rows.map((r) => r.id)).toEqual([ESTIMULO]);
    });
  });

  it('A não altera dados de B (0 linhas) nem escreve em membro (permission denied)', async () => {
    await comoUtilizador(INES, async (q) => {
      expect((await q('update public.utilizador set nome = $2 where id = $1', [USER_B, 'x'])).rowCount).toBe(0);
    });
    // Só o servidor escreve em associacao: nem na própria nem na alheia.
    await expect(
      comoUtilizador(INES, (q) => q("update public.associacao set nome = 'Invadida' where id = $1", [ASSOC_B])),
    ).rejects.toThrow(/permission denied for table associacao/);
    await expect(comoUtilizador(INES, (q) => q('update public.membro set cargo = $2 where id = $1', [MEMBRO_B, 'x']))).rejects.toThrow(NEGADO);
    await expect(comoUtilizador(INES, (q) => q('delete from public.membro where id = $1', [MEMBRO_B]))).rejects.toThrow(NEGADO);
    const { rows } = await cliente.query('select nome from public.associacao where id = $1', [ASSOC_B]);
    expect(rows[0].nome).toBe('Associação Fictícia B');
    expect((await cliente.query('select 1 from public.membro where id = $1', [MEMBRO_B])).rowCount).toBe(1);
  });

  it('A não insere membros em B (permission denied)', async () => {
    await expect(
      comoUtilizador(INES, (q) =>
        q(`insert into public.membro (utilizador_id, associacao_id, perfis) values ($1, $2, '{direcao}')`, [
          MARTA,
          ASSOC_B,
        ]),
      ),
    ).rejects.toThrow(NEGADO);
  });

  it('B não vê nada de A', async () => {
    await comoUtilizador(USER_B, async (q) => {
      expect((await q('select id from public.associacao where id = $1', [ESTIMULO])).rows).toHaveLength(0);
      expect((await q('select id from public.membro where associacao_id = $1', [ESTIMULO])).rows).toHaveLength(0);
      expect((await q('select id from public.utilizador where id = $1', [INES])).rows).toHaveLength(0);
      const todas = await q('select id from public.associacao');
      expect(todas.rows.map((r) => r.id)).toEqual([ASSOC_B]);
    });
    await expect(
      comoUtilizador(USER_B, (q) => q('delete from public.membro where associacao_id = $1', [ESTIMULO])),
    ).rejects.toThrow(NEGADO);
    await expect(
      comoUtilizador(USER_B, (q) =>
        q(`insert into public.membro (utilizador_id, associacao_id, perfis) values ($1, $2, '{direcao}')`, [
          USER_B,
          ESTIMULO,
        ]),
      ),
    ).rejects.toThrow(NEGADO);
  });
});

describe('acesso dentro da própria associação', () => {
  it('a Inês (administradora, Direção) lê a Estímulo mas já não a altera diretamente', async () => {
    await comoUtilizador(INES, async (q) => {
      const lida = await q('select nome from public.associacao where id = $1', [ESTIMULO]);
      expect(lida.rows).toHaveLength(1);
      expect((await q('select id from public.membro where associacao_id = $1', [ESTIMULO])).rows).toHaveLength(5);
    });
    const SEM_PERMISSAO = /permission denied for table associacao/;
    await expect(
      comoUtilizador(INES, (q) => q("update public.associacao set nome = 'Estímulo (novo nome)' where id = $1", [ESTIMULO])),
    ).rejects.toThrow(SEM_PERMISSAO);
    await expect(
      comoUtilizador(INES, (q) => q("update public.associacao set nif = '509999991' where id = $1", [ESTIMULO])),
    ).rejects.toThrow(SEM_PERMISSAO);
    const { rows } = await cliente.query('select nome from public.associacao where id = $1', [ESTIMULO]);
    expect(rows[0].nome).toMatch(/Est[ií]mulo(?! \(novo)/);
  });

  it('a Marta (colaboradora) lê, mas não altera a associação nem apaga membros', async () => {
    await comoUtilizador(MARTA, async (q) => {
      expect((await q('select id from public.associacao where id = $1', [ESTIMULO])).rows).toHaveLength(1);
      expect((await q('select id from public.membro where associacao_id = $1', [ESTIMULO])).rows).toHaveLength(5);
    });
    await expect(
      comoUtilizador(MARTA, (q) => q("update public.associacao set nome = 'x' where id = $1", [ESTIMULO])),
    ).rejects.toThrow(/permission denied for table associacao/);
    await expect(
      comoUtilizador(MARTA, (q) => q('delete from public.membro where associacao_id = $1', [ESTIMULO])),
    ).rejects.toThrow(NEGADO);
    const { rows } = await cliente.query('select nome from public.associacao where id = $1', [ESTIMULO]);
    expect(rows[0].nome).toMatch(/Est[ií]mulo/);
  });

  it('o anon não tem privilégios', async () => {
    for (const t of ['associacao', 'membro', 'utilizador']) {
      await expect(como('anon', null, (q) => q(`select * from public.${t}`))).rejects.toThrow(/permission denied/);
    }
  });
});

describe('escrita em membro, colunas protegidas e referência', () => {
  it('Marta e Tiago não alteram os próprios perfis/admin_conta', async () => {
    for (const u of [MARTA, TIAGO]) {
      await expect(
        comoUtilizador(u, (q) => q("update public.membro set perfis = '{direcao}' where utilizador_id = $1", [u])),
      ).rejects.toThrow(NEGADO);
      await expect(
        comoUtilizador(u, (q) => q('update public.membro set admin_conta = true where utilizador_id = $1', [u])),
      ).rejects.toThrow(NEGADO);
    }
  });

  it('um membro não altera plano_id/estado da associação nem insere em utilizador', async () => {
    await expect(
      comoUtilizador(INES, (q) =>
        q("update public.associacao set plano_id = (select id from public.plano where nome = 'Normal') where id = $1", [ESTIMULO]),
      ),
    ).rejects.toThrow(NEGADO);
    await expect(
      comoUtilizador(INES, (q) => q("update public.associacao set estado = 'suspensa' where id = $1", [ESTIMULO])),
    ).rejects.toThrow(NEGADO);
    await expect(
      comoUtilizador(INES, (q) =>
        q("insert into public.utilizador (id, nome, email) values (gen_random_uuid(), 'Falso', 'falso@exemplo.pt')"),
      ),
    ).rejects.toThrow(NEGADO);
  });

  it('plano e concelho são só de leitura para authenticated', async () => {
    expect((await comoUtilizador(INES, (q) => q('select 1 from public.plano'))).rowCount).toBe(2);
    await expect(comoUtilizador(INES, (q) => q("update public.plano set max_contas = 99"))).rejects.toThrow(NEGADO);
    await expect(
      comoUtilizador(INES, (q) => q("insert into public.concelho (nome) values ('Falso')")),
    ).rejects.toThrow(NEGADO);
    await expect(comoUtilizador(INES, (q) => q('delete from public.concelho'))).rejects.toThrow(NEGADO);
  });

  it('o service_role edita o nome da associação; a Inês continua sem permissão', async () => {
    const r = await como('service_role', null, (q) =>
      q("update public.associacao set nome = 'Nome editado pelo servidor' where id = $1", [ESTIMULO]),
    );
    expect(r.rowCount).toBe(1);
    await expect(
      comoUtilizador(INES, (q) => q("update public.associacao set nome = 'x' where id = $1", [ESTIMULO])),
    ).rejects.toThrow(/permission denied for table associacao/);
  });

  it('o service_role consegue inserir em membro', async () => {
    const r = await como('service_role', null, (q) =>
      q(`insert into public.membro (utilizador_id, associacao_id, perfis) values ($1, $2, '{colaborador}')`, [MARTA, ASSOC_B]),
    );
    expect(r.rowCount).toBe(1);
  });
});
