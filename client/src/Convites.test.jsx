import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({ sessao: null, ouvinte: null }));
const auth = vi.hoisted(() => ({}));

vi.mock('./supabase.js', () => ({ supabase: { auth } }));

import App from './App.jsx';

const SESSAO = { access_token: 'token-ficticio', user: { id: 'u1', email: 'ines.martins@exemplo.pt' } };

function resp(corpo, status = 200) {
  return { ok: status < 400, status, json: async () => corpo };
}
function erro(status, codigo, mensagem, extra = {}) {
  return resp({ estado: 'erro', codigo, mensagem, ...extra }, status);
}

const ASSOCIACAO = { id: 'a1', nome: 'Associação de Jovens do Sardoal', estado: 'experimental' };
const PAINEL = {
  associacao: ASSOCIACAO,
  utilizador: { id: 'u1', nome: 'Inês Martins', email: 'ines.martins@exemplo.pt' },
  perfis: ['direcao'],
  painel: 'direcao',
  painel_titulo: 'Painel da Direção',
  perfis_detalhe: [{ chave: 'direcao', rotulo: 'Direção' }],
  menu: [
    { chave: 'painel', rotulo: 'Painel', estado: 'ativo', acesso: 'total' },
    { chave: 'utilizadores', rotulo: 'Utilizadores e perfis', estado: 'ativo', acesso: 'total' },
  ],
};
const MEMBROS = {
  membros: [
    {
      utilizador_id: 'u1',
      nome: 'Inês Martins',
      email: 'ines.martins@exemplo.pt',
      perfis: ['direcao'],
      cargo: 'Presidente',
      admin_conta: true,
    },
  ],
};
const PLANO = {
  nome: 'Normal',
  max_contas: 3,
  perfis_permitidos: ['direcao'],
  contas_membros: 1,
  convites_pendentes: 1,
  vagas_disponiveis: 1,
};
const CONVITES = {
  convites: [
    {
      id: 'c1',
      email: 'pedro.nunes@exemplo.pt',
      perfis: ['direcao'],
      estado: 'pendente',
      expira_em: '2026-11-20T10:00:00Z',
      criado_em: '2026-11-06T10:00:00Z',
    },
    {
      id: 'c2',
      email: 'ana.sousa@exemplo.pt',
      perfis: ['direcao'],
      estado: 'expirado',
      expira_em: '2026-10-01T10:00:00Z',
      criado_em: '2026-09-24T10:00:00Z',
    },
  ],
  plano: PLANO,
};
const CONVITE_PUBLICO = {
  convite: {
    associacao_nome: 'Associação de Jovens do Sardoal',
    convidado_por_nome: 'Inês Martins',
    email: 'pedro.nunes@exemplo.pt',
    perfis: ['direcao', 'mesa_ag'],
    estado: 'pendente',
    expira_em: '2026-11-20T10:00:00Z',
  },
};

// `rotas` mapeia "METODO caminho" para uma resposta ou função.
function simular(rotas = {}) {
  const base = {
    'GET /api/eu': () => resp({ ...PAINEL.utilizador, associacoes: [ASSOCIACAO] }),
    'GET /api/painel': () => resp(PAINEL),
    'GET /api/membros': () => resp(MEMBROS),
    'GET /api/convites': () => resp(CONVITES),
    ...rotas,
  };
  const mock = vi.fn(async (url, opcoes = {}) => {
    const chave = `${opcoes.method ?? 'GET'} ${url}`;
    if (!base[chave]) throw new Error(`pedido inesperado ${chave}`);
    return base[chave](opcoes);
  });
  vi.stubGlobal('fetch', mock);
  return mock;
}

async function abrir(caminho) {
  render(
    <MemoryRouter initialEntries={[caminho]}>
      <App />
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.queryByText('A carregar…')).not.toBeInTheDocument());
}

