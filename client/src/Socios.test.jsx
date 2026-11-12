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

const ASSOCIACAO = { id: 'a1', nome: 'Associação de Jovens do Sardoal', estado: 'experimental' };
const MENU = [
  { chave: 'painel', rotulo: 'Painel', estado: 'ativo', acesso: 'total' },
  { chave: 'socios', rotulo: 'Sócios e quotas', estado: 'ativo', acesso: 'total' },
];

function painel(perfil) {
  return {
    associacao: ASSOCIACAO,
    utilizador: { id: 'u1', nome: 'Inês Martins', email: 'ines.martins@exemplo.pt' },
    perfis: [perfil],
    painel: perfil,
    painel_titulo: 'Painel',
    perfis_detalhe: [{ chave: perfil, rotulo: perfil }],
    menu: MENU,
  };
}

const ANA = {
  id: 's1', numero: 1, nome: 'Ana Costa', email: 'ana.costa@exemplo.pt', telemovel: '910000001',
  data_entrada: '2024-03-15', estado: 'ativo', quota_em_dia: true, com_voto: true,
};
const BRUNO = {
  id: 's2', numero: 2, nome: 'Bruno Dias', email: null, telemovel: null,
  data_entrada: '2025-01-10', estado: 'ativo', quota_em_dia: false, com_voto: false,
};
const MANDATO = { inicio: '2025-03-15', fim: '2027-03-15' };
const QUOTA_PAGA = { mandato: MANDATO, paga: true, valor: 10, data_pagamento: '2025-04-02' };
const QUOTA_ATRASO = { mandato: MANDATO, paga: false, valor: null, data_pagamento: null };

