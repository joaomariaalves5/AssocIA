import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({}));
vi.mock('./supabase.js', () => ({ supabase: { auth } }));

import App from './App.jsx';

const ASSOCIACAO = { id: 'a1', nome: 'Associação de Jovens do Sardoal', estado: 'ativa' };
const EU = { id: 'u1', email: 'ines@exemplo.pt', nome: 'Inês Martins', associacoes: [ASSOCIACAO] };
const MENU = [
  { chave: 'painel', rotulo: 'Painel', estado: 'ativo', acesso: 'total' },
  { chave: 'calendario', rotulo: 'Calendário', estado: 'ativo', acesso: 'total' },
];

const resposta = (corpo, status = 200) => ({ ok: status < 400, status, json: async () => corpo });
const TITULOS = { direcao: 'Painel da Direção', mesa_ag: 'Painel da Mesa da AG', colaborador: 'Painel do Colaborador' };

// O id "1" repete-se de propósito: os ids só são únicos por tipo.
const ATRASADA = {
  tipo: 'evento', id: '1', titulo: 'Pedir licença de ruído', data: '2026-10-29', dias: -3, urgencia: 'atrasado',
  evento: { id: 'e1', nome: 'Festa de Outono' }, entidade: 'Câmara',
};
const MANUAL = { tipo: 'manual', id: '1', titulo: 'Convocar a assembleia', data: '2026-11-01', dias: 0, urgencia: 'urgente', area: 'ag' };
const TAREFA = {
  tipo: 'evento', id: '2', titulo: 'Declarar música', data: '2026-11-20', dias: 19, urgencia: 'proximo',
  evento: { id: 'e2', nome: 'Magusto' }, entidade: null,
};

const RESUMO = {
  hoje: '2026-11-01',
  proximos_eventos: [
    { id: 'e1', nome: 'Festa de Outono', local: 'Salão', inicio: '2026-11-14', fim: '2026-11-14', total_tarefas: 5, tarefas_tratadas: 2 },
    { id: 'e2', nome: 'Magusto', local: 'Praça', inicio: '2026-11-20', fim: '2026-11-21', total_tarefas: 4, tarefas_tratadas: 0 },
  ],
  tarefas_urgentes: [ATRASADA],
  proximos_prazos: [ATRASADA, MANUAL, TAREFA],
  contadores: {
    tarefas_por_tratar: 7,
    eventos_com_tarefas_por_tratar: 2,
    tarefas_atrasadas: 1,
    prazos_30_dias: 3,
    prazos_menos_15_dias: 2,
  },
};

const VAZIO = {
  hoje: '2026-11-01',
  proximos_eventos: [],
  tarefas_urgentes: [],
  proximos_prazos: [],
  contadores: {
    tarefas_por_tratar: 0,
    eventos_com_tarefas_por_tratar: 0,
    tarefas_atrasadas: 0,
    prazos_30_dias: 0,
    prazos_menos_15_dias: 0,
  },
};

// O resumo que a API devolve à Mesa da AG: sem eventos nem tarefas.
const RESUMO_AG = {
  ...VAZIO,
  proximos_prazos: [MANUAL],
  contadores: { ...VAZIO.contadores, prazos_30_dias: 4, prazos_menos_15_dias: 1 },
};

function simular(perfis, resumo) {
  const f = vi.fn(async (url) => {
    if (url === '/api/eu') return resposta(EU);
    if (url === '/api/painel') {
      return resposta({
        perfis_detalhe: perfis.map((chave) => ({ chave, rotulo: chave })),
        painel_titulo: TITULOS[perfis[0]],
        associacao: ASSOCIACAO,
        utilizador: EU,
        perfis,
        painel: perfis[0],
        menu: MENU,
      });
    }
    if (url === '/api/painel/resumo') return resumo();
    if (url.startsWith('/api/calendario')) return resposta({ hoje: '2026-11-01', itens: [] });
    throw new Error(`pedido inesperado ${url}`);
  });
  vi.stubGlobal('fetch', f);
  return f;
}

async function abrir() {
  render(
    <MemoryRouter initialEntries={['/']}>
      <App />
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.queryByText('A carregar…')).not.toBeInTheDocument());
}

