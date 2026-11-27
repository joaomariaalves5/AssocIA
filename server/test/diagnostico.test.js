import { describe, it, expect } from 'vitest';
import { descreverErro, verificarConfiguracao } from '../src/diagnostico.js';

const CHAVE = 'sb_secret_chaveficticia123';
const ENV = {
  SUPABASE_URL: 'https://exemplo.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: CHAVE,
  RESEND_API_KEY: 're_ficticia456',
  EMAIL_REMETENTE: 'AssocIA <alertas@exemplo.pt>',
  URL_CLIENTE: 'http://localhost:5173',
};

describe('descreverErro', () => {
  it('mostra a causa de uma falha de rede do Supabase', () => {
    const erro = new Error('alertas_leitura_falhou', {
      cause: {
        message: 'TypeError: fetch failed',
        code: '',
        details: 'TypeError: fetch failed\n\nCaused by: Error: getaddrinfo ENOTFOUND exemplo (ENOTFOUND)\n at x',
      },
    });
    const texto = descreverErro(erro, ENV);
    expect(texto).toContain('alertas_leitura_falhou');
    expect(texto).toContain('fetch failed');
    expect(texto).toContain('ENOTFOUND');
  });

  it('mostra o código de uma resposta de erro', () => {
    expect(descreverErro({ message: 'Invalid API key', code: '401' }, ENV)).toBe('Invalid API key | código 401');
  });

  it.each([
    `Headers.set: "Bearer ${CHAVE}\nresto" is an invalid header value.`,
    `chave ${CHAVE} recusada`,
    'chave re_ficticia456 recusada',
    'Bearer abc.def recusado',
    'token eyJhbGciOi.eyJyb2xl.assinatura inválido',
    'recusado para pessoa@exemplo.pt',
  ])('não escreve chaves nem emails (%#)', (mensagem) => {
    const texto = descreverErro(new Error(mensagem), ENV);
    for (const segredo of [CHAVE, 'resto', 're_ficticia456', 'abc.def', 'eyJ', 'pessoa@']) {
      expect(texto).not.toContain(segredo);
    }
  });

  it('aguenta um erro vazio', () => {
    expect(descreverErro(undefined, ENV)).toBe('erro sem descrição');
  });
});

describe('verificarConfiguracao', () => {
  it('não avisa com a configuração certa', () => {
    expect(verificarConfiguracao(ENV)).toEqual([]);
  });

  it('aponta caracteres invisíveis, URL local e chave errada, sem mostrar valores', () => {
    const avisos = verificarConfiguracao({
      ...ENV,
      SUPABASE_URL: 'http://127.0.0.1:54321',
      SUPABASE_SERVICE_ROLE_KEY: '\u0016valor-colado',
    }).join(' ');
    expect(avisos).toContain('SUPABASE_URL não tem o formato');
    expect(avisos).toContain('SUPABASE_SERVICE_ROLE_KEY tem espaços');
    expect(avisos).toContain('não parece uma chave');
    expect(avisos).not.toContain('valor-colado');
    expect(avisos).not.toContain('127.0.0.1');
  });

  it('aponta variáveis vazias', () => {
    expect(verificarConfiguracao({})).toHaveLength(5);
  });
});
