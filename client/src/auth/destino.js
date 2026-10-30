// Destino de retorno depois de entrar ou criar conta (por exemplo, o link de um convite).
const CHAVE = 'associa.destino';

export function guardarDestino(caminho) {
  try {
    sessionStorage.setItem(CHAVE, caminho);
  } catch {
    // sem sessionStorage, volta-se ao painel
  }
}

// Só aceita caminhos internos.
export function lerDestino() {
  try {
    const valor = sessionStorage.getItem(CHAVE);
    return valor && valor.startsWith('/') && !valor.startsWith('//') ? valor : '';
  } catch {
    return '';
  }
}

export function limparDestino() {
  try {
    sessionStorage.removeItem(CHAVE);
  } catch {
    // ignorar
  }
}
