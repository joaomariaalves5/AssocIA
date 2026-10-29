import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'supabase');
const IMAGEM_PADRAO = 'public.ecr.aws/supabase/postgres:17.11.0.006';

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

function docker(...args) {
  return execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function ficheirosSql() {
  const migrations = readdirSync(join(raiz, 'migrations'))
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((f) => join(raiz, 'migrations', f));
  return [join(raiz, 'tests', 'bootstrap_auth.sql'), ...migrations, join(raiz, 'seed.sql')];
}

async function esperar(url, tentativas = 60) {
  for (let i = 0; i < tentativas; i++) {
    const c = new pg.Client({ connectionString: url });
    try {
      await c.connect();
      await c.query('select 1');
      await c.end();
      return;
    } catch {
      await c.end().catch(() => {});
      await dormir(1000);
    }
  }
  throw new Error('O Postgres de teste não ficou disponível a tempo.');
}

/**
 * Prepara uma base de dados limpa com bootstrap, migrations e seed.
 * - Com TEST_DATABASE_URL: cria uma base temporária nesse servidor (e apaga-a no fim).
 * - Sem TEST_DATABASE_URL: arranca um contentor Postgres descartável (imagem em TEST_PG_IMAGE).
 * Devolve { url, limpar }.
 */
export async function prepararBd() {
  let urlAdmin;
  let nomeBd = null;
  let contentor = null;

  const limpar = async () => {
    if (contentor) {
      try {
        docker('rm', '-f', '-v', contentor);
      } catch {
        // já removido
      }
    } else if (nomeBd) {
      const c = new pg.Client({ connectionString: urlAdmin });
      try {
        await c.connect();
        await c.query(`drop database if exists ${nomeBd} with (force)`);
      } finally {
        await c.end().catch(() => {});
      }
    }
  };

  try {
    if (process.env.TEST_DATABASE_URL) {
      urlAdmin = process.env.TEST_DATABASE_URL;
    } else {
      try {
        docker('info', '--format', '{{.ServerVersion}}');
      } catch {
        throw new Error(
          'Não há base de dados para o teste de isolamento. Defina TEST_DATABASE_URL ' +
            '(Postgres local) ou inicie o Docker para usar um contentor descartável.',
        );
      }
      const imagem = process.env.TEST_PG_IMAGE || IMAGEM_PADRAO;
      const senha = randomBytes(12).toString('hex');
      const nome = `associa-teste-rls-${randomBytes(4).toString('hex')}`;
      try {
        contentor = docker(
          'run', '-d', '--rm', '--name', nome,
          '-e', `POSTGRES_PASSWORD=${senha}`,
          '-p', '127.0.0.1::5432',
          imagem,
        );
      } catch (e) {
        throw new Error(
          `Não foi possível arrancar o contentor Postgres de teste (imagem ${imagem}). ` +
            'Verifique se a imagem existe localmente ou defina TEST_PG_IMAGE.',
          { cause: e },
        );
      }
      const porta = docker('port', nome, '5432/tcp').split('\n')[0].split(':').pop();
      urlAdmin = `postgresql://supabase_admin:${senha}@127.0.0.1:${porta}/postgres`;
      await esperar(urlAdmin);
      await dormir(1500); // a imagem pode reiniciar o servidor no arranque inicial
      await esperar(urlAdmin);
    }

    // Base nova e vazia (template0), para o bootstrap não colidir com o schema auth existente.
    const nome = `associa_teste_${randomBytes(4).toString('hex')}`;
    const adm = new pg.Client({ connectionString: urlAdmin });
    await adm.connect();
    await adm.query(`create database ${nome} template template0`);
    await adm.end();
    nomeBd = nome;
    const u = new URL(urlAdmin);
    u.pathname = `/${nome}`;
    const url = u.toString();

    const c = new pg.Client({ connectionString: url });
    await c.connect();
    try {
      for (const f of ficheirosSql()) await c.query(readFileSync(f, 'utf8'));
    } finally {
      await c.end();
    }
    return { url, limpar };
  } catch (e) {
    await limpar().catch(() => {});
    throw e;
  }
}
