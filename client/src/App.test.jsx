import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Simula o cliente Supabase: sem rede e só com dados fictícios.
const estado = vi.hoisted(() => ({ sessao: null, ouvinte: null }));
const auth = vi.hoisted(() => ({}));

vi.mock('./supabase.js', () => ({ supabase: { auth } }));

import App from './App.jsx';

const SESSAO = { access_token: 'token-ficticio', user: { id: 'u1', email: 'ines.martins@exemplo.pt' } };

function definirSessao(sessao) {
  estado.sessao = sessao;
  estado.ouvinte?.('SIGNED_IN', sessao);
}

function respostaJson(corpo, ok = true, status = 200) {
  return { ok, status, json: async () => corpo };
}

const ASSOCIACAO_FICTICIA = { id: 'a1', nome: 'Associação de Jovens do Sardoal', estado: 'experimental' };
const PAINEL_FICTICIO = {
  associacao: { ...ASSOCIACAO_FICTICIA, fim_experimental: '2026-11-30' },
  utilizador: { id: 'u1', nome: 'Inês Martins', email: 'ines.martins@exemplo.pt' },
  perfis: ['direcao'],
  painel: 'direcao',
  painel_titulo: 'Painel da Direção',
  perfis_detalhe: [{ chave: 'direcao', rotulo: 'Direção' }],
  menu: [{ chave: 'painel', rotulo: 'Painel', estado: 'ativo', acesso: 'total' }],
};

