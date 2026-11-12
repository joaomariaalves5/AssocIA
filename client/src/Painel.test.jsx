import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({ sessao: null }));
const auth = vi.hoisted(() => ({}));

vi.mock('./supabase.js', () => ({ supabase: { auth } }));

import App from './App.jsx';

const SESSAO = { access_token: 'token-ficticio', user: { id: 'u1', email: 'ines.martins@exemplo.pt' } };
const ASSOCIACAO = {
  id: 'a1',
  nome: 'Associação de Jovens do Sardoal',
  estado: 'experimental',
  fim_experimental: '2026-11-30',
};
const EU = { id: 'u1', email: 'ines.martins@exemplo.pt', nome: 'Inês Martins', associacoes: [ASSOCIACAO] };

const item = (chave, rotulo, extra = {}) => ({ chave, rotulo, estado: 'ativo', acesso: 'total', ...extra });
const MENU_DIRECAO = [
  item('painel', 'Painel'),
  item('calendario', 'Calendário'),
  item('documentos', 'Documentos'),
  item('eventos', 'Eventos e licenças'),
  item('socios', 'Sócios e quotas'),
  item('tesouraria', 'Tesouraria', { estado: 'em_breve' }),
  item('burocracias', 'Burocracias'),
  item('assistente', 'Assistente', { estado: 'em_breve' }),
  item('utilizadores', 'Utilizadores e perfis'),
  item('definicoes', 'Definições'),
];
const MENU_MESA = [
  item('painel', 'Painel'),
  item('calendario', 'Calendário'),
  item('documentos', 'Documentos'),
  item('ag', 'Assembleia Geral'),
  item('socios', 'Sócios', { acesso: 'leitura' }),
  item('burocracias', 'Burocracias', { acesso: 'leitura' }),
];
const MENU_COLAB = [
  item('painel', 'Painel'),
  item('calendario', 'Calendário'),
  item('eventos', 'Eventos e licenças'),
  item('socios', 'Sócios', { acesso: 'leitura' }),
];

function resposta(corpo, status = 200) {
  return { ok: status < 400, status, json: async () => corpo };
}
const ROTULOS = { direcao: 'Direção', mesa_ag: 'Mesa da AG', colaborador: 'Colaborador' };
const TITULOS = {
  direcao: 'Painel da Direção',
  mesa_ag: 'Painel da Mesa da AG',
  colaborador: 'Painel do Colaborador',
};
function painel(perfis, principal, menu, utilizador = 'Inês Martins', extra = {}) {
  return resposta({
    perfis_detalhe: perfis.map((chave) => ({ chave, rotulo: ROTULOS[chave] })),
    painel_titulo: TITULOS[principal],
    associacao: ASSOCIACAO,
    utilizador: { id: 'u1', nome: utilizador, email: 'ines.martins@exemplo.pt' },
    perfis,
    painel: principal,
    menu,
    ...extra,
  });
}

function simular(respostaPainel) {
  const f = vi.fn(async (url) => {
    if (url === '/api/eu') return resposta(EU);
    if (url === '/api/painel') return respostaPainel;
    if (url === '/api/painel/eventos') {
      return resposta({ proximos_eventos: [], tarefas_urgentes: [], proximos_prazos: [], contadores: {} });
    }
    throw new Error(`pedido inesperado ${url}`);
  });
  vi.stubGlobal('fetch', f);
  return f;
}

async function abrir(caminho = '/') {
  render(
    <MemoryRouter initialEntries={[caminho]}>
      <App />
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.queryByText('A carregar…')).not.toBeInTheDocument());
}

