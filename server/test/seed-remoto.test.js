// Carga dos dados de exemplo num Supabase remoto: password própria, tudo ou nada.
import { readFileSync } from 'node:fs';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PASSWORD_LOCAL, carregarSeed, opcoesLigacao, prepararSeed, validarPassword } from '../scripts/seed-remoto.js';
import { prepararBd } from './ajuda/bd.js';

const seed = readFileSync(new URL('../../supabase/seed.sql', import.meta.url), 'utf8');
const NOVA = "Ficticia-'remota'-123";

describe('preparação', () => {
  it('recusa passwords curtas, longas ou a do desenvolvimento local', () => {
    expect(validarPassword('curta')).toMatch(/12 caracteres/);
    expect(validarPassword('a'.repeat(73))).toMatch(/demasiado longa/);
    expect(validarPassword(PASSWORD_LOCAL)).toMatch(/diferente/);
    expect(validarPassword(NOVA)).toBeNull();
  });

  it('troca a password na seed, com as plicas escapadas', () => {
    const sql = prepararSeed(seed, NOVA);
    expect(sql).not.toContain(`'${PASSWORD_LOCAL}'`);
    expect(sql).toContain("'Ficticia-''remota''-123'");
  });

  it('falha se a seed deixar de ter a password de exemplo', () => {
    expect(() => prepararSeed('select 1;', NOVA)).toThrow(/seed.sql mudou/);
  });

  it('cifra a ligação fora do próprio computador', () => {
    expect(opcoesLigacao('postgresql://u:p@x.pooler.supabase.com:5432/postgres?sslmode=require')).toEqual({
      connectionString: 'postgresql://u:p@x.pooler.supabase.com:5432/postgres',
      ssl: { rejectUnauthorized: false },
    });
    expect(opcoesLigacao('postgresql://u:p@127.0.0.1:5432/postgres').ssl).toBe(false);
  });
});

describe('na base de dados', () => {
  let bd;
  let cliente;
  const contar = async (sql, valores) => (await cliente.query(sql, valores)).rows[0].n;
  const contasCom = (password) =>
    contar('select count(*)::int as n from auth.users where encrypted_password = extensions.crypt($1, encrypted_password)', [password]);

  beforeAll(async () => {
    bd = await prepararBd();
    cliente = new pg.Client({ connectionString: bd.url });
    await cliente.connect();
    // Como um projeto remoto acabado de criar: migrations aplicadas, sem dados de exemplo.
    await cliente.query('truncate public.associacao, public.utilizador, auth.users cascade');
  }, 180000);

  afterAll(async () => {
    await cliente?.end();
    await bd?.limpar();
  });

  it('carrega as contas com a password escolhida e pode repetir-se', async () => {
    await carregarSeed(cliente, seed, NOVA);
    await carregarSeed(cliente, seed, NOVA);
    expect(await contasCom(NOVA)).toBe(5);
    expect(await contasCom(PASSWORD_LOCAL)).toBe(0);
    expect(await contar('select count(*)::int as n from public.socio')).toBe(84);
  });

  it('com outra password não altera nada', async () => {
    await cliente.query('delete from public.pagamento_quota');
    await expect(carregarSeed(cliente, seed, 'Outra-ficticia-456')).rejects.toThrow(/Nada foi alterado/);
    expect(await contar('select count(*)::int as n from public.pagamento_quota')).toBe(0);
    expect(await contasCom(NOVA)).toBe(5);
  });
});
