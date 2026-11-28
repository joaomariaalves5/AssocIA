// Carrega os dados de exemplo (supabase/seed.sql) num Supabase remoto, com uma password escolhida por
// quem corre o script. A password da seed.sql é só para desenvolvimento local e nunca vai para o remoto.
// A ligação e a password são pedidas no terminal (sem aparecerem) e não são gravadas em lado nenhum.
// Corre numa só transação: se algo falhar, nada fica alterado.
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

export const PASSWORD_LOCAL = 'Exemplo-dev-2026';
export const MINIMO = 12;
const SEED = new URL('../../supabase/seed.sql', import.meta.url);
const CONTAS = [1, 2, 3, 4, 5].map((n) => `11111111-1111-4111-8111-11111111110${n}`);

/** Devolve o motivo da recusa da password, ou null se for aceite. */
export function validarPassword(password) {
  if (password.length < MINIMO) return `A password precisa de pelo menos ${MINIMO} caracteres.`;
  // O bcrypt ignora o que passa dos 72 bytes.
  if (Buffer.byteLength(password) > 72) return 'A password é demasiado longa (máximo 72 bytes).';
  if (password === PASSWORD_LOCAL) return 'Escolha uma password diferente da usada no desenvolvimento local.';
  return null;
}

/** Troca a password local da seed pela escolhida. Falha se a seed deixar de ter exatamente uma. */
export function prepararSeed(sql, password) {
  const partes = sql.split(`'${PASSWORD_LOCAL}'`);
  if (partes.length !== 2) throw new Error('A seed.sql mudou: não encontrei a password de exemplo uma única vez.');
  return partes.join(`'${password.replaceAll("'", "''")}'`);
}

/** Carrega a seed e confirma que as cinco contas de exemplo entram com a password escolhida. */
export async function carregarSeed(cliente, sql, password) {
  const preparada = prepararSeed(sql, password);
  await cliente.query('begin');
  try {
    await cliente.query(preparada);
    const { rows } = await cliente.query(
      `select count(*)::int as certas from auth.users
       where id = any($1::uuid[]) and encrypted_password = extensions.crypt($2, encrypted_password)`,
      [CONTAS, password],
    );
    if (rows[0].certas !== CONTAS.length) {
      // A seed não altera contas que já existem.
      throw new Error('Já existem contas de exemplo com outra password. Nada foi alterado.');
    }
    await cliente.query('commit');
  } catch (e) {
    await cliente.query('rollback').catch(() => {});
    throw e;
  }
}

/** Ligação cifrada fora do próprio computador. O certificado do Supabase não é verificado. */
export function opcoesLigacao(ligacao) {
  const url = new URL(ligacao);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  url.searchParams.delete('sslmode');
  return { connectionString: url.toString(), ssl: local ? false : { rejectUnauthorized: false } };
}

async function principal() {
  if (!process.stdin.isTTY) throw new Error('Corra este comando num terminal interativo.');
  let oculto = false;
  const saida = new Writable({
    write(bloco, codificacao, feito) {
      if (!oculto) process.stdout.write(bloco, codificacao);
      feito();
    },
  });
  const rl = createInterface({ input: process.stdin, output: saida, terminal: true });
  rl.on('SIGINT', () => process.exit(1));
  const perguntar = async (texto, esconder = true) => {
    process.stdout.write(texto);
    oculto = esconder;
    const resposta = await rl.question('');
    oculto = false;
    if (esconder) process.stdout.write('\n');
    return resposta;
  };

  try {
    const ligacao = (await perguntar('Ligação à base de dados (postgresql://...): ')).trim();
    let opcoes;
    try {
      if (!/^postgres(ql)?:\/\//.test(ligacao)) throw new Error();
      opcoes = opcoesLigacao(ligacao);
    } catch {
      throw new Error('Ligação inválida. Copie-a do painel do Supabase, botão "Connect", "Session pooler".');
    }
    const password = await perguntar('Password para as contas de exemplo: ');
    const motivo = validarPassword(password);
    if (motivo) throw new Error(motivo);
    if ((await perguntar('Repita a password: ')) !== password) throw new Error('As passwords não coincidem.');

    const { hostname, username } = new URL(opcoes.connectionString);
    console.log(`Destino: ${hostname} (utilizador ${username})`);
    if ((await perguntar('Escreva "sim" para carregar os dados de exemplo: ', false)).trim().toLowerCase() !== 'sim') {
      console.log('Cancelado. Nada foi alterado.');
      return;
    }

    const cliente = new pg.Client(opcoes);
    await cliente.connect();
    try {
      await carregarSeed(cliente, readFileSync(SEED, 'utf8'), password);
    } finally {
      await cliente.end();
    }
    console.log('Dados de exemplo carregados. Entre com ines.martins@exemplo.pt e a password que escolheu.');
    console.log('Falta gerar as checklists e carregar a ata no Storage (ver README).');
  } finally {
    rl.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  principal().catch((e) => {
    console.error(`Não foi possível carregar a seed: ${e.message}`);
    process.exitCode = 1;
  });
}
