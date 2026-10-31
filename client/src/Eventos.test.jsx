import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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
function painel(perfil, menu) {
  return {
    associacao: ASSOCIACAO,
    utilizador: { id: 'u1', nome: 'Inês Martins', email: 'ines.martins@exemplo.pt' },
    perfis: [perfil],
    painel: perfil,
    painel_titulo: 'Painel',
    perfis_detalhe: [{ chave: perfil, rotulo: perfil }],
    menu: menu ?? [
      { chave: 'painel', rotulo: 'Painel', estado: 'ativo', acesso: 'total' },
      { chave: 'eventos', rotulo: 'Eventos', estado: 'ativo', acesso: 'total' },
    ],
  };
}
const OPCOES = {
  tipos: [
    { valor: 'festa_musica', rotulo: 'Festa com música' },
    { valor: 'concerto', rotulo: 'Concerto' },
  ],
  chaves_inclui: ['musica_gravada', 'musica_ao_vivo', 'venda_bebidas', 'espaco_municipal'],
  concelhos: [{ id: 'c1', nome: 'Sardoal', distrito: 'Santarém' }],
};
const EVENTO = {
  id: 'e1',
  tipo: 'festa_musica',
  nome: 'Festa de Halloween',
  local: 'Mercado Municipal',
  concelho: { id: 'c1', nome: 'Sardoal', distrito: 'Santarém' },
  inicio: '2026-10-31',
  fim: '2026-11-01',
  hora_inicio: '22:00:00',
  hora_fim: '04:00:00',
  lotacao: 300,
  inclui: { musica_gravada: true, venda_bebidas: true },
  total_tarefas: 10,
  tarefas_tratadas: 4,
};

