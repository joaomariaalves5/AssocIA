// Chaves possíveis dos itens de menu (rotas de primeiro nível). Os rótulos vêm da API.
export const CHAVES_DE_MENU = [
  'painel',
  'calendario',
  'documentos',
  'ag',
  'eventos',
  'socios',
  'tesouraria',
  'burocracias',
  'assistente',
  'utilizadores',
  'definicoes',
];

export function rotaDoItem(chave) {
  return chave === 'painel' ? '/' : `/${chave}`;
}

// Perfis com rótulo vindos de GET /api/painel (perfis_detalhe). Se faltarem, usa a chave.
export function perfisParaMostrar(dados) {
  if (Array.isArray(dados?.perfis_detalhe)) return dados.perfis_detalhe;
  return (dados?.perfis ?? []).map((chave) => ({ chave, rotulo: chave }));
}

export function tituloDoPainel(dados) {
  return dados?.painel_titulo || 'Painel';
}