function simularFetch({
  eu = respostaJson({
    id: 'u1',
    email: 'ines.martins@exemplo.pt',
    nome: 'Inês Martins',
    associacoes: [ASSOCIACAO_FICTICIA],
  }),
  painel = respostaJson(PAINEL_FICTICIO),
} = {}) {
  const fetchMock = vi.fn(async (url) => {
    if (url === '/api/saude') return respostaJson({ estado: 'ok' });
    if (url === '/api/eu') return eu;
    if (url === '/api/painel') return painel;
    throw new Error(`pedido inesperado ${url}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

// Espera que a sessão inicial esteja carregada (sai de "A carregar…").
async function abrir(caminho) {
  const r = render(
    <MemoryRouter initialEntries={[caminho]}>
      <App />
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.queryByText('A carregar…')).not.toBeInTheDocument());
  return r;
}

beforeEach(() => {
  estado.sessao = null;
  estado.ouvinte = null;
  auth.getSession = vi.fn(async () => ({ data: { session: estado.sessao } }));
  auth.onAuthStateChange = vi.fn((cb) => {
    estado.ouvinte = cb;
    return { data: { subscription: { unsubscribe: vi.fn() } } };
  });
  auth.signOut = vi.fn(async () => {
    definirSessao(null);
    return { error: null };
  });
  auth.signInWithPassword = vi.fn();
  auth.signUp = vi.fn();
  auth.updateUser = vi.fn();
  auth.resetPasswordForEmail = vi.fn();
  simularFetch();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('rotas e sessão', () => {
  it('sem sessão, "/" redireciona para Entrar', async () => {
    await abrir('/');
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
  });

  it('com sessão mostra o painel com o nome', async () => {
    estado.sessao = SESSAO;
    await abrir('/');
    expect(await screen.findByRole('heading', { name: 'Painel da Direção' })).toBeInTheDocument();
    expect((await screen.findAllByText(/Inês Martins/)).length).toBeGreaterThan(0);
    const eu = fetch.mock.calls.find(([url]) => url === '/api/eu');
    expect(eu[1].headers.get('Authorization')).toBe('Bearer token-ficticio');
  });

  it('com sessão, as rotas públicas redirecionam para "/"', async () => {
    estado.sessao = SESSAO;
    await abrir('/entrar');
    expect(await screen.findByRole('heading', { name: 'Painel da Direção' })).toBeInTheDocument();
  });

  it('sair termina a sessão e vai para Entrar', async () => {
    estado.sessao = SESSAO;
    await abrir('/');
    await userEvent.click(await screen.findByRole('button', { name: 'Sair' }));
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
  });

  it('sair com erro de rede limpa o estado e não rebenta', async () => {
    auth.signOut.mockRejectedValue(new TypeError('Failed to fetch'));
    estado.sessao = SESSAO;
    await abrir('/');
    await userEvent.click(await screen.findByRole('button', { name: 'Sair' }));
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
  });

  it('getSession a falhar não deixa "A carregar…" para sempre', async () => {
    auth.getSession.mockRejectedValue(new TypeError('Failed to fetch'));
    await abrir('/');
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
  });

  it.each([
    [503, 'A base de dados está em manutenção.'],
    [429, 'Demasiados pedidos ao servidor.'],
  ])('%i de /api/eu não termina a sessão e mostra a mensagem', async (status, mensagem) => {
    simularFetch({ eu: respostaJson({ estado: 'erro', mensagem }, false, status) });
    estado.sessao = SESSAO;
    await abrir('/');
    expect(await screen.findByRole('alert')).toHaveTextContent(mensagem);
    expect(auth.signOut).not.toHaveBeenCalled();
    expect(screen.queryByRole('heading', { name: 'Entrar' })).not.toBeInTheDocument();
  });

  it('falha de rede em /api/eu mostra a mensagem genérica sem terminar a sessão', async () => {
    const base = simularFetch();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, o) => {
        if (url === '/api/eu') throw new TypeError('Failed to fetch');
        return base(url, o);
      }),
    );
    estado.sessao = SESSAO;
    await abrir('/');
    expect(await screen.findByRole('alert')).toHaveTextContent('Serviço indisponível. Tente mais tarde.');
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it('401 de /api/eu termina a sessão e vai para Entrar', async () => {
    simularFetch({ eu: respostaJson({ estado: 'erro', mensagem: 'Sem sessão.' }, false, 401) });
    estado.sessao = SESSAO;
    await abrir('/');
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});

describe('painel lateral', () => {
  it('mostra os 3 pontos e já não mostra "1 mês grátis"', async () => {
    await abrir('/entrar');
    expect(screen.getByText('Prazos, licenças e sócios num só sítio')).toBeInTheDocument();
    expect(screen.getByText('Cada pessoa com o perfil certo')).toBeInTheDocument();
    expect(screen.getByText('A IA propõe, a pessoa decide')).toBeInTheDocument();
    expect(screen.queryByText(/1 mês grátis/)).not.toBeInTheDocument();
    expect(screen.queryByText(/RGPD/)).not.toBeInTheDocument();
  });
});

describe('Definir nova password', () => {
  const NOVA = 'outra-password-longa';

  async function preencher(a, b) {
    await userEvent.type(screen.getByLabelText('Nova password'), a);
    await userEvent.type(screen.getByLabelText('Confirmar password'), b);
    await userEvent.click(screen.getByRole('button', { name: 'Guardar nova password' }));
  }

  it('PASSWORD_RECOVERY leva a /nova-password', async () => {
    await abrir('/entrar');
    act(() => estado.ouvinte('PASSWORD_RECOVERY', SESSAO));
    expect(await screen.findByRole('heading', { name: 'Definir nova password' })).toBeInTheDocument();
  });

  it('sem sessão redireciona para Entrar', async () => {
    await abrir('/nova-password');
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
  });

  it('passwords diferentes mostram o erro', async () => {
    estado.sessao = SESSAO;
    await abrir('/nova-password');
    await preencher(NOVA, 'diferente-diferente');
    expect(screen.getByText('As passwords não coincidem.')).toBeInTheDocument();
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it('mostra o erro de password igual à atual', async () => {
    auth.updateUser.mockResolvedValue({ error: { code: 'same_password', status: 422 } });
    estado.sessao = SESSAO;
    await abrir('/nova-password');
    await preencher(NOVA, NOVA);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A nova password tem de ser diferente da atual.',
    );
  });

  it('sucesso do updateUser vai para "/"', async () => {
    auth.updateUser.mockResolvedValue({ error: null });
    await abrir('/entrar');
    act(() => estado.ouvinte('PASSWORD_RECOVERY', SESSAO));
    await preencher(NOVA, NOVA);
    expect(await screen.findByRole('heading', { name: 'Painel da Direção' })).toBeInTheDocument();
    expect(auth.updateUser).toHaveBeenCalledWith({ password: NOVA });
  });
});

describe('Entrar', () => {
  it('mostra erro com credenciais erradas', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { code: 'invalid_credentials', status: 400 } });
    await abrir('/entrar');
    await userEvent.type(screen.getByLabelText('Email'), 'ines.martins@exemplo.pt');
    await userEvent.type(screen.getByLabelText('Password'), 'errada-errada');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email ou password incorretos.');
  });

  it('valida campos vazios e email inválido', async () => {
    await abrir('/entrar');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(screen.getAllByText('Preencha este campo.')).toHaveLength(2);
    await userEvent.type(screen.getByLabelText('Email'), 'sem-arroba');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(screen.getByText('Indique um email válido.')).toBeInTheDocument();
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it('entra com sucesso e vai para "/"', async () => {
    auth.signInWithPassword.mockImplementation(async () => {
      definirSessao(SESSAO);
      return { error: null };
    });
    await abrir('/entrar');
    await userEvent.type(screen.getByLabelText('Email'), 'ines.martins@exemplo.pt');
    await userEvent.type(screen.getByLabelText('Password'), 'uma-password-longa');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('heading', { name: 'Painel da Direção' })).toBeInTheDocument();
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'ines.martins@exemplo.pt',
      password: 'uma-password-longa',
    });
  });

  it('mostra mensagem de rede', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { name: 'AuthRetryableFetchError', status: 0 } });
    await abrir('/entrar');
    await userEvent.type(screen.getByLabelText('Email'), 'ines.martins@exemplo.pt');
    await userEvent.type(screen.getByLabelText('Password'), 'uma-password-longa');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível ligar ao servidor. Tente novamente.',
    );
  });
});

describe('Criar conta', () => {
  async function preencher({ password = 'uma-password-longa', termos = true } = {}) {
    await userEvent.type(screen.getByLabelText('O seu nome'), 'Inês Martins');
    await userEvent.type(screen.getByLabelText('Email'), 'ines.martins@exemplo.pt');
    await userEvent.type(screen.getByLabelText('Password'), password);
    if (termos) await userEvent.click(screen.getByLabelText(/Aceito os/));
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta e continuar' }));
  }

  it('valida os campos', async () => {
    await abrir('/criar-conta');
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta e continuar' }));
    expect(screen.getAllByText('Preencha este campo.')).toHaveLength(3);
    expect(
      screen.getByText('Tem de aceitar os Termos de utilização e a Política de privacidade.'),
    ).toBeInTheDocument();
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it('rejeita passwords com menos de 10 caracteres', async () => {
    await abrir('/criar-conta');
    await preencher({ password: 'curta' });
    expect(
      screen.getByText('A password tem de ter pelo menos 10 caracteres.'),
    ).toBeInTheDocument();
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it('mostra a mensagem de email duplicado', async () => {
    auth.signUp.mockResolvedValue({ error: { code: 'user_already_exists', status: 422 } });
    await abrir('/criar-conta');
    await preencher();
    expect(await screen.findByRole('alert')).toHaveTextContent('Já existe uma conta com este email.');
  });

  it('cria conta com sucesso e vai para "/"', async () => {
    auth.signUp.mockImplementation(async () => {
      definirSessao(SESSAO);
      return { error: null };
    });
    await abrir('/criar-conta');
    await preencher();
    expect(await screen.findByRole('heading', { name: 'Painel da Direção' })).toBeInTheDocument();
    expect(auth.signUp).toHaveBeenCalledWith({
      email: 'ines.martins@exemplo.pt',
      password: 'uma-password-longa',
      options: { data: { nome: 'Inês Martins', aceitou_termos_em: expect.any(String) } },
    });
    const { aceitou_termos_em: momento } = auth.signUp.mock.calls[0][0].options.data;
    expect(new Date(momento).toISOString()).toBe(momento);
  });

  it('"Câmara municipal" mostra a nota e o botão desativado', async () => {
    await abrir('/criar-conta');
    await userEvent.click(screen.getByLabelText(/Câmara municipal/));
    expect(
      screen.getByText('As contas municipais são validadas pela equipa AssocIA'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pedir conta municipal' })).toBeDisabled();
  });
});

describe('Recuperar password', () => {
  async function pedir(email = 'ines.martins@exemplo.pt') {
    await userEvent.type(screen.getByLabelText('Email'), email);
    await userEvent.click(screen.getByRole('button', { name: 'Enviar link' }));
  }

  it('mostra "enviado"', async () => {
    auth.resetPasswordForEmail.mockResolvedValue({ error: null });
    await abrir('/recuperar-password');
    await pedir();
    expect(await screen.findByRole('heading', { name: 'Link enviado' })).toBeInTheDocument();
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith('ines.martins@exemplo.pt', {
      redirectTo: `${window.location.origin}/nova-password`,
    });
    expect(screen.getByRole('button', { name: 'Reenviar link' })).toBeInTheDocument();
  });

  it('mostra "enviado" também quando o email não existe', async () => {
    auth.resetPasswordForEmail.mockResolvedValue({ error: { status: 400, code: 'user_not_found' } });
    await abrir('/recuperar-password');
    await pedir('desconhecida@exemplo.pt');
    expect(await screen.findByRole('heading', { name: 'Link enviado' })).toBeInTheDocument();
  });

  it('mostra a mensagem de limite em erro', async () => {
    auth.resetPasswordForEmail.mockResolvedValue({
      error: { status: 429, code: 'over_email_send_rate_limit' },
    });
    await abrir('/recuperar-password');
    await pedir();
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Demasiados pedidos. Tente novamente dentro de alguns minutos.',
      ),
    );
    expect(screen.queryByRole('heading', { name: 'Link enviado' })).not.toBeInTheDocument();
  });
});
