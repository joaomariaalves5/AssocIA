import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { prepararBd } from './ajuda/bd.js';

const ESTIMULO = '22222222-2222-4222-8222-222222222201';
const INES = '11111111-1111-4111-8111-111111111101';
const TIAGO = '11111111-1111-4111-8111-111111111102';
const MARTA = '11111111-1111-4111-8111-111111111105';
const CONVITE_SEED = '66666666-6666-4666-8666-666666666601';

// Associação B fictícia e o seu administrador.
const ASSOC_B = '33333333-3333-4333-8333-333333333302';
const USER_B = '44444444-4444-4444-8444-444444444402';
const CONVITE_B = '66666666-6666-4666-8666-666666666602';
// Utilizadores que aceitam convites.
const PEDRO = '44444444-4444-4444-8444-444444444403';
const OUTRA = '44444444-4444-4444-8444-444444444404';

let bd;
let cliente;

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
const comoServidor = (fn) => como('service_role', null, fn);
const NEGADO = /permission denied/;

const aceitar = (q, hash, uid) => q('select public.aceitar_convite($1, $2) as id', [hash, uid]);

async function criarUtilizador(id, nome, email) {
  await cliente.query(
    `insert into auth.users (id, aud, role, email, created_at, updated_at)
     values ($1, 'authenticated', 'authenticated', $2, now(), now())`,
    [id, email],
  );
  await cliente.query(
    `insert into public.utilizador (id, nome, email) values ($1, $2, $3)
     on conflict (id) do update set nome = excluded.nome, email = excluded.email`,
    [id, nome, email],
  );
}

beforeAll(async () => {
  bd = await prepararBd();
  cliente = new pg.Client({ connectionString: bd.url });
  await cliente.connect();

  await criarUtilizador(USER_B, 'Carla Ribeiro', 'carla.b@exemplo.pt');
  await criarUtilizador(PEDRO, 'Pedro Nunes', 'Pedro.Nunes@exemplo.pt'); // maiúsculas de propósito
  await criarUtilizador(OUTRA, 'Outra Pessoa', 'outra@exemplo.pt');
  await cliente.query(
    `insert into public.associacao (id, nome, nif, concelho_id, plano_id)
     select $1, 'Associação Fictícia B', '509999990', c.id, p.id
     from public.concelho c, public.plano p where c.nome = 'Sardoal' and p.nome = 'Normal'`,
    [ASSOC_B],
  );
  await cliente.query(
    `insert into public.membro (utilizador_id, associacao_id, perfis, admin_conta) values ($1, $2, '{direcao}', true)`,
    [USER_B, ASSOC_B],
  );
  await cliente.query(
    `insert into public.convite (id, associacao_id, email, perfis, token_hash, expira_em, convidado_por)
     values ($1, $2, 'novo.b@exemplo.pt', '{direcao}', 'hash-b', now() + interval '7 days', $3)`,
    [CONVITE_B, ASSOC_B, USER_B],
  );
}, 180_000);

afterAll(async () => {
  await cliente?.end().catch(() => {});
  await bd?.limpar();
}, 60_000);

describe('convite: leitura e isolamento (RLS)', () => {
  it('o seed tem o convite pendente do Pedro Nunes', async () => {
    const { rows } = await cliente.query('select email, estado, perfis::text as perfis from public.convite where id = $1', [CONVITE_SEED]);
    expect(rows[0]).toMatchObject({ email: 'pedro.nunes@exemplo.pt', estado: 'pendente', perfis: '{colaborador}' });
  });

  it('a administradora da A vê só os convites da A', async () => {
    await comoUtilizador(INES, async (q) => {
      const { rows } = await q('select id from public.convite');
      expect(rows.map((r) => r.id)).toEqual([CONVITE_SEED]);
    });
  });

  it('o administrador da B não vê convites da A', async () => {
    await comoUtilizador(USER_B, async (q) => {
      const { rows } = await q('select id from public.convite');
      expect(rows.map((r) => r.id)).toEqual([CONVITE_B]);
    });
  });

  it('quem não é administrador da conta não lê convites (Tiago, Marta)', async () => {
    for (const u of [TIAGO, MARTA]) {
      await comoUtilizador(u, async (q) => {
        expect((await q('select id from public.convite')).rows).toHaveLength(0);
      });
    }
  });

  it('authenticated não escreve (nem o administrador) e anon não lê', async () => {
    await expect(
      comoUtilizador(INES, (q) =>
        q(
          `insert into public.convite (associacao_id, email, perfis, token_hash, expira_em, convidado_por)
           values ($1, 'x@exemplo.pt', '{colaborador}', 'h-x', now() + interval '1 day', $2)`,
          [ESTIMULO, INES],
        ),
      ),
    ).rejects.toThrow(NEGADO);
    await expect(
      comoUtilizador(INES, (q) => q("update public.convite set estado = 'cancelado' where id = $1", [CONVITE_SEED])),
    ).rejects.toThrow(NEGADO);
    await expect(comoUtilizador(INES, (q) => q('delete from public.convite'))).rejects.toThrow(NEGADO);
    await expect(como('anon', null, (q) => q('select * from public.convite'))).rejects.toThrow(NEGADO);
  });

  it('authenticated e anon não executam aceitar_convite', async () => {
    await expect(comoUtilizador(INES, (q) => aceitar(q, 'x', INES))).rejects.toThrow(NEGADO);
    await expect(como('anon', null, (q) => aceitar(q, 'x', INES))).rejects.toThrow(NEGADO);
  });
});