function simular(rotas = {}, perfil = 'direcao') {
  const base = {
    'GET /api/eu': () => resp({ id: 'u1', nome: 'Inês Martins', associacoes: [ASSOCIACAO] }),
    'GET /api/painel': () => resp(painel(perfil)),
    'GET /api/socios': () => resp({ socios: [ANA, BRUNO], total: 2 }),
    'GET /api/socios/s1': () => resp({ socio: ANA, quota: QUOTA_PAGA }),
    'GET /api/socios/s2': () => resp({ socio: BRUNO, quota: QUOTA_ATRASO }),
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

async function abrir(rota = '/socios') {
  render(
    <MemoryRouter initialEntries={[rota]}>
      <App />
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.queryByText('A carregar…')).not.toBeInTheDocument());
}

beforeEach(() => {
  estado.sessao = SESSAO;
  sessionStorage.clear();
  auth.getSession = vi.fn(async () => ({ data: { session: estado.sessao } }));
  auth.onAuthStateChange = vi.fn((cb) => {
    estado.ouvinte = cb;
    return { data: { subscription: { unsubscribe: vi.fn() } } };
  });
  auth.signOut = vi.fn(async () => ({ error: null }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('B9 Sócios: lista', () => {
  it('lista os sócios com número, quota e direito a voto', async () => {
    simular();
    await abrir();
    expect(await screen.findByRole('link', { name: 'Ana Costa' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Bruno Dias' })).toBeInTheDocument();
    expect(screen.getByText('Sócio n.º 1')).toBeInTheDocument();
    expect(screen.getByText('Quota em dia')).toBeInTheDocument();
    expect(screen.getByText('Quota em atraso')).toBeInTheDocument();
    const linhas = screen.getAllByRole('listitem');
    expect(within(linhas[0]).getByText('Com direito a voto')).toBeInTheDocument();
    expect(within(linhas[1]).queryByText('Com direito a voto')).not.toBeInTheDocument();
  });

  it('pesquisa envia o texto à API', async () => {
    const mock = simular({ 'GET /api/socios?pesquisa=ana': () => resp({ socios: [ANA], total: 1 }) });
    await abrir();
    await userEvent.type(await screen.findByLabelText('Pesquisar por nome ou número'), 'ana');
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Bruno Dias' })).not.toBeInTheDocument());
    expect(screen.getByRole('link', { name: 'Ana Costa' })).toBeInTheDocument();
    expect(mock).toHaveBeenCalledWith('/api/socios?pesquisa=ana', expect.anything());
  });

  it('filtro "com direito a voto" envia com_voto=true', async () => {
    const mock = simular({ 'GET /api/socios?com_voto=true': () => resp({ socios: [ANA], total: 1 }) });
    await abrir();
    await userEvent.click(await screen.findByLabelText('Com direito a voto'));
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Bruno Dias' })).not.toBeInTheDocument());
    expect(mock).toHaveBeenCalledWith('/api/socios?com_voto=true', expect.anything());
  });

  it('sem resultados mostra "Nenhum sócio encontrado."', async () => {
    simular({ 'GET /api/socios': () => resp({ socios: [], total: 0 }) });
    await abrir();
    expect(await screen.findByText('Nenhum sócio encontrado.')).toBeInTheDocument();
  });

  it('falha da API mostra a mensagem e "Tentar novamente"', async () => {
    simular({ 'GET /api/socios': () => resp({ estado: 'erro', mensagem: 'Falhou.' }, 500) });
    await abrir();
    expect(await screen.findByText('Falhou.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
  });

  it('Direção vê "Novo sócio"', async () => {
    simular();
    await abrir();
    expect(await screen.findByRole('link', { name: 'Novo sócio' })).toBeInTheDocument();
  });

  it.each(['mesa_ag', 'colaborador'])('%s não vê "Novo sócio"', async (perfil) => {
    simular({}, perfil);
    await abrir();
    await screen.findByRole('link', { name: 'Ana Costa' });
    expect(screen.queryByRole('link', { name: 'Novo sócio' })).not.toBeInTheDocument();
  });
});

describe('B10 Sócios: ficha', () => {
  it('mostra a ficha e a quota paga com valor e data', async () => {
    simular();
    await abrir('/socios/s1');
    expect(await screen.findByRole('heading', { name: 'Ana Costa' })).toBeInTheDocument();
    expect(screen.getByText('15 mar 2024')).toBeInTheDocument();
    expect(screen.getByText('Mandato de 15 mar 2025 a 15 mar 2027')).toBeInTheDocument();
    expect(screen.getByText('Quota paga')).toBeInTheDocument();
    expect(screen.getByText(/10,00 € em 2 abr 2025/)).toBeInTheDocument();
  });

  it('mostra "Em atraso" quando a quota não está paga', async () => {
    simular();
    await abrir('/socios/s2');
    expect(await screen.findByText('Em atraso')).toBeInTheDocument();
    expect(screen.queryByText('Quota paga')).not.toBeInTheDocument();
  });

  it('sem mandato avisa que faltam as datas', async () => {
    simular({
      'GET /api/socios/s1': () =>
        resp({ socio: ANA, quota: { mandato: null, paga: false, valor: null, data_pagamento: null } }),
    });
    await abrir('/socios/s1');
    expect(await screen.findByText(/ainda não tem as datas do mandato/)).toBeInTheDocument();
    expect(screen.queryByText('Em atraso')).not.toBeInTheDocument();
  });

  it('Direção edita e vê os erros de campo da API', async () => {
    const mock = simular({
      'PUT /api/socios/s1': () =>
        resp({ estado: 'erro', codigo: 'dados_invalidos', mensagem: 'Dados inválidos.', campos: { email: 'Email inválido.' } }, 400),
    });
    await abrir('/socios/s1');
    await userEvent.click(await screen.findByRole('button', { name: 'Editar' }));
    const form = screen.getByRole('form', { name: 'Editar sócio' });
    await userEvent.click(within(form).getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByText('Email inválido.')).toBeInTheDocument();
    const put = mock.mock.calls.find(([, o]) => o?.method === 'PUT');
    expect(JSON.parse(put[1].body)).toMatchObject({ numero: 1, nome: 'Ana Costa', estado: 'ativo' });
  });

  it('Direção cria um sócio e segue para a ficha', async () => {
    simular({
      'POST /api/socios': () => resp({ socio: ANA }, 201),
    });
    await abrir('/socios/novo');
    await userEvent.type(await screen.findByLabelText('Número de sócio'), '1');
    await userEvent.type(screen.getByLabelText('Nome'), 'Ana Costa');
    await userEvent.type(screen.getByLabelText('Data de entrada'), '2024-03-15');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByRole('heading', { name: 'Ana Costa' })).toBeInTheDocument();
  });

  it('número repetido aparece no campo número', async () => {
    simular({
      'POST /api/socios': () =>
        resp({ estado: 'erro', codigo: 'numero_repetido', mensagem: 'Esse número já existe.' }, 409),
    });
    await abrir('/socios/novo');
    await userEvent.type(await screen.findByLabelText('Número de sócio'), '1');
    await userEvent.type(screen.getByLabelText('Nome'), 'Ana Costa');
    await userEvent.type(screen.getByLabelText('Data de entrada'), '2024-03-15');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByLabelText('Número de sócio')).toHaveAccessibleDescription('Esse número já existe.');
  });

  it.each(['mesa_ag', 'colaborador'])('%s só lê: sem botão Editar', async (perfil) => {
    simular({}, perfil);
    await abrir('/socios/s1');
    expect(await screen.findByRole('heading', { name: 'Ana Costa' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
  });

  it.each(['mesa_ag', 'colaborador'])('%s não abre /socios/novo', async (perfil) => {
    simular({}, perfil);
    await abrir('/socios/novo');
    expect(await screen.findByText('Não tem permissão para guardar sócios.')).toBeInTheDocument();
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
  });
});