const pedidosPainel = (f) => f.mock.calls.map(([url]) => url).filter((url) => url.startsWith('/api/painel/'));
const regiao = (name) => screen.findByRole('region', { name });
const cartao = (titulo) => screen.getByText(titulo).parentElement;

beforeEach(() => {
  auth.getSession = vi.fn(async () => ({ data: { session: { access_token: 't', user: { id: 'u1' } } } }));
  auth.onAuthStateChange = vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } }));
  auth.signOut = vi.fn(async () => ({ error: null }));
});
afterEach(() => vi.unstubAllGlobals());

describe('B1 e B3', () => {
  it.each(['direcao', 'colaborador'])('%s mostra contadores, urgentes e eventos com um só pedido', async (perfil) => {
    const f = simular([perfil], () => resposta(RESUMO));
    await abrir();
    const urgentes = await regiao('Tarefas urgentes');
    expect(within(urgentes).getAllByRole('link')).toHaveLength(1);
    expect(within(urgentes).getByText('Festa de Outono · Câmara')).toBeInTheDocument();
    expect(within(urgentes).getByText('Atrasado · há 3 dias')).toHaveClass('text-perigo');
    expect(cartao('Tarefas por tratar')).toHaveTextContent('7Em 2 eventos');
    expect(cartao('Prazos nos próximos 30 dias')).toHaveTextContent('32 com menos de 15 dias');
    expect(cartao('Atrasadas')).toHaveTextContent('1');
    expect(screen.getByText('2 de 5 tratadas')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: /Festa de Outono/ })).toHaveAttribute('aria-valuenow', '2');
    expect(screen.getByRole('list', { name: 'Outros eventos' })).toHaveTextContent('Magusto');
    expect(pedidosPainel(f)).toEqual(['/api/painel/resumo']);
  });

  it('a lista junta tarefas e prazos à mão pela ordem do servidor, com origem, dias e urgência', async () => {
    simular(['direcao'], () => resposta(RESUMO));
    await abrir();
    const linhas = within(await regiao('Próximos prazos')).getAllByRole('listitem');
    expect(linhas).toHaveLength(3);
    expect(linhas[0]).toHaveTextContent('29 outPedir licença de ruídoFesta de Outono · CâmaraAtrasado · há 3 dias');
    expect(linhas[1]).toHaveTextContent('1 novConvocar a assembleiaInserido à mão · Área: AGUrgente · hoje');
    expect(linhas[2]).toHaveTextContent('20 novDeclarar músicaMagustoPróximo · em 19 dias');
  });

  it('cada linha abre o evento ou o prazo no calendário', async () => {
    simular(['direcao'], () => resposta(RESUMO));
    await abrir();
    const prazos = await regiao('Próximos prazos');
    expect(within(prazos).getByRole('link', { name: /Pedir licença de ruído/ })).toHaveAttribute('href', '/eventos/e1');
    expect(within(prazos).getByRole('link', { name: /Convocar a assembleia/ })).toHaveAttribute(
      'href',
      '/calendario?data=2026-11-01&prazo=1',
    );
    expect(within(prazos).getByRole('link', { name: 'Ver calendário' })).toHaveAttribute('href', '/calendario');
    expect(screen.getByRole('link', { name: /Abrir checklist de Festa de Outono/ })).toHaveAttribute('href', '/eventos/e1');
  });

  it('a ligação de um prazo à mão leva ao dia dele no calendário', async () => {
    const f = simular(['direcao'], () => resposta(RESUMO));
    await abrir();
    await userEvent.click(await screen.findByRole('link', { name: /Convocar a assembleia/ }));
    expect(await screen.findByRole('heading', { name: 'Prazos de 1 nov' })).toBeInTheDocument();
    expect(f.mock.calls.some(([url]) => url === '/api/calendario?de=2026-10-26&ate=2026-12-06')).toBe(true);
  });

  it.each(['direcao', 'colaborador'])('%s sem eventos mas com prazos à mão vê a lista', async (perfil) => {
    simular([perfil], () => resposta({ ...VAZIO, proximos_prazos: [MANUAL] }));
    await abrir();
    expect(within(await regiao('Próximos prazos')).getByText('Convocar a assembleia')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Tarefas urgentes' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Eventos' })).toHaveTextContent('Sem eventos próximos.');
  });

  it('estado vazio', async () => {
    simular(['direcao'], () => resposta(VAZIO));
    await abrir();
    expect(await screen.findByText('Sem eventos próximos.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Próximos prazos' })).not.toBeInTheDocument();
  });

  it.each(['direcao', 'colaborador'])('%s com tarefas por tratar fora das listas vê o contador', async (perfil) => {
    const contadores = { ...VAZIO.contadores, tarefas_por_tratar: 2, eventos_com_tarefas_por_tratar: 1 };
    simular([perfil], () => resposta({ ...VAZIO, contadores }));
    await abrir();
    expect(await screen.findByText('Sem prazos próximos.')).toBeInTheDocument();
    expect(cartao('Tarefas por tratar')).toHaveTextContent('2Em 1 evento');
    expect(cartao('Tarefas por tratar')).not.toHaveTextContent('eventos');
  });
});