beforeEach(() => {
  estado.sessao = SESSAO;
  auth.getSession = vi.fn(async () => ({ data: { session: estado.sessao } }));
  auth.onAuthStateChange = vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } }));
  auth.signOut = vi.fn(async () => ({ error: null }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('menu', () => {
  it('Direção: 10 itens, Tesouraria e Assistente em breve e sem ligação', async () => {
    simular(painel(['direcao'], 'direcao', MENU_DIRECAO));
    await abrir();
    const nav = await screen.findByRole('navigation', { name: 'Menu principal' });
    expect(within(nav).getAllByRole('link')).toHaveLength(8);
    expect(within(nav).getByText('Tesouraria').closest('a')).toBeNull();
    expect(within(nav).getByText('Assistente').closest('a')).toBeNull();
    expect(nav.querySelector('[aria-disabled]')).toBeNull();
    expect(within(nav).getAllByText('(em breve)')).toHaveLength(2);
    expect(within(nav).queryByRole('link', { name: 'Tesouraria' })).not.toBeInTheDocument();
    expect(within(nav).getAllByText('breve')).toHaveLength(2);
    expect(within(nav).getByRole('link', { name: 'Painel' })).toHaveAttribute('href', '/');
    expect(within(nav).getByRole('link', { name: 'Eventos e licenças' })).toHaveAttribute('href', '/eventos');
  });

  it('Mesa da AG mostra o menu da API', async () => {
    simular(painel(['mesa_ag'], 'mesa_ag', MENU_MESA));
    await abrir();
    const nav = await screen.findByRole('navigation', { name: 'Menu principal' });
    expect(within(nav).getAllByRole('link')).toHaveLength(6);
    expect(within(nav).getByRole('link', { name: 'Assembleia Geral' })).toBeInTheDocument();
    expect(within(nav).queryByText('Tesouraria')).not.toBeInTheDocument();
  });

  it('Colaborador tem 4 itens', async () => {
    simular(painel(['colaborador'], 'colaborador', MENU_COLAB));
    await abrir();
    const nav = await screen.findByRole('navigation', { name: 'Menu principal' });
    expect(within(nav).getAllByRole('link')).toHaveLength(4);
  });

  it('união de perfis mostra os itens vindos da API', async () => {
    const uniao = [
      ...MENU_MESA.slice(0, 4),
      item('eventos', 'Eventos e licenças'),
      item('socios', 'Sócios', { acesso: 'leitura' }),
      item('burocracias', 'Burocracias', { acesso: 'leitura' }),
    ];
    simular(painel(['mesa_ag', 'colaborador'], 'mesa_ag', uniao));
    await abrir();
    const nav = await screen.findByRole('navigation', { name: 'Menu principal' });
    expect(within(nav).getAllByRole('link')).toHaveLength(7);
    expect(await screen.findByRole('heading', { name: 'Painel da Mesa da AG' })).toBeInTheDocument();
    const main = screen.getByRole('main');
    expect(within(main).getByText('Mesa da AG')).toBeInTheDocument();
    expect(within(main).getByText('Colaborador')).toBeInTheDocument();
  });

  it('item de leitura tem o texto para leitores de ecrã', async () => {
    simular(painel(['mesa_ag'], 'mesa_ag', MENU_MESA));
    await abrir();
    const nav = await screen.findByRole('navigation', { name: 'Menu principal' });
    expect(within(nav).getByRole('link', { name: 'Sócios (só leitura)' })).toBeInTheDocument();
  });

  it('menu móvel abre e fecha', async () => {
    simular(painel(['direcao'], 'direcao', MENU_DIRECAO));
    await abrir();
    expect(screen.queryByRole('navigation', { name: 'Menu' })).not.toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Menu' }));
    const movel = screen.getByRole('navigation', { name: 'Menu' });
    await userEvent.click(within(movel).getByRole('link', { name: 'Calendário' }));
    expect(screen.queryByRole('navigation', { name: 'Menu' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByRole('navigation', { name: 'Menu' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.queryByRole('navigation', { name: 'Menu' })).not.toBeInTheDocument();
  });

  it('menu móvel mostra "(só leitura)" visível; o lateral só tem texto para leitores de ecrã', async () => {
    simular(painel(['mesa_ag'], 'mesa_ag', MENU_MESA));
    await abrir();
    await userEvent.click(await screen.findByRole('button', { name: 'Menu' }));
    const movel = screen.getByRole('navigation', { name: 'Menu' });
    const visivel = within(movel).getAllByText('(só leitura)');
    expect(visivel).toHaveLength(2);
    expect(visivel[0]).not.toHaveClass('sr-only');
    const lateral = screen.getByRole('navigation', { name: 'Menu principal' });
    expect(within(lateral).getAllByText(/\(só leitura\)/)[0]).toHaveClass('sr-only');
  });

  it('menu móvel existe sempre, foca o primeiro item ao abrir e fecha com Escape', async () => {
    simular(painel(['direcao'], 'direcao', MENU_DIRECAO));
    await abrir();
    const botao = await screen.findByRole('button', { name: 'Menu' });
    const nav = document.getElementById('menu-movel');
    expect(botao).toHaveAttribute('aria-controls', 'menu-movel');
    expect(nav).toHaveAttribute('hidden');
    await userEvent.click(botao);
    expect(nav).not.toHaveAttribute('hidden');
    expect(within(nav).getByRole('link', { name: 'Painel' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(nav).toHaveAttribute('hidden');
    expect(botao).toHaveFocus();
  });

  it('o botão Sair termina a sessão', async () => {
    simular(painel(['direcao'], 'direcao', MENU_DIRECAO));
    await abrir();
    await userEvent.click(await screen.findByRole('button', { name: 'Sair' }));
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});

describe('painel', () => {
  it('mostra associação, utilizador, perfis e período experimental', async () => {
    simular(painel(['direcao', 'colaborador'], 'direcao', MENU_DIRECAO));
    await abrir();
    expect(await screen.findByRole('heading', { name: 'Painel da Direção' })).toBeInTheDocument();
    const main = screen.getByRole('main');
    expect(within(main).getByText('Associação: Associação de Jovens do Sardoal')).toBeInTheDocument();
    expect(within(main).getByText('Inês Martins')).toBeInTheDocument();
    expect(within(main).getByText('ines.martins@exemplo.pt')).toBeInTheDocument();
    expect(within(main).getByText('Direção')).toBeInTheDocument();
    expect(within(main).getByText('Colaborador')).toBeInTheDocument();
    expect(within(main).getByText('Período experimental até 30 nov 2026')).toBeInTheDocument();
  });

  it('rótulos e título vêm da API', async () => {
    simular(
      painel(['direcao'], 'direcao', MENU_DIRECAO, 'Inês Martins', {
        perfis_detalhe: [{ chave: 'direcao', rotulo: 'Órgão Diretivo' }],
        painel_titulo: 'Painel do Órgão Diretivo',
      }),
    );
    await abrir();
    expect(await screen.findByRole('heading', { name: 'Painel do Órgão Diretivo' })).toBeInTheDocument();
    expect(within(screen.getByRole('main')).getByText('Órgão Diretivo')).toBeInTheDocument();
    expect(screen.queryByText('Direção', { selector: 'li' })).not.toBeInTheDocument();
  });

  it.each([
    ['mesa_ag', 'Painel da Mesa da AG'],
    ['colaborador', 'Painel do Colaborador'],
  ])('painel %s mostra o título certo', async (tipo, titulo) => {
    simular(painel([tipo], tipo, MENU_COLAB, 'Rui Fernandes'));
    await abrir();
    expect(await screen.findByRole('heading', { name: titulo })).toBeInTheDocument();
  });

  it('envia X-Associacao-Id e o token em /api/painel', async () => {
    const f = simular(painel(['direcao'], 'direcao', MENU_DIRECAO));
    await abrir();
    await screen.findByRole('heading', { name: 'Painel da Direção' });
    const chamada = f.mock.calls.find(([url]) => url === '/api/painel');
    expect(chamada[1].headers.get('X-Associacao-Id')).toBe('a1');
    expect(chamada[1].headers.get('Authorization')).toBe('Bearer token-ficticio');
  });
});

describe('páginas provisórias', () => {
  it('item com acesso mostra o título e o texto provisório', async () => {
    simular(painel(['direcao'], 'direcao', MENU_DIRECAO));
    await abrir('/burocracias');
    expect(await screen.findByRole('heading', { name: 'Burocracias' })).toBeInTheDocument();
    expect(screen.getByText('Este ecrã chega numa próxima história.')).toBeInTheDocument();
  });

  it('URL fora do menu mostra "Não tem acesso a este ecrã."', async () => {
    simular(painel(['colaborador'], 'colaborador', MENU_COLAB));
    await abrir('/utilizadores');
    expect(await screen.findByText('Não tem acesso a este ecrã.')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Menu principal' })).toBeInTheDocument();
  });

  it('/tesouraria mostra "ainda não está disponível"', async () => {
    simular(painel(['direcao'], 'direcao', MENU_DIRECAO));
    await abrir('/tesouraria');
    expect(await screen.findByText('Este ecrã ainda não está disponível.')).toBeInTheDocument();
  });

  it('rota desconhecida vai para o painel', async () => {
    simular(painel(['direcao'], 'direcao', MENU_DIRECAO));
    await abrir('/xpto');
    expect(await screen.findByRole('heading', { name: 'Painel da Direção' })).toBeInTheDocument();
  });
});

describe('erros de /api/painel', () => {
  it.each([
    [403, 'Não tem permissão para esta ação.'],
    [503, 'Base de dados em manutenção.'],
    [429, 'Demasiados pedidos ao servidor.'],
  ])('%i mostra a mensagem sem terminar a sessão', async (status, mensagem) => {
    simular(resposta({ estado: 'erro', mensagem }, status));
    await abrir();
    expect(await screen.findByRole('alert')).toHaveTextContent(mensagem);
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it('401 termina a sessão', async () => {
    simular(resposta({ estado: 'erro', mensagem: 'Sem sessão.' }, 401));
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );
    await waitFor(() => expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' }));
  });
});