function simular(rotas = {}, perfil = 'direcao', menu) {
  const base = {
    'GET /api/eu': () => resp({ id: 'u1', nome: 'Inês Martins', associacoes: [ASSOCIACAO] }),
    'GET /api/painel': () => resp(painel(perfil, menu)),
    'GET /api/eventos': () => resp({ eventos: [EVENTO] }),
    'GET /api/eventos/opcoes': () => resp(OPCOES),
    'GET /api/eventos/e1': () => resp({ evento: EVENTO, tarefas: [] }),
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

async function preencherValido() {
  await userEvent.type(await screen.findByLabelText('Nome do evento'), 'Festa nova');
  await userEvent.selectOptions(screen.getByLabelText('Tipo de evento'), 'festa_musica');
  await userEvent.type(screen.getByLabelText('Local'), 'Largo da Igreja');
  await userEvent.selectOptions(screen.getByLabelText('Concelho'), 'c1');
  await userEvent.type(screen.getByLabelText('Data de início'), '2026-12-12');
  await userEvent.type(screen.getByLabelText('Data de fim'), '2026-12-12');
  await userEvent.type(screen.getByLabelText('Lotação prevista'), '150');
  await userEvent.click(screen.getByRole('checkbox', { name: 'Música ao vivo' }));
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

describe('B6 Eventos', () => {
  it('lista os eventos com o progresso da checklist', async () => {
    simular();
    await abrir('/eventos');
    expect(await screen.findByRole('heading', { name: 'Festa de Halloween' })).toBeInTheDocument();
    expect(screen.getByText('4 de 10 tratadas')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '4');
    expect(screen.getByText(/31 out 2026 · 22:00/)).toBeInTheDocument();
    expect(screen.getByText('Lotação: 300 pessoas')).toBeInTheDocument();
  });

  it('mostra estado vazio', async () => {
    simular({ 'GET /api/eventos': () => resp({ eventos: [] }) });
    await abrir('/eventos');
    expect(await screen.findByText(/Ainda não há eventos/)).toBeInTheDocument();
  });

  it('mostra erro e permite tentar de novo', async () => {
    simular({ 'GET /api/eventos': () => erro(503, 'indisponivel', 'Serviço indisponível.') });
    await abrir('/eventos');
    expect(await screen.findByRole('alert')).toHaveTextContent('Serviço indisponível.');
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
  });

  it('Direção vê "Novo evento" e "Editar"', async () => {
    simular();
    await abrir('/eventos');
    expect(await screen.findByRole('link', { name: 'Novo evento' })).toHaveAttribute('href', '/eventos/novo');
    expect(screen.getByRole('link', { name: 'Editar Festa de Halloween' })).toHaveAttribute(
      'href',
      '/eventos/e1/editar',
    );
  });

  it('Colaborador não vê "Novo evento" mas pode editar', async () => {
    simular({}, 'colaborador');
    await abrir('/eventos');
    await screen.findByRole('heading', { name: 'Festa de Halloween' });
    expect(screen.queryByRole('link', { name: 'Novo evento' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Editar Festa de Halloween' })).toBeInTheDocument();
  });

  it('Mesa da AG sem item de menu vê mensagem de sem acesso', async () => {
    const mock = simular({}, 'mesa_ag', [{ chave: 'painel', rotulo: 'Painel', estado: 'ativo', acesso: 'total' }]);
    await abrir('/eventos');
    expect(await screen.findByRole('heading', { name: 'Sem acesso' })).toBeInTheDocument();
    expect(mock.mock.calls.some(([u]) => u === '/api/eventos')).toBe(false);
  });
});

describe('B7 Novo evento', () => {
  it('Colaborador não acede a /eventos/novo', async () => {
    simular({}, 'colaborador');
    await abrir('/eventos/novo');
    expect(await screen.findByRole('heading', { name: 'Sem acesso' })).toBeInTheDocument();
  });

  it('preenche selects com as opções da API', async () => {
    simular();
    await abrir('/eventos/novo');
    expect(await screen.findByRole('option', { name: 'Festa com música' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Sardoal (Santarém)' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Venda de bebidas' })).toBeInTheDocument();
  });

  it('valida os campos no ecrã sem enviar', async () => {
    const mock = simular();
    await abrir('/eventos/novo');
    await userEvent.click(await screen.findByRole('button', { name: 'Criar evento e gerar checklist' }));
    expect(await screen.findByText('Escolha o tipo de evento.')).toBeInTheDocument();
    expect(screen.getByText('Escolha o concelho.')).toBeInTheDocument();
    expect(screen.getByText('Indique a data de início.')).toBeInTheDocument();
    expect(screen.getByText('Indique um número inteiro maior que zero.')).toBeInTheDocument();
    expect(mock.mock.calls.some(([, o]) => o?.method === 'POST')).toBe(false);
  });

  it('grava, volta à lista e mostra confirmação', async () => {
    const mock = simular({ 'POST /api/eventos': () => resp({ evento: EVENTO, tarefas: [] }, 201) });
    await abrir('/eventos/novo');
    await preencherValido();
    await userEvent.click(screen.getByRole('button', { name: 'Criar evento e gerar checklist' }));
    expect(await screen.findByText(/Evento "Festa nova" criado/)).toBeInTheDocument();
    const envio = mock.mock.calls.find(([, o]) => o?.method === 'POST');
    expect(JSON.parse(envio[1].body)).toEqual({
      tipo: 'festa_musica',
      nome: 'Festa nova',
      local: 'Largo da Igreja',
      concelho_id: 'c1',
      inicio: '2026-12-12',
      fim: '2026-12-12',
      hora_inicio: null,
      hora_fim: null,
      lotacao: 150,
      inclui: { musica_gravada: false, musica_ao_vivo: true, venda_bebidas: false, espaco_municipal: false },
    });
  });

  async function definirHoras(fim, inicioHora, fimHora) {
    await preencherValido();
    fireEvent.change(screen.getByLabelText('Data de fim'), { target: { value: fim } });
    fireEvent.change(screen.getByLabelText('Hora de início'), { target: { value: inicioHora } });
    fireEvent.change(screen.getByLabelText('Hora de fim'), { target: { value: fimHora } });
    await userEvent.click(screen.getByRole('button', { name: 'Criar evento e gerar checklist' }));
  }
  const MSG_HORA = 'Se o evento acaba no mesmo dia, a hora de fim tem de ser depois da hora de início.';
  const enviou = (mock) => mock.mock.calls.some(([, o]) => o?.method === 'POST');

  it('rejeita hora de fim anterior à de início no mesmo dia', async () => {
    const mock = simular();
    await abrir('/eventos/novo');
    await definirHoras('2026-12-12', '22:00', '04:00');
    expect(await screen.findByText(MSG_HORA)).toBeInTheDocument();
    expect(screen.getByLabelText('Hora de fim')).toHaveAttribute('aria-invalid', 'true');
    expect(enviou(mock)).toBe(false);
  });

  it('aceita 22:00 a 04:00 em dias seguidos', async () => {
    const mock = simular({ 'POST /api/eventos': () => resp({ evento: EVENTO, tarefas: [] }, 201) });
    await abrir('/eventos/novo');
    await definirHoras('2026-12-13', '22:00', '04:00');
    expect(await screen.findByText(/Evento "Festa nova" criado/)).toBeInTheDocument();
    expect(enviou(mock)).toBe(true);
  });

  it('aceita horas ordenadas no mesmo dia', async () => {
    const mock = simular({ 'POST /api/eventos': () => resp({ evento: EVENTO, tarefas: [] }, 201) });
    await abrir('/eventos/novo');
    await definirHoras('2026-12-12', '18:00', '23:00');
    expect(await screen.findByText(/Evento "Festa nova" criado/)).toBeInTheDocument();
    expect(screen.queryByText(MSG_HORA)).not.toBeInTheDocument();
    expect(enviou(mock)).toBe(true);
  });

  it('mostra os erros por campo devolvidos pelo servidor', async () => {
    simular({
      'POST /api/eventos': () =>
        erro(400, 'dados_invalidos', 'Dados inválidos.', { campos: { local: 'Local não aceite pelo servidor.' } }),
    });
    await abrir('/eventos/novo');
    await preencherValido();
    await userEvent.click(screen.getByRole('button', { name: 'Criar evento e gerar checklist' }));
    expect(await screen.findByText('Local não aceite pelo servidor.')).toBeInTheDocument();
    expect(screen.getByLabelText('Local')).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('Editar evento', () => {
  it('preenche o formulário e grava com PUT', async () => {
    const mock = simular({ 'PUT /api/eventos/e1': () => resp({ evento: EVENTO, tarefas: [] }) }, 'colaborador');
    await abrir('/eventos/e1/editar');
    expect(await screen.findByLabelText('Nome do evento')).toHaveValue('Festa de Halloween');
    expect(screen.getByLabelText('Hora de início')).toHaveValue('22:00');
    expect(screen.getByRole('checkbox', { name: 'Venda de bebidas' })).toBeChecked();
    await userEvent.clear(screen.getByLabelText('Lotação prevista'));
    await userEvent.type(screen.getByLabelText('Lotação prevista'), '250');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar alterações' }));
    expect(await screen.findByText(/atualizado/)).toBeInTheDocument();
    const envio = mock.mock.calls.find(([, o]) => o?.method === 'PUT');
    expect(JSON.parse(envio[1].body).lotacao).toBe(250);
  });

  it('evento inexistente mostra erro', async () => {
    simular({ 'GET /api/eventos/e1': () => erro(404, 'evento_nao_encontrado', 'Evento não encontrado.') });
    await abrir('/eventos/e1/editar');
    expect(await screen.findByRole('alert')).toHaveTextContent('Evento não encontrado.');
  });
});
