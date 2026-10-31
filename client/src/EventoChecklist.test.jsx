import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({}));
vi.mock('./supabase.js', () => ({ supabase: { auth } }));

import App from './App.jsx';

const ASSOCIACAO = { id: 'a1', nome: 'Associação de Jovens do Sardoal', estado: 'experimental' };
const resp = (corpo, status = 200) => ({ ok: status < 400, status, json: async () => corpo });
const EVENTO = {
  id: 'e1', tipo: 'festa_musica', nome: 'Festa de Halloween', local: 'Mercado Municipal',
  concelho: { id: 'c1', nome: 'Sardoal', distrito: 'Santarém' },
  inicio: '2026-12-20', fim: '2026-12-20', hora_inicio: '22:00', hora_fim: '04:00',
  lotacao: 300, inclui: { musica_gravada: true },
};
const base = { fonte: 'Portaria X', data_verificacao: '2026-09-12', a_verificar: false, quem_perguntar: null,
  estado_enquadramento: 'confirmado', observacoes: null, tratada: false };
const TAREFAS = [
  { ...base, id: 't1', entidade: 'Câmara Municipal', tarefa: 'Licença de ruído', prazo: '2026-11-05', ordem: 1 },
  { ...base, id: 't2', entidade: 'SPA', tarefa: 'Declarar música', prazo: '2026-10-20', ordem: 2, a_verificar: true,
    estado_enquadramento: 'a_confirmar', quem_perguntar: 'Delegação da SPA' },
  { ...base, id: 't3', entidade: 'Câmara Municipal', tarefa: 'Pedido de espaço', prazo: '2026-11-01', ordem: 3,
    tratada: true, tratada_por: 'u9', tratada_por_nome: 'Marta Sousa', tratada_perfil: 'colaborador', tratada_em: '2026-09-25T10:00:00Z' },
];

function simular(detalhe, perfil = 'direcao', extra = {}) {
  const rotas = {
    'GET /api/eu': () => resp({ id: 'u1', nome: 'Inês', associacoes: [ASSOCIACAO] }),
    'GET /api/painel': () => resp({
      associacao: ASSOCIACAO, utilizador: { id: 'u1', nome: 'Inês', email: 'i@exemplo.pt' },
      perfis: [perfil], painel: perfil, painel_titulo: 'Painel', perfis_detalhe: [{ chave: perfil, rotulo: perfil }],
      menu: [{ chave: 'painel', rotulo: 'Painel', estado: 'ativo', acesso: 'total' },
        { chave: 'eventos', rotulo: 'Eventos', estado: 'ativo', acesso: 'total' }],
    }),
    'GET /api/eventos/opcoes': () => resp({ tipos: [{ valor: 'festa_musica', rotulo: 'Festa com música' }], chaves_inclui: [], concelhos: [] }),
    'GET /api/eventos/e1': detalhe,
    ...extra,
  };
  vi.stubGlobal('fetch', vi.fn(async (url, o = {}) => {
    const f = rotas[`${o.method ?? 'GET'} ${url}`];
    if (!f) throw new Error(`pedido inesperado ${url}`);
    return f();
  }));
}

async function abrir() {
  render(<MemoryRouter initialEntries={['/eventos/e1']}><App /></MemoryRouter>);
  await waitFor(() => expect(screen.queryByText('A carregar…')).not.toBeInTheDocument());
}

