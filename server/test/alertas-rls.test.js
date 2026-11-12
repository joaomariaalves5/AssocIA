import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { prepararBd } from './ajuda/bd.js';

const INES = '11111111-1111-4111-8111-111111111101'; // Direção
const MESA = '11111111-1111-4111-8111-111111111104'; // Mesa da AG
const COLAB = '11111111-1111-4111-8111-111111111105'; // Colaborador
const ESTIMULO = '22222222-2222-4222-8222-222222222201';
const OUTRA = '22222222-2222-4222-8222-222222222202';
const OUTRO_UTIL = '11111111-1111-4111-8111-111111111199';
const EV_ESTIMULO = '77777777-7777-4777-8777-777777777701';
const DOC_ESTIMULO = '88888888-8888-4888-8888-888888888801';
const DOC_OUTRA = '88888888-8888-4888-8888-888888888802';
const EV_OUTRA = '77777777-7777-4777-8777-777777777702';

let bd;
let cliente;
let tarefaEst;
let tarefaOutra;
let prazoEst;
let prazoOutra;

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

const INSERIR_PD = `insert into public.alerta_prazo_documento_enviado (associacao_id, prazo_documento_id, utilizador_id, antecedencia_dias)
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

  // Prazos confirmados de documentos (fictícios), um em cada associação.
  await cliente.query(
    `insert into public.documento (id, associacao_id, tipo, titulo, caminho, formato, tamanho_bytes, carregado_por, carregado_perfil)
     values ($1, $2, 'ata_ag', 'Ata outra', $3, 'pdf', 1000, $4, 'direcao')`,
    [DOC_OUTRA, OUTRA, `${OUTRA}/x.pdf`, OUTRO_UTIL],
  );
  const proposta = () => JSON.stringify([{ descricao: 'Prazo', data: '2027-03-31', trecho_origem: 'Trecho fictício.', inferida: false }]);
  await cliente.query('select public.substituir_propostas_documento($1, $2::jsonb)', [DOC_ESTIMULO, proposta()]);
  await cliente.query('select public.substituir_propostas_documento($1, $2::jsonb)', [DOC_OUTRA, proposta()]);
  const pEst = (await cliente.query('select id from public.proposta_prazo where associacao_id = $1', [ESTIMULO])).rows[0].id;
  const pOut = (await cliente.query('select id from public.proposta_prazo where associacao_id = $1', [OUTRA])).rows[0].id;
  prazoEst = (await cliente.query("select public.confirmar_proposta($1, $2, 'direcao', 'Prazo Estímulo', '2027-04-15') as id", [pEst, INES])).rows[0].id;
  prazoOutra = (await cliente.query("select public.confirmar_proposta($1, $2, 'direcao', 'Prazo Outra', '2027-04-15') as id", [pOut, OUTRO_UTIL])).rows[0].id;
  await cliente.query(INSERIR_PD, [ESTIMULO, prazoEst, INES, 30]);
  await cliente.query(INSERIR_PD, [OUTRA, prazoOutra, OUTRO_UTIL, 30]);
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

describe('alerta_prazo_documento_enviado: isolamento por associação', () => {
  it('a Direção vê só os alertas da sua associação', async () => {
    await comoUtilizador(INES, async (q) => {
      const r = (await q('select associacao_id from public.alerta_prazo_documento_enviado')).rows;
      expect(r).toHaveLength(1);
      expect(r[0].associacao_id).toBe(ESTIMULO);
    });
  });

  it('o membro da outra associação não vê os alertas da Estímulo', async () => {
    await comoUtilizador(OUTRO_UTIL, async (q) => {
      const r = (await q('select associacao_id from public.alerta_prazo_documento_enviado')).rows;
      expect(r).toHaveLength(1);
      expect(r[0].associacao_id).toBe(OUTRA);
      expect((await q('select 1 from public.alerta_prazo_documento_enviado where prazo_documento_id = $1', [prazoEst])).rows).toHaveLength(0);
    });
  });

  it('a Mesa da AG, que recebe estes alertas, vê os da sua associação', async () => {
    await comoUtilizador(MESA, async (q) => {
      const r = (await q('select associacao_id from public.alerta_prazo_documento_enviado')).rows;
      expect(r).toHaveLength(1);
      expect(r[0].associacao_id).toBe(ESTIMULO);
    });
  });

  it('o Colaborador não vê o registo de alertas dos documentos', async () => {
    await comoUtilizador(COLAB, async (q) => {
      expect((await q('select 1 from public.alerta_prazo_documento_enviado')).rows).toHaveLength(0);
    });
  });
});

describe('alerta_prazo_documento_enviado: sem escrita pela API', () => {
  const casos = [
    ['insert', INSERIR_PD, () => [ESTIMULO, prazoEst, INES, 15]],
    ['update', 'update public.alerta_prazo_documento_enviado set antecedencia_dias = 7'],
    ['delete', 'delete from public.alerta_prazo_documento_enviado'],
  ];
  for (const [perfil, uuid] of [['Direção', INES], ['Mesa da AG', MESA]]) {
    for (const [nome, sql, params] of casos) {
      it(`${nome} por ${perfil} é recusado`, async () => {
        await cliente.query('begin');
        try {
          await cliente.query('set local role authenticated');
          await cliente.query("select set_config('request.jwt.claim.sub', $1, true)", [uuid]);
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
  }
});

describe('alerta_prazo_documento_enviado: constraints', () => {
  async function rejeita(params, padrao) {
    await cliente.query('begin');
    try {
      await expect(cliente.query(INSERIR_PD, params)).rejects.toThrow(padrao);
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  }

  it('a chave única rejeita duplicados', () => rejeita([ESTIMULO, prazoEst, INES, 30], /unique|duplicate/));
  it('antecedência diferente para o mesmo prazo e utilizador é aceite', async () => {
    await cliente.query('begin');
    try {
      expect((await cliente.query(INSERIR_PD, [ESTIMULO, prazoEst, INES, 7])).rowCount).toBe(1);
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });
  it('antecedência fora de 30/15/7 é rejeitada', () => rejeita([ESTIMULO, prazoEst, INES, 10], /check constraint/));
  it('o alerta e o prazo têm de ser da mesma associação', () =>
    rejeita([OUTRA, prazoEst, OUTRO_UTIL, 15], /foreign key/));
});
