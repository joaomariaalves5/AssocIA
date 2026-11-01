import { render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({}));
vi.mock('./supabase.js', () => ({ supabase: { auth } }));

import App from './App.jsx';

const ASSOCIACAO = { id: 'a1', nome: 'Associação de Jovens do Sardoal', estado: 'ativa' };
const EU = { id: 'u1', email: 'ines@exemplo.pt', nome: 'Inês Martins', associacoes: [ASSOCIACAO] };
const MENU = [{ chave: 'painel', rotulo: 'Painel', estado: 'ativo', acesso: 'total' }];

const resposta = (corpo, status = 200) => ({ ok: status < 400, status, json: async () => corpo });
const TITULOS = { direcao: 'Painel da Direção', mesa_ag: 'Painel da Mesa da AG', colaborador: 'Painel do Colaborador' };

const EVENTOS = {
  hoje: '2026-11-01',
  proximos_eventos: [
    { id: 'e1', nome: 'Festa de Outono', local: 'Salão', inicio: '2026-11-14', fim: '2026-11-14', total_tarefas: 5, tarefas_tratadas: 2 },
    { id: 'e2', nome: 'Magusto', local: 'Praça', inicio: '2026-11-20', fim: '2026-11-21', total_tarefas: 4, tarefas_tratadas: 0 },
  ],
  tarefas_urgentes: [
    { id: 't1', evento: { id: 'e1', nome: 'Festa de Outono' }, entidade: 'Câmara', tarefa: 'Pedir licença de ruído', prazo: '2026-10-29', dias: -3, nivel: 'atrasado' },
  ],
  proximos_prazos: [
    { id: 't2', evento: { id: 'e2', nome: 'Magusto' }, entidade: 'SPA', tarefa: 'Declarar música', prazo: '2026-11-12', dias: 11, nivel: 'urgente' },
    { id: 't3', evento: { id: 'e2', nome: 'Magusto' }, entidade: 'AT', tarefa: 'Comunicar venda', prazo: '2026-11-20', dias: 0, nivel: 'proximo' },
  ],
  contadores: {
    tarefas_por_tratar: 7,
    eventos_com_tarefas_por_tratar: 2,
    tarefas_atrasadas: 1,
    prazos_30_dias: 3,
    prazos_menos_15_dias: 2,
  },
};

function simular(tipo, eventos) {
  const f = vi.fn(async (url) => {
    if (url === '/api/eu') return resposta(EU);
    if (url === '/api/painel') {
      return resposta({
        perfis_detalhe: [{ chave: tipo, rotulo: tipo }],
        painel_titulo: TITULOS[tipo],
        associacao: ASSOCIACAO,
        utilizador: EU,
        perfis: [tipo],
        painel: tipo,
        menu: MENU,
      });
    }
    if (url === '/api/painel/eventos') return eventos();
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

beforeEach(() => {
  auth.getSession = vi.fn(async () => ({ data: { session: { access_token: 't', user: { id: 'u1' } } } }));
  auth.onAuthStateChange = vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } }));
  auth.signOut = vi.fn(async () => ({ error: null }));
});
afterEach(() => vi.unstubAllGlobals());

describe('painel de eventos', () => {
  it.each(['direcao', 'colaborador'])('%s mostra contadores, prazos, urgentes e eventos', async (tipo) => {
    simular(tipo, () => resposta(EVENTOS));
    await abrir();
    const prazos = await screen.findByRole('region', { name: 'Próximos prazos' });
    expect(within(prazos).getByText('12 nov')).toBeInTheDocument();
    expect(within(prazos).getByText('Magusto · SPA')).toBeInTheDocument();
    expect(within(prazos).getByText('11 dias')).toBeInTheDocument();
    expect(within(prazos).getByText('Hoje')).toBeInTheDocument();
    const urgentes = screen.getByRole('region', { name: 'Tarefas urgentes' });
    const atrasada = within(urgentes).getByText('Atrasada há 3 dias');
    expect(atrasada).toHaveClass('text-perigo');
    expect(screen.getByText('Em 2 eventos')).toBeInTheDocument();
    expect(screen.getByText('2 com menos de 15 dias')).toBeInTheDocument();
    expect(screen.getByText('2 de 5 tratadas')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: /Festa de Outono/ })).toHaveAttribute('aria-valuenow', '2');
    expect(screen.getByRole('list', { name: 'Outros eventos' })).toHaveTextContent('Magusto');
  });

  it('ligações levam ao checklist do evento', async () => {
    simular('direcao', () => resposta(EVENTOS));
    await abrir();
    const link = await screen.findByRole('link', { name: /Abrir checklist de Festa de Outono/ });
    expect(link).toHaveAttribute('href', '/eventos/e1');
    const prazos = screen.getByRole('region', { name: 'Próximos prazos' });
    expect(within(prazos).getAllByRole('link')[0]).toHaveAttribute('href', '/eventos/e2');
  });

  it('Mesa da AG não mostra eventos nem chama o endpoint', async () => {
    const f = simular('mesa_ag', () => resposta(EVENTOS));
    await abrir();
    await screen.findByRole('heading', { name: 'Painel da Mesa da AG' });
    expect(screen.queryByText('Próximos prazos')).not.toBeInTheDocument();
    expect(f.mock.calls.some(([url]) => url === '/api/painel/eventos')).toBe(false);
  });

  it('estado vazio', async () => {
    simular('direcao', () =>
      resposta({ proximos_eventos: [], tarefas_urgentes: [], proximos_prazos: [], contadores: {} }),
    );
    await abrir();
    expect(await screen.findByText('Sem eventos próximos.')).toBeInTheDocument();
  });

  it('erro mostra a mensagem e permite tentar novamente', async () => {
    simular('direcao', () => resposta({ estado: 'erro', mensagem: 'Base de dados em manutenção.' }, 503));
    await abrir();
    expect(await screen.findByRole('alert')).toHaveTextContent('Base de dados em manutenção.');
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
    expect(auth.signOut).not.toHaveBeenCalled();
  });
});
