import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
function erro(status, codigo, mensagem) {
  return resp({ estado: 'erro', codigo, mensagem }, status);
}

const ASSOCIACAO = { id: 'a1', nome: 'Associação de Jovens do Sardoal', estado: 'experimental' };
const MENU_COM = [
  { chave: 'painel', rotulo: 'Painel', estado: 'ativo', acesso: 'total' },
  { chave: 'calendario', rotulo: 'Calendário', estado: 'ativo', acesso: 'total' },
];

function painel(perfil, menu) {
  return {
    associacao: ASSOCIACAO,
    utilizador: { id: 'u1', nome: 'Inês Martins', email: 'ines.martins@exemplo.pt' },
    perfis: [perfil],
    painel: perfil,
    painel_titulo: 'Painel',
    perfis_detalhe: [{ chave: perfil, rotulo: perfil }],
    menu,
  };
}

const EVENTO = {
  tipo: 'evento', id: 't1', titulo: 'Pedir licença de ruído', data: '2026-11-20', urgencia: 'urgente', dias: 8,
  evento_id: 'e1', evento_nome: 'Festa de Natal',
};
const DOCUMENTO = {
  tipo: 'documento', id: 'p1', titulo: 'Entregar o RCBE', data: '2026-11-25', urgencia: 'proximo', dias: 13,
  documento_id: 'd1', documento_titulo: 'Ata de outubro', trecho_origem: 'O RCBE deve ser atualizado até 25 de novembro.',
  confirmado_por_nome: 'Rui Fernandes', confirmado_perfil: 'mesa_ag', confirmado_perfil_rotulo: 'Mesa da AG',
};
const ATRASADO = { ...EVENTO, id: 't2', titulo: 'Reservar o salão', data: '2026-11-05', urgencia: 'atrasado', dias: -7 };
const DISTANTE = { ...EVENTO, id: 't3', titulo: 'Fechar contas', data: '2026-11-30', urgencia: 'distante', dias: 18 };

function simular(rotas = {}) {
  const base = {
    'GET /api/eu': () => resp({ id: 'u1', nome: 'Inês Martins', associacoes: [ASSOCIACAO] }),
    'GET /api/painel': () => resp(painel('direcao', MENU_COM)),
    ...rotas,
  };
  const mock = vi.fn(async (url, opcoes = {}) => {
    const caminho = url.startsWith('/api/calendario') ? '/api/calendario' : url;
    const chave = `${opcoes.method ?? 'GET'} ${caminho}`;
    if (!base[chave]) throw new Error(`pedido inesperado ${chave}`);
    return base[chave](opcoes);
  });
  vi.stubGlobal('fetch', mock);
  return mock;
}

function abrir() {
  render(
    <MemoryRouter initialEntries={['/calendario']}>
      <App />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 12, 10, 0, 0));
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
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const calendario = (itens) => () => resp({ hoje: '2026-11-12', itens });

describe('B4 Calendário', () => {
  it('pede só o intervalo visível e mostra os prazos com o texto da urgência', async () => {
    const mock = simular({ 'GET /api/calendario': calendario([ATRASADO, EVENTO, DOCUMENTO, DISTANTE]) });
    abrir();
    expect(await screen.findByText('Pedir licença de ruído')).toBeInTheDocument();
    expect(screen.getByText('Atrasado · há 7 dias')).toBeInTheDocument();
    expect(screen.getByText('Urgente · em 8 dias')).toBeInTheDocument();
    expect(screen.getByText('Próximo · em 13 dias')).toBeInTheDocument();
    expect(screen.getByText('Distante · em 18 dias')).toBeInTheDocument();
    const url = mock.mock.calls.map((c) => c[0]).find((u) => u.startsWith('/api/calendario'));
    expect(url).toBe('/api/calendario?de=2026-10-26&ate=2026-12-06');
    expect(screen.getByRole('heading', { level: 2, name: 'Novembro de 2026' })).toBeInTheDocument();
  });

  it('abre o evento ao clicar num prazo de evento', async () => {
    simular({
      'GET /api/calendario': calendario([EVENTO]),
      'GET /api/eventos/e1': () => resp({ evento: { id: 'e1', nome: 'Festa de Natal' }, tarefas: [] }),
    });
    abrir();
    await userEvent.click(await screen.findByRole('button', { name: /Pedir licença de ruído/ }));
    await waitFor(() => expect(screen.queryByText('Calendário', { selector: 'h1' })).not.toBeInTheDocument());
  });

  it('mostra o trecho de origem e quem confirmou ao clicar num prazo de documento', async () => {
    simular({ 'GET /api/calendario': calendario([DOCUMENTO]) });
    abrir();
    await userEvent.click(await screen.findByRole('button', { name: /Entregar o RCBE/ }));
    const dialogo = screen.getByRole('dialog');
    expect(within(dialogo).getByText('O RCBE deve ser atualizado até 25 de novembro.')).toBeInTheDocument();
    expect(within(dialogo).getByText('Confirmado por Rui Fernandes (Mesa da AG)')).toBeInTheDocument();
    expect(within(dialogo).getByText('Ata de outubro')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('mostra o estado vazio e o erro com tentar novamente', async () => {
    simular({ 'GET /api/calendario': calendario([]) });
    abrir();
    expect(await screen.findByText('Sem prazos neste mês.')).toBeInTheDocument();
  });

  it('mostra o erro e volta a pedir', async () => {
    let n = 0;
    simular({
      'GET /api/calendario': () => (n++ === 0 ? erro(503, 'indisponivel', 'Serviço em baixo.') : resp({ hoje: '2026-11-12', itens: [EVENTO] })),
    });
    abrir();
    expect(await screen.findByRole('alert')).toHaveTextContent('Serviço em baixo.');
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByText('Pedir licença de ruído')).toBeInTheDocument();
  });
});