describe('convite: restrições', () => {
  const inserir = (q, over = {}) => {
    const v = { email: 'novo@exemplo.pt', perfis: '{colaborador}', hash: 'h-novo', ...over };
    return q(
      `insert into public.convite (associacao_id, email, perfis, token_hash, expira_em, convidado_por)
       values ($1, $2, $3, $4, now() + interval '1 day', $5)`,
      [ESTIMULO, v.email, v.perfis, v.hash, INES],
    );
  };

  it('só um convite pendente por associação e email; depois de cancelado já pode haver outro', async () => {
    await comoServidor(async (q) => {
      await expect(inserir(q, { email: 'pedro.nunes@exemplo.pt', hash: 'h-dup' })).rejects.toThrow(/convite_pendente_unico/);
    });
    await comoServidor(async (q) => {
      await q("update public.convite set estado = 'cancelado' where id = $1", [CONVITE_SEED]);
      expect((await inserir(q, { email: 'pedro.nunes@exemplo.pt', hash: 'h-novo2' })).rowCount).toBe(1);
    });
  });

  it('rejeita email em maiúsculas ou inválido, e perfis vazios', async () => {
    for (const over of [{ email: 'Maiusculas@exemplo.pt' }, { email: 'sem-arroba' }, { perfis: '{}' }]) {
      await comoServidor(async (q) => {
        await expect(inserir(q, over)).rejects.toThrow(/violates check constraint/);
      });
    }
  });
});

describe('aceitar_convite', () => {
  it('feliz: cria o membro com os perfis do convite e marca como aceite', async () => {
    await comoServidor(async (q) => {
      const { rows } = await aceitar(q, 'seed0000000000000000000000000000000000000000000000000000000001', PEDRO);
      const m = await q(
        'select perfis::text as perfis, admin_conta, acesso_financas, associacao_id from public.membro where id = $1',
        [rows[0].id],
      );
      expect(m.rows[0]).toEqual({ perfis: '{colaborador}', admin_conta: false, acesso_financas: false, associacao_id: ESTIMULO });
      const c = await q('select estado, aceite_por, aceite_em is not null as tem_data from public.convite where id = $1', [CONVITE_SEED]);
      expect(c.rows[0]).toEqual({ estado: 'aceite', aceite_por: PEDRO, tem_data: true });
    });
  });

  it('reutilizado: segunda aceitação falha', async () => {
    await comoServidor(async (q) => {
      await aceitar(q, 'seed0000000000000000000000000000000000000000000000000000000001', PEDRO);
      await expect(aceitar(q, 'seed0000000000000000000000000000000000000000000000000000000001', PEDRO)).rejects.toThrow(/convite_nao_pendente/);
    });
  });

  it('cancelado falha', async () => {
    await comoServidor(async (q) => {
      await q("update public.convite set estado = 'cancelado' where id = $1", [CONVITE_SEED]);
      await expect(aceitar(q, 'seed0000000000000000000000000000000000000000000000000000000001', PEDRO)).rejects.toThrow(/convite_nao_pendente/);
    });
  });

  it('expirado falha e não cria membro', async () => {
    await comoServidor(async (q) => {
      await q("update public.convite set expira_em = now() - interval '1 minute' where id = $1", [CONVITE_SEED]);
      await expect(aceitar(q, 'seed0000000000000000000000000000000000000000000000000000000001', PEDRO)).rejects.toThrow(/convite_expirado/);
    });
    expect((await cliente.query('select 1 from public.membro where utilizador_id = $1', [PEDRO])).rowCount).toBe(0);
  });

  it('email diferente falha', async () => {
    await comoServidor(async (q) => {
      await expect(aceitar(q, 'seed0000000000000000000000000000000000000000000000000000000001', OUTRA)).rejects.toThrow(/email_diferente/);
    });
  });

  it('token inexistente falha', async () => {
    await comoServidor(async (q) => {
      await expect(aceitar(q, 'nao-existe', PEDRO)).rejects.toThrow(/convite_inexistente/);
    });
  });

  it('quem já é membro falha', async () => {
    await comoServidor(async (q) => {
      await q(
        `insert into public.convite (associacao_id, email, perfis, token_hash, expira_em, convidado_por)
         values ($1, 'marta.sousa@exemplo.pt', '{direcao}', 'h-marta', now() + interval '1 day', $2)`,
        [ESTIMULO, INES],
      );
      await expect(aceitar(q, 'h-marta', MARTA)).rejects.toThrow(/ja_e_membro/);
    });
  });
});
