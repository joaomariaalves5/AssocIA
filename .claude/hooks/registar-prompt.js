// Regista cada prompt num ficheiro JSON Lines, para o anexo de utilização de IA.
// Não bloqueia o Claude Code: qualquer erro é ignorado e a sessão continua.
const fs = require('fs');
const path = require('path');

let entrada = '';
process.stdin.on('data', (pedaco) => { entrada += pedaco; });
process.stdin.on('end', () => {
  try {
    const dados = JSON.parse(entrada);
    const pasta = path.join(process.cwd(), 'docs', 'ia');
    fs.mkdirSync(pasta, { recursive: true });
    const linha = JSON.stringify({
      data: new Date().toISOString(),
      sessao: dados.session_id,
      prompt: dados.prompt,
    }) + '\n';
    fs.appendFileSync(path.join(pasta, 'registo-prompts.jsonl'), linha, 'utf8');
  } catch (erro) {
    // Silencioso de propósito.
  }
  process.exit(0);
});
