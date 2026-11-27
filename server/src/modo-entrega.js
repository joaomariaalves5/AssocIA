// Modo de entrega (AS-21): esconde o que não está no cronograma entregue, sem apagar nada.
// A variável só é lida nos pontos de entrada (index.js e tarefa-alertas.js).

/** Verdadeiro só com MODO_ENTREGA=true. */
export function modoEntregaLigado(env = process.env) {
  return env.MODO_ENTREGA === 'true';
}