beforeEach(() => {
  estado.sessao = null;
  sessionStorage.clear();
  auth.getSession = vi.fn(async () => ({ data: { session: estado.sessao } }));
  auth.onAuthStateChange = vi.fn((cb) => {
    estado.ouvinte = cb;
    return { data: { subscription: { unsubscribe: vi.fn() } } };
  });
  auth.signOut = vi.fn(async () => {
    estado.sessao = null;
    estado.ouvinte?.('SIGNED_OUT', null);
    return { error: null };
  });
  auth.signInWithPassword = vi.fn();
  auth.signUp = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('B14 Utilizadores e perfis', () => {
  beforeEach(() => {
    estado.sessao = SESSAO;
  });

  it('mostra membros, convites e plano', async () => {
    simular();
    await abrir('/utilizadores');
    expect(await screen.findByRole('heading', { name: 'Utilizadores e perfis' })).toBeInTheDocument();
    expect(await screen.findByText('Administradora da conta')).toBeInTheDocument();
    expect(screen.getByText('pedro.nunes@exemplo.pt')).toBeInTheDocument();
    expect(screen.getByText('Pendente')).toBeInTheDocument();
    expect(screen.getByText('Expirado')).toBeInTheDocument();
    expect(screen.getByText(/válido até 20 nov 2026/)).toBeInTheDocument();
    expect(screen.getByText(/Contas usadas: 2 de 3/)).toBeInTheDocument();
    expect(screen.getByText('Vagas disponíveis: 1')).toBeInTheDocument();
  });

  it('desativa os perfis fora do plano com explicação', async () => {
    simular();
    await abrir('/utilizadores');
    const mesa = await screen.findByRole('checkbox', { name: /Mesa da AG/ });
    expect(mesa).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: /Colaborador/ })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: /Direção/ })).toBeEnabled();
    expect(screen.getAllByText('Não está incluído no plano Normal.')).toHaveLength(2);
  });

  it('convida com sucesso e recarrega as listas', async () => {
    const mock = simular({
      'POST /api/convites': () => resp({ convite: { id: 'c3' } }, 201),
    });
    await abrir('/utilizadores');
    await userEvent.type(await screen.findByLabelText('Email da pessoa a convidar'), 'rita@exemplo.pt');
    await userEvent.click(screen.getByRole('checkbox', { name: /Direção/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Enviar convite' }));
    expect(await screen.findByText('Convite enviado para rita@exemplo.pt.')).toBeInTheDocument();
    const envio = mock.mock.calls.find(([, o]) => o?.method === 'POST');
    expect(JSON.parse(envio[1].body)).toEqual({ email: 'rita@exemplo.pt', perfis: ['direcao'] });
    expect(mock.mock.calls.filter(([u]) => u === '/api/convites').length).toBeGreaterThan(2);
  });

  it('valida email e perfis antes de enviar', async () => {
    const mock = simular();
    await abrir('/utilizadores');
    await userEvent.click(await screen.findByRole('button', { name: 'Enviar convite' }));
    expect(await screen.findByText('Preencha este campo.')).toBeInTheDocument();
    expect(screen.getByText('Escolha pelo menos um perfil.')).toBeInTheDocument();
    expect(mock.mock.calls.some(([, o]) => o?.method === 'POST')).toBe(false);
  });

  it.each([
    [403, 'perfil_fora_do_plano', 'O plano Normal não inclui este perfil.'],
    [403, 'limite_de_contas', 'O plano atingiu o limite de contas.'],
    [409, 'ja_e_membro', 'Esta pessoa já é membro da associação.'],
    [409, 'convite_pendente', 'Já existe um convite pendente para este email.'],
    [502, 'envio_falhou', 'Não foi possível enviar o email do convite.'],
  ])('mostra a mensagem da API (%i %s)', async (status, codigo, mensagem) => {
    simular({ 'POST /api/convites': () => erro(status, codigo, mensagem) });
    await abrir('/utilizadores');
    await userEvent.type(await screen.findByLabelText('Email da pessoa a convidar'), 'rita@exemplo.pt');
    await userEvent.click(screen.getByRole('checkbox', { name: /Direção/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Enviar convite' }));
    expect(await screen.findByText(mensagem)).toBeInTheDocument();
  });

  it('mostra os erros por campo do servidor (400)', async () => {
    simular({
      'POST /api/convites': () =>
        erro(400, 'dados_invalidos', 'Dados inválidos.', { campos: { email: 'Email inválido para o servidor.' } }),
    });
    await abrir('/utilizadores');
    await userEvent.type(await screen.findByLabelText('Email da pessoa a convidar'), 'rita@exemplo.pt');
    await userEvent.click(screen.getByRole('checkbox', { name: /Direção/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Enviar convite' }));
    expect(await screen.findByText('Email inválido para o servidor.')).toBeInTheDocument();
  });

  it('cancela um convite pendente', async () => {
    let lista = CONVITES;
    const mock = simular({
      'GET /api/convites': () => resp(lista),
      'DELETE /api/convites/c1': () => {
        lista = { ...CONVITES, convites: [{ ...CONVITES.convites[0], estado: 'cancelado' }, CONVITES.convites[1]] };
        return resp({ estado: 'ok' });
      },
    });
    await abrir('/utilizadores');
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar convite de pedro.nunes@exemplo.pt' }));
    expect(await screen.findByText('Cancelado')).toBeInTheDocument();
    expect(mock.mock.calls.some(([u, o]) => u === '/api/convites/c1' && o.method === 'DELETE')).toBe(true);
    expect(screen.queryByRole('button', { name: /Cancelar convite/ })).not.toBeInTheDocument();
  });

  it('403 ao carregar mostra mensagem clara', async () => {
    simular({ 'GET /api/membros': () => erro(403, 'sem_permissao', 'Sem permissão.') });
    await abrir('/utilizadores');
    expect(await screen.findByRole('alert')).toHaveTextContent(/Só quem administra a conta/);
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
  });

  it('listas vazias mostram estado vazio', async () => {
    simular({
      'GET /api/convites': () => resp({ convites: [], plano: PLANO }),
    });
    await abrir('/utilizadores');
    expect(await screen.findByText('Ainda não foram enviados convites.')).toBeInTheDocument();
  });
});

describe('A9 Aceitar convite', () => {
  it('sem sessão mostra o convite e um formulário de conta já com o email do convite', async () => {
    simular({ 'GET /api/convites/tok': () => resp(CONVITE_PUBLICO) });
    await abrir('/convite/tok');
    expect(
      await screen.findByRole('heading', { name: /Foi convidado para Associação de Jovens do Sardoal/ }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Inês Martins convidou-o/)).toBeInTheDocument();
    expect(screen.getByText('Mesa da AG')).toBeInTheDocument();
    expect(screen.getByText('20 nov 2026')).toBeInTheDocument();
    const email = screen.getByLabelText('Email');
    expect(email).toHaveValue('pedro.nunes@exemplo.pt');
    expect(email).toHaveAttribute('readonly');
    expect(screen.getByRole('button', { name: 'Criar conta e aceitar convite' })).toBeInTheDocument();
    // Sem escolha do tipo de conta nem passos de registo da associação.
    expect(screen.queryByText(/Que tipo de conta/)).not.toBeInTheDocument();
    expect(screen.queryByText(/associação, plano e equipa/)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Criar conta' })).not.toBeInTheDocument();
  });

  it('cria a conta com o email do convite e aceita o convite sozinho', async () => {
    const mock = simular({
      'GET /api/convites/tok': () => resp(CONVITE_PUBLICO),
      'POST /api/convites/tok/aceitar': () => resp({ associacao: ASSOCIACAO, perfis: ['direcao'] }),
    });
    auth.signUp.mockImplementation(async () => {
      estado.sessao = SESSAO;
      estado.ouvinte?.('SIGNED_IN', SESSAO);
      return { data: { session: SESSAO }, error: null };
    });
    await abrir('/convite/tok');
    await userEvent.type(await screen.findByLabelText('O seu nome'), 'Pedro Nunes');
    await userEvent.type(screen.getByLabelText('Password'), 'password-ficticia');
    await userEvent.click(screen.getByLabelText(/Aceito os/));
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta e aceitar convite' }));
    expect(await screen.findByRole('heading', { name: 'Painel da Direção' })).toBeInTheDocument();
    expect(auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'pedro.nunes@exemplo.pt', password: 'password-ficticia' }),
    );
    expect(mock.mock.calls.some(([u, o]) => u === '/api/convites/tok/aceitar' && o.method === 'POST')).toBe(true);
  });

  it('valida nome, password e termos antes de criar a conta', async () => {
    simular({ 'GET /api/convites/tok': () => resp(CONVITE_PUBLICO) });
    await abrir('/convite/tok');
    await userEvent.click(await screen.findByRole('button', { name: 'Criar conta e aceitar convite' }));
    expect((await screen.findAllByRole('alert')).length).toBeGreaterThanOrEqual(3);
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it('se for preciso confirmar o email, avisa e não tenta aceitar', async () => {
    const mock = simular({ 'GET /api/convites/tok': () => resp(CONVITE_PUBLICO) });
    auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
    await abrir('/convite/tok');
    await userEvent.type(await screen.findByLabelText('O seu nome'), 'Pedro Nunes');
    await userEvent.type(screen.getByLabelText('Password'), 'password-ficticia');
    await userEvent.click(screen.getByLabelText(/Aceito os/));
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta e aceitar convite' }));
    expect(await screen.findByText('Confirme o seu email')).toBeInTheDocument();
    expect(mock.mock.calls.some(([u]) => String(u).endsWith('/aceitar'))).toBe(false);
  });

  it('sem sessão, Entrar volta ao convite depois de entrar', async () => {
    simular({
      'GET /api/convites/tok': () => resp(CONVITE_PUBLICO),
    });
    auth.signInWithPassword.mockImplementation(async () => {
      estado.sessao = SESSAO;
      estado.ouvinte?.('SIGNED_IN', SESSAO);
      return { error: null };
    });
    await abrir('/convite/tok');
    await userEvent.click(await screen.findByRole('link', { name: 'Entrar' }));
    await userEvent.type(await screen.findByLabelText('Password'), 'password-ficticia');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('button', { name: 'Aceitar convite' })).toBeInTheDocument();
  });

  it('com sessão aceita o convite e vai para o painel', async () => {
    const mock = simular({
      'GET /api/convites/tok': () => resp(CONVITE_PUBLICO),
      'POST /api/convites/tok/aceitar': () => resp({ associacao: ASSOCIACAO, perfis: ['direcao'] }),
    });
    estado.sessao = SESSAO;
    await abrir('/convite/tok');
    await userEvent.click(await screen.findByRole('button', { name: 'Aceitar convite' }));
    expect(await screen.findByRole('heading', { name: 'Painel da Direção' })).toBeInTheDocument();
    expect(mock.mock.calls.some(([u, o]) => u === '/api/convites/tok/aceitar' && o.method === 'POST')).toBe(true);
  });

  it('email diferente explica e oferece terminar sessão', async () => {
    simular({
      'GET /api/convites/tok': () => resp(CONVITE_PUBLICO),
      'POST /api/convites/tok/aceitar': () =>
        erro(403, 'email_diferente', 'Este convite é para outro email.'),
    });
    estado.sessao = SESSAO;
    await abrir('/convite/tok');
    await userEvent.click(await screen.findByRole('button', { name: 'Aceitar convite' }));
    expect(await screen.findByText('Este convite é para outro email.')).toBeInTheDocument();
    expect(screen.getByText(/entre com o email do convite/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Terminar sessão' }));
    expect(auth.signOut).toHaveBeenCalled();
    expect(await screen.findByRole('link', { name: 'Entrar' })).toBeInTheDocument();
  });

  it.each([
    [410, 'convite_expirado', 'Este convite expirou.'],
    [409, 'ja_e_membro', 'Já é membro desta associação.'],
    [403, 'limite_de_contas', 'O plano da associação atingiu o limite de contas.'],
  ])('mostra o erro %i %s', async (status, codigo, mensagem) => {
    simular({
      'GET /api/convites/tok': () => resp(CONVITE_PUBLICO),
      'POST /api/convites/tok/aceitar': () => erro(status, codigo, mensagem),
    });
    estado.sessao = SESSAO;
    await abrir('/convite/tok');
    await userEvent.click(await screen.findByRole('button', { name: 'Aceitar convite' }));
    const alertas = await screen.findAllByRole('alert');
    expect(alertas.some((a) => within(a).queryByText(mensagem))).toBe(true);
  });

  it('convite inexistente', async () => {
    simular({ 'GET /api/convites/tok': () => erro(404, 'convite_inexistente', 'Convite inexistente.') });
    await abrir('/convite/tok');
    expect(await screen.findByRole('heading', { name: 'Convite não encontrado' })).toBeInTheDocument();
  });

  it('convite expirado não oferece ações', async () => {
    simular({
      'GET /api/convites/tok': () =>
        resp({ convite: { ...CONVITE_PUBLICO.convite, estado: 'expirado' } }),
    });
    await abrir('/convite/tok');
    expect(await screen.findByText(/Este convite expirou/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Criar conta' })).not.toBeInTheDocument();
  });
});