describe('sem perfil', () => {
  it('não pede o resumo nem mostra erro', async () => {
    const f = simular([], () => resposta({ estado: 'erro', mensagem: 'Sem permissão.' }, 403));
    await abrir();
    expect(await screen.findByText('Associação: Associação de Jovens do Sardoal')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(pedidosPainel(f)).toEqual([]);
  });
});

describe('B2 Mesa da AG', () => {
  it('mostra os contadores e os próximos prazos da AG, sem blocos de eventos', async () => {
    const f = simular(['mesa_ag'], () => resposta(RESUMO_AG));
    await abrir();
    const prazos = await regiao('Próximos prazos da AG');
    expect(within(prazos).getByText('Inserido à mão · Área: AG')).toBeInTheDocument();
    expect(within(prazos).getByRole('link', { name: 'Ver calendário' })).toBeInTheDocument();
    expect(cartao('Prazos nos próximos 30 dias')).toHaveTextContent('4');
    expect(cartao('Com menos de 15 dias')).toHaveTextContent('1');
    expect(screen.queryByText('Tarefas por tratar')).not.toBeInTheDocument();
    expect(screen.queryByText('Atrasadas')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /Eventos|Próximo evento|Tarefas urgentes/ })).not.toBeInTheDocument();
    expect(pedidosPainel(f)).toEqual(['/api/painel/resumo']);
  });

  it('sem prazos mostra os contadores a zero', async () => {
    simular(['mesa_ag'], () => resposta(VAZIO));
    await abrir();
    expect(await screen.findByText('Sem prazos próximos.')).toBeInTheDocument();
    expect(cartao('Prazos nos próximos 30 dias')).toHaveTextContent('0');
    expect(cartao('Com menos de 15 dias')).toHaveTextContent('0');
    expect(screen.queryByText('Sem eventos próximos.')).not.toBeInTheDocument();
  });
});

describe('vários perfis', () => {
  it.each([
    [['mesa_ag', 'colaborador']],
    [['direcao', 'mesa_ag']],
  ])('%s veem a união, com um só pedido', async (perfis) => {
    const f = simular(perfis, () => resposta(RESUMO));
    await abrir();
    const prazos = await regiao('Próximos prazos');
    expect(within(prazos).getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByText('Tarefas por tratar')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Próximo evento' })).toBeInTheDocument();
    expect(screen.queryByText('Próximos prazos da AG')).not.toBeInTheDocument();
    expect(pedidosPainel(f)).toEqual(['/api/painel/resumo']);
  });
});

describe('carregamento e erro', () => {
  it('indica que está a carregar', async () => {
    simular(['mesa_ag'], () => new Promise(() => {}));
    await abrir();
    expect(await screen.findByText('A carregar o painel…')).toBeInTheDocument();
  });

  it.each(['direcao', 'mesa_ag', 'colaborador'])('%s: erro mostra a mensagem e permite tentar novamente', async (perfil) => {
    let n = 0;
    const f = simular([perfil], () =>
      n++ === 0 ? resposta({ estado: 'erro', mensagem: 'Base de dados em manutenção.' }, 503) : resposta(RESUMO),
    );
    await abrir();
    expect(await screen.findByRole('alert')).toHaveTextContent('Base de dados em manutenção.');
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByText('Convocar a assembleia')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(pedidosPainel(f)).toHaveLength(2);
    expect(auth.signOut).not.toHaveBeenCalled();
  });
});
