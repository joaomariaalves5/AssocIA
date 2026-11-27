import { render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({ sessao: null }));
const auth = vi.hoisted(() => ({}));

vi.mock('./supabase.js', () => ({ supabase: { auth } }));

import App from './App.jsx';

const SESSAO = { access_token: 'token-ficticio', user: { id: 'u1', email: 'ines.martins@exemplo.pt' } };

function resp(corpo, status = 200) {
  return { ok: status < 400, status, json: async () => corpo };
}

const ASSOCIACAO = { id: 'a1', nome: 'Associação de Jovens do Sardoal', estado: 'experimental' };
const item = (chave, rotulo, estadoItem = 'ativo') => ({ chave, rotulo, estado: estadoItem, acesso: 'total' });
const FORA = [
  ['documentos', 'Documentos'],
  ['tesouraria', 'Tesouraria'],
  ['burocracias', 'Burocracias'],
  ['assistente', 'Assistente'],
  ['definicoes', 'Definições'],
];
const MENU = [
  item('painel', 'Painel'),
  item('socios', 'Sócios e quotas'),
  ...FORA.map(([chave, rotulo]) => item(chave, rotulo, 'em_breve')),
];

const QUOTAS = {
  mandato_definido: true,
  mandato: { inicio: '2025-03-15', fim: '2027-03-15' },
  valor_quota: 10,
  pode_editar: true,
  total_em_atraso: 1,
  socios_em_atraso: [{ id: 's2', numero: 2, nome: 'Bruno Dias', ultimo_lembrete: null, tem_email: false }],
  lembrete_em_breve: true,
};

function simular({ menu = MENU, quotas = QUOTAS } = {}) {
  const rotas = {
    'GET /api/eu': () => resp({ id: 'u1', nome: 'Inês Martins', associacoes: [ASSOCIACAO] }),
    'GET /api/painel': () =>
      resp({
        associacao: ASSOCIACAO,
        utilizador: { id: 'u1', nome: 'Inês Martins', email: 'ines.martins@exemplo.pt' },
        perfis: ['direcao'],
        painel: 'direcao',
        painel_titulo: 'Painel da Direção',
        menu,
      }),
    'GET /api/quotas': () => resp(quotas),
  };
  const mock = vi.fn(async (url, opcoes = {}) => {
    const chave = `${opcoes.method ?? 'GET'} ${url}`;
    if (!rotas[chave]) throw new Error(`pedido inesperado ${chave}`);
    return rotas[chave]();
  });
  vi.stubGlobal('fetch', mock);
  return mock;
}

async function abrir(rota) {
  render(
    <MemoryRouter initialEntries={[rota]}>
      <App />
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.queryByText('A carregar…')).not.toBeInTheDocument());
}

const pediuDocumentos = (mock) => mock.mock.calls.some(([url]) => url.startsWith('/api/documentos'));

beforeEach(() => {
  estado.sessao = SESSAO;
  sessionStorage.clear();
  auth.getSession = vi.fn(async () => ({ data: { session: estado.sessao } }));
  auth.onAuthStateChange = vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } }));
  auth.signOut = vi.fn(async () => ({ error: null }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('modo de entrega: ecrãs fora da entrega', () => {
  it.each(FORA)('/%s aberto pelo endereço mostra que não está disponível', async (chave, rotulo) => {
    const mock = simular();
    await abrir(`/${chave}`);
    expect(await screen.findByRole('heading', { level: 1, name: rotulo })).toBeInTheDocument();
    expect(screen.getByText('Este ecrã ainda não está disponível.')).toBeInTheDocument();
    expect(pediuDocumentos(mock)).toBe(false);
  });

  it('o menu mostra os itens com "breve" e sem ligação', async () => {
    simular();
    await abrir('/documentos');
    const menu = await screen.findByRole('navigation', { name: 'Menu principal' });
    for (const [, rotulo] of FORA) {
      expect(within(menu).getByTitle(`${rotulo} (em breve)`)).toHaveTextContent('breve');
      expect(within(menu).queryByRole('link', { name: new RegExp(rotulo) })).not.toBeInTheDocument();
    }
  });

  it('perfil sem o item no menu mantém o aviso de falta de permissão em /documentos', async () => {
    const mock = simular({ menu: [item('painel', 'Painel')] });
    await abrir('/documentos');
    expect(await screen.findByText('Não tem permissão para ver os documentos.')).toBeInTheDocument();
    expect(pediuDocumentos(mock)).toBe(false);
  });
});

describe('modo de entrega: lembrete de quota (B11)', () => {
  it('mostra só o botão desativado com "breve"', async () => {
    simular();
    await abrir('/quotas');
    const botao = await screen.findByRole('button', { name: 'Enviar lembrete a Bruno Dias (em breve)' });
    expect(botao).toBeDisabled();
    expect(botao).toHaveTextContent('Enviar lembrete');
    expect(within(botao.parentElement).getByText('breve')).toBeInTheDocument();
    expect(screen.queryByText(/Ainda sem lembrete|Último lembrete/)).not.toBeInTheDocument();
    expect(screen.queryByText('Sem email na ficha.')).not.toBeInTheDocument();
  });

  it('sem permissão para editar não mostra o botão', async () => {
    simular({ quotas: { ...QUOTAS, pode_editar: false } });
    await abrir('/quotas');
    expect(await screen.findByRole('link', { name: 'Bruno Dias' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Enviar lembrete/ })).not.toBeInTheDocument();
  });
});