describe('B8 evento e checklist', () => {
  beforeEach(() => {
    sessionStorage.clear();
    auth.getSession = vi.fn(async () => ({ data: { session: { access_token: 'token-ficticio', user: { id: 'u1' } } } }));
    auth.onAuthStateChange = vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } }));
    auth.signOut = vi.fn(async () => ({ error: null }));
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 9, 31, 12));
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('mostra cabeçalho, progresso, agrupamento, fonte e urgência', async () => {
    simular(() => resp({ evento: EVENTO, tarefas: TAREFAS }));
    await abrir();
    expect(await screen.findByRole('heading', { name: 'Festa de Halloween' })).toBeInTheDocument();
    expect(screen.getByText('Festa com música')).toBeInTheDocument();
    expect(screen.getByText('1 de 3 tratadas')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Editar' })).toBeInTheDocument();
    const camara = screen.getByRole('region', { name: 'Câmara Municipal' });
    expect(within(camara).getAllByRole('listitem')).toHaveLength(2);
    expect(within(camara).getByText('até 5 nov')).toBeInTheDocument();
    expect(within(camara).getAllByText('Fonte: Portaria X · verificada a 12 set 2026')).toHaveLength(2);
    expect(within(camara).getByText('Urgente')).toBeInTheDocument();
    expect(within(camara).getByText('Tratada por Marta Sousa (Colaborador) · 25 set')).toBeInTheDocument();
    const spa = screen.getByRole('region', { name: 'SPA' });
    expect(within(spa).getByText('Atrasado')).toBeInTheDocument();
    expect(within(spa).getByText('a verificar')).toBeInTheDocument();
    expect(within(spa).getByText('Enquadramento a confirmar')).toBeInTheDocument();
    expect(within(spa).getByText('Quem perguntar: Delegação da SPA')).toBeInTheDocument();
  });

  it('esconde Editar à Mesa/leitura', async () => {
    simular(() => resp({ evento: EVENTO, tarefas: [] }), 'mesa_ag');
    await abrir();
    expect(await screen.findByRole('heading', { name: 'Festa de Halloween' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Editar' })).not.toBeInTheDocument();
  });

  it('403 mostra mensagem de permissão', async () => {
    simular(() => resp({ estado: 'erro', mensagem: 'x' }, 403));
    await abrir();
    expect(await screen.findByText('Não tem permissão para ver este evento.')).toBeInTheDocument();
  });

  it('404 mostra evento não encontrado', async () => {
    simular(() => resp({ estado: 'erro', mensagem: 'x' }, 404));
    await abrir();
    expect(await screen.findByText('Evento não encontrado')).toBeInTheDocument();
  });
});

describe('B8 marcar tarefa como tratada', () => {
  const TRATADA = { ...TAREFAS[0], tratada: true, tratada_por: 'u1', tratada_por_nome: 'Inês', tratada_perfil: 'direcao',
    tratada_em: '2026-10-31T10:00:00Z' };
  beforeEach(() => {
    sessionStorage.clear();
    auth.getSession = vi.fn(async () => ({ data: { session: { access_token: 'token-ficticio', user: { id: 'u1' } } } }));
    auth.onAuthStateChange = vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } }));
    auth.signOut = vi.fn(async () => ({ error: null }));
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 9, 31, 12));
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it.each(['direcao', 'colaborador'])('%s marca e desmarca', async (perfil) => {
    let atual = TRATADA;
    const put = vi.fn(async (url, o) => {
      const { tratada } = JSON.parse(o.body);
      atual = tratada ? TRATADA : { ...TAREFAS[0] };
      return resp({ tarefa: atual });
    });
    simular(() => resp({ evento: EVENTO, tarefas: TAREFAS }), perfil, {
      'PUT /api/eventos/e1/tarefas/t1/tratada': () => resp({ tarefa: atual }),
    });
    const base = globalThis.fetch;
    vi.stubGlobal('fetch', vi.fn(async (url, o = {}) => (o.method === 'PUT' ? put(url, o) : base(url, o))));
    await abrir();
    fireEvent.click(await screen.findByRole('button', { name: 'Marcar como tratada: Licença de ruído' }));
    expect(await screen.findByText('Tratada por Inês (Direção) · 31 out')).toBeInTheDocument();
    expect(put).toHaveBeenCalledWith('/api/eventos/e1/tarefas/t1/tratada', expect.objectContaining({ method: 'PUT' }));
    expect(JSON.parse(put.mock.calls[0][1].body)).toEqual({ tratada: true });
    expect(screen.getByText('2 de 3 tratadas')).toBeInTheDocument();
    fireEvent.click(await screen.findByRole('button', { name: 'Desmarcar: Licença de ruído' }));
    await waitFor(() => expect(screen.getByText('1 de 3 tratadas')).toBeInTheDocument());
    expect(JSON.parse(put.mock.calls[1][1].body)).toEqual({ tratada: false });
  });

  it('Mesa da AG não vê o botão', async () => {
    simular(() => resp({ evento: EVENTO, tarefas: TAREFAS }), 'mesa_ag');
    await abrir();
    await screen.findByRole('heading', { name: 'Festa de Halloween' });
    expect(screen.queryByRole('button', { name: /Marcar como tratada|Desmarcar/ })).not.toBeInTheDocument();
  });

  it.each([[403, 'Sem permissão para tratar tarefas.'], [404, 'Tarefa não encontrada.']])('erro %i mostra a mensagem', async (estado, mensagem) => {
    simular(() => resp({ evento: EVENTO, tarefas: TAREFAS }), 'direcao', {
      'PUT /api/eventos/e1/tarefas/t1/tratada': () => resp({ estado: 'erro', mensagem }, estado),
    });
    await abrir();
    fireEvent.click(await screen.findByRole('button', { name: 'Marcar como tratada: Licença de ruído' }));
    expect(await screen.findByText(mensagem)).toBeInTheDocument();
    expect(screen.getByText('1 de 3 tratadas')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Marcar como tratada: Licença de ruído' })).toBeEnabled();
  });

  it('nome nulo mostra Utilizador removido', async () => {
    const t = { ...TAREFAS[2], tratada_por_nome: null };
    simular(() => resp({ evento: EVENTO, tarefas: [t] }));
    await abrir();
    expect(await screen.findByText('Tratada por Utilizador removido (Colaborador) · 25 set')).toBeInTheDocument();
  });
});
