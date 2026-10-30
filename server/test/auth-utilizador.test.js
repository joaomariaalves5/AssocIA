import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { prepararBd } from './ajuda/bd.js';

const ID1 = '66666666-6666-4666-8666-666666666601';
const ID2 = '66666666-6666-4666-8666-666666666602';
const ID3 = '66666666-6666-4666-8666-666666666603';
const ID4 = '66666666-6666-4666-8666-666666666604';

let bd;
let cliente;

const inserir = (id, email, meta) =>
  cliente.query(
    `insert into auth.users (id, aud, role, email, raw_user_meta_data, created_at, updated_at)
     values ($1, 'authenticated', 'authenticated', $2, $3::jsonb, now(), now())`,
    [id, email, meta],
  );
const utilizador = async (id) =>
  (await cliente.query('select nome, email from public.utilizador where id = $1', [id])).rows[0];

beforeAll(async () => {
  bd = await prepararBd();
  cliente = new pg.Client({ connectionString: bd.url });
  await cliente.connect();
}, 180_000);

afterAll(async () => {
  await cliente?.end().catch(() => {});
  await bd?.limpar();
}, 60_000);

describe('utilizador criado ao registar', () => {
  it('usa o nome dos metadados e o email', async () => {
    await inserir(ID1, 'teste.ficticio@exemplo.pt', JSON.stringify({ nome: 'Teste Fictício' }));
    expect(await utilizador(ID1)).toEqual({ nome: 'Teste Fictício', email: 'teste.ficticio@exemplo.pt' });
  });

  it('sem metadados usa a parte do email antes do @', async () => {
    await inserir(ID2, 'sem.nome@exemplo.pt', null);
    expect(await utilizador(ID2)).toEqual({ nome: 'sem.nome', email: 'sem.nome@exemplo.pt' });
  });

  it('limita o nome a 120 caracteres', async () => {
    await inserir(ID4, 'nome.longo@exemplo.pt', JSON.stringify({ nome: 'a'.repeat(300) }));
    const u = await utilizador(ID4);
    expect(u.nome).toHaveLength(120);
  });

  it('um segundo registo com o mesmo email e outro id falha e não deixa rasto', async () => {
    await expect(
      inserir(ID3, 'teste.ficticio@exemplo.pt', JSON.stringify({ nome: 'Outro' })),
    ).rejects.toMatchObject({ code: '23505' });
    expect(await utilizador(ID3)).toBeUndefined();
    const { rows } = await cliente.query('select 1 from auth.users where id = $1', [ID3]);
    expect(rows).toHaveLength(0);
    expect((await utilizador(ID1)).nome).toBe('Teste Fictício');
  });

  it('mudar o email em auth.users sincroniza public.utilizador', async () => {
    await cliente.query('update auth.users set email = $2 where id = $1', [ID2, 'novo.email@exemplo.pt']);
    expect((await utilizador(ID2)).email).toBe('novo.email@exemplo.pt');
  });

  it.each(['public.criar_utilizador_ao_registar()', 'public.sincronizar_email_utilizador()'])(
    'o papel authenticated não pode executar %s diretamente',
    async (funcao) => {
      await cliente.query('begin');
      try {
        await cliente.query('set local role authenticated');
        await expect(cliente.query(`select ${funcao}`)).rejects.toThrow(/permission denied/);
      } finally {
        await cliente.query('rollback');
      }
    },
  );
});
