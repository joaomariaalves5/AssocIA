import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { prepararBd } from './ajuda/bd.js';

const INES = '11111111-1111-4111-8111-111111111101';
const NEGADO = /permission denied/;

let bd;
let cliente;

/** Executa fn como utilizador autenticado, numa transação que é sempre revertida. */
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

/** Tenta escrever: ou falha com permission denied ou não afeta nenhuma linha. */
async function escritaBloqueada(sql, params) {
  await cliente.query('begin');
  try {
    await cliente.query('set local role authenticated');
    await cliente.query("select set_config('request.jwt.claim.sub', $1, true)", [INES]);
    try {
      const r = await cliente.query(sql, params);
      return r.rowCount === 0;
    } catch (e) {
      return NEGADO.test(e.message) || /row-level security/.test(e.message);
    }
  } finally {
    await cliente.query('rollback').catch(() => {});
  }
}

beforeAll(async () => {
  bd = await prepararBd();
  cliente = new pg.Client({ connectionString: bd.url });
  await cliente.connect();
}, 180_000);

afterAll(async () => {
  await cliente?.end().catch(() => {});
  await bd?.limpar();
}, 60_000);

describe('regras de licenciamento: leitura', () => {
  it('um utilizador autenticado lê categorias, regras e feriados', async () => {
    await comoUtilizador(INES, async (q) => {
      expect((await q('select id from public.categoria_regra')).rows).toHaveLength(5);
      expect((await q('select id from public.regra_licenciamento')).rows).toHaveLength(16);
      expect((await q('select id from public.feriado')).rows).toHaveLength(26);
    });
  });

  it('as regras do Sardoal seguem os modelos da câmara (26 nov 2026)', async () => {
    await comoUtilizador(INES, async (q) => {
      const cats = (await q('select nome from public.categoria_regra')).rows.map((r) => r.nome);
      expect(cats).toContain('Audiogest');
      expect(cats).not.toContain('PassMúsica');
      const ruido = (await q("select antecedencia_valor, antecedencia_tipo, a_verificar, data_verificacao::text d from public.regra_licenciamento where tarefa = 'Licença especial de ruído'")).rows;
      expect(ruido).toEqual([{ antecedencia_valor: 15, antecedencia_tipo: 'corridos', a_verificar: false, d: '2026-11-26' }]);
      const subs = (await q('select count(*)::int n from public.regra_licenciamento where substitui_regra_id is not null')).rows[0].n;
      expect(subs).toBe(4);
    });
  });

  it('as regras do Sardoal e as nacionais têm a fonte e a data preenchidas conforme o desenhado', async () => {
    await comoUtilizador(INES, async (q) => {
      const { rows } = await q(
        `select tarefa, concelho_id is null as nacional, a_verificar, data_verificacao, fonte
         from public.regra_licenciamento order by ordem, tarefa`,
      );
      expect(rows.filter((r) => r.nacional)).toHaveLength(6);
      // Verificadas: as que vêm dos requerimentos da câmara do Sardoal (26 nov 2026). As outras continuam por verificar.
      const verificadas = rows.filter((r) => r.data_verificacao !== null);
      expect(verificadas).toHaveLength(7);
      expect(verificadas.every((r) => !r.nacional && r.a_verificar === false && /Câmara Municipal de Sardoal/.test(r.fonte))).toBe(true);
      expect(rows.filter((r) => r.data_verificacao === null).every((r) => r.a_verificar === true)).toBe(true);
      const ruido = rows.find((r) => r.tarefa === 'Licença especial de ruído');
      expect(ruido.fonte).toMatch(/Requerimentos da Câmara Municipal de Sardoal/);
      expect(rows.filter((r) => r.fonte === null).map((r) => r.tarefa).sort()).toEqual([
        'Confirmar que licenças e comunicações se aplicam a este tipo de evento',
        'Registo de promotor ocasional',
      ]);
    });
  });

  it('os feriados móveis de 2026 e 2027 estão certos', async () => {
    await comoUtilizador(INES, async (q) => {
      const { rows } = await q(
        `select nome, to_char(data, 'YYYY-MM-DD') as d from public.feriado
         where nome in ('Páscoa', 'Sexta-feira Santa', 'Corpo de Deus') order by data`,
      );
      expect(rows.map((r) => `${r.nome} ${r.d}`)).toEqual([
        'Sexta-feira Santa 2026-04-03', 'Páscoa 2026-04-05', 'Corpo de Deus 2026-06-04',
        'Sexta-feira Santa 2027-03-26', 'Páscoa 2027-03-28', 'Corpo de Deus 2027-05-27',
      ]);
    });
  });
});

describe('regras de licenciamento: sem escrita pela API', () => {
  const casos = [
    ['categoria_regra', "insert into public.categoria_regra (nome) values ('X')"],
    ['categoria_regra', "update public.categoria_regra set nome = 'X'"],
    ['categoria_regra', 'delete from public.categoria_regra'],
    ['regra_licenciamento', "insert into public.regra_licenciamento (categoria_regra_id, tarefa) select id, 'X' from public.categoria_regra limit 1"],
    ['regra_licenciamento', "update public.regra_licenciamento set tarefa = 'X'"],
    ['regra_licenciamento', 'delete from public.regra_licenciamento'],
    ['feriado', "insert into public.feriado (data, nome) values ('2030-01-01', 'X')"],
    ['feriado', "update public.feriado set nome = 'X'"],
    ['feriado', 'delete from public.feriado'],
  ];
  for (const [tabela, sql] of casos) {
    it(`${sql.split(' ')[0]} em ${tabela} é recusado`, async () => {
      expect(await escritaBloqueada(sql)).toBe(true);
    });
  }

  it('o anónimo não lê as regras', async () => {
    await cliente.query('begin');
    try {
      await cliente.query('set local role anon');
      await expect(cliente.query('select 1 from public.regra_licenciamento')).rejects.toThrow(NEGADO);
    } finally {
      await cliente.query('rollback').catch(() => {});
    }
  });
});
