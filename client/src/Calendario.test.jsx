import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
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

function abrir(caminho = '/calendario', { estrito = false } = {}) {
  const arvore = (
    <MemoryRouter initialEntries={[caminho]}>
      <App />
      <Endereco />
    </MemoryRouter>
  );
  render(estrito ? <StrictMode>{arvore}</StrictMode> : arvore);
}

// Mostra o endereço atual, para confirmar que os parâmetros são limpos.
function Endereco() {
  const { pathname, search } = useLocation();
  return <output data-testid="endereco">{pathname + search}</output>;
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

const MANUAL = {
  tipo: 'manual', id: 'm1', titulo: 'Convocar a assembleia', data: '2026-11-18', urgencia: 'urgente', dias: 6,
  area: 'ag', criado_por_nome: 'Rui Fernandes', criado_perfil: 'mesa_ag', criado_perfil_rotulo: 'Mesa da AG',
  pode_editar: true,
};

// Respostas sucessivas de GET /api/calendario (a última repete-se).
function calendarios(...listas) {
  let n = 0;
  return () => {
    const itens = listas[Math.min(n, listas.length - 1)];
    n += 1;
    return resp({ hoje: '2026-11-12', itens });
  };
}

const pedidos = (mock, metodo) => mock.mock.calls.filter((c) => (c[1]?.method ?? 'GET') === metodo);
const pedidosCalendario = (mock) => mock.mock.calls.map((c) => c[0]).filter((u) => u.startsWith('/api/calendario'));
const comoPerfil = (perfil) => ({ 'GET /api/painel': () => resp(painel(perfil, MENU_COM)) });

async function preencher(dialogo, { descricao, data, area }) {
  if (descricao !== undefined) {
    const campo = within(dialogo).getByLabelText('Descrição');
    await userEvent.clear(campo);
    await userEvent.type(campo, descricao);
  }
  if (data !== undefined) fireEvent.change(within(dialogo).getByLabelText('Data'), { target: { value: data } });
  if (area !== undefined) await userEvent.selectOptions(within(dialogo).getByLabelText('Área'), area);
}

async function abrirNovo() {
  await userEvent.click(await screen.findByRole('button', { name: 'Novo prazo' }));
  return screen.getByRole('dialog', { name: 'Novo prazo' });
}

async function abrirManual() {
  await userEvent.click(await screen.findByRole('button', { name: /Convocar a assembleia/ }));
  return screen.getByRole('dialog');
}

describe('B4 Prazos inseridos à mão', () => {
  it('cria um prazo, vai para o mês e o dia dele e mostra a urgência do servidor', async () => {
    const novo = { ...MANUAL, id: 'm2', titulo: 'Entregar contas', data: '2027-01-15', urgencia: 'distante', dias: 64, area: 'legal' };
    const mock = simular({
      'GET /api/calendario': calendarios([], [novo]),
      'POST /api/prazos': () => resp({ prazo: { id: 'm2', descricao: novo.titulo, data: novo.data, area: 'legal' } }, 201),
    });
    abrir();
    const dialogo = await abrirNovo();
    expect(within(dialogo).getByLabelText('Descrição')).toHaveFocus();
    expect(within(dialogo).getByLabelText('Descrição')).toHaveAttribute('maxlength', '200');
    expect(within(dialogo).getByLabelText('Área')).toHaveValue('');
    expect(within(dialogo).getAllByRole('option').map((o) => o.textContent)).toEqual(['Escolha…', 'AG', 'Legal']);
    await preencher(dialogo, { descricao: '  Entregar contas ', data: '2027-01-15', area: 'legal' });
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Criar prazo' }));

    expect(await screen.findByText('Distante · em 64 dias')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Janeiro de 2027' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Prazos de 15 jan' })).toBeInTheDocument();
    expect(screen.getByRole('gridcell', { name: '15 jan: 1 prazo' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Inserido à mão · Área: Legal')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Novo prazo' })).toHaveFocus();
    const [[, opcoes]] = pedidos(mock, 'POST');
    expect(JSON.parse(opcoes.body)).toEqual({ descricao: 'Entregar contas', data: '2027-01-15', area: 'legal' });
    expect(opcoes.headers.get('Content-Type')).toBe('application/json');
    expect(pedidosCalendario(mock)).toHaveLength(2);
    expect(pedidosCalendario(mock)[1]).toBe('/api/calendario?de=2026-12-28&ate=2027-01-31');
  });

  it('volta a pedir os prazos quando o prazo criado é do mês que está aberto', async () => {
    const mock = simular({
      'GET /api/calendario': calendarios([], [MANUAL]),
      'POST /api/prazos': () => resp({ prazo: { id: 'm1', data: MANUAL.data } }, 201),
    });
    abrir();
    const dialogo = await abrirNovo();
    await preencher(dialogo, { descricao: MANUAL.titulo, data: MANUAL.data, area: 'ag' });
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Criar prazo' }));
    expect(await screen.findByText('Urgente · em 6 dias')).toBeInTheDocument();
    expect(screen.getByRole('gridcell', { name: '18 nov: 1 prazo' })).toHaveAttribute('aria-pressed', 'true');
    expect(pedidosCalendario(mock)).toHaveLength(2);
  });

  it('não envia o mesmo prazo duas vezes nem fecha enquanto grava', async () => {
    let responder;
    const mock = simular({
      'GET /api/calendario': calendarios([]),
      'POST /api/prazos': () => new Promise((r) => {
        responder = r;
      }),
    });
    abrir();
    const dialogo = await abrirNovo();
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Criar prazo' }));
    const botao = within(dialogo).getByRole('button', { name: 'A gravar…' });
    expect(botao).toBeDisabled();
    expect(within(dialogo).getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    fireEvent.submit(botao.closest('form'));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(pedidos(mock, 'POST')).toHaveLength(1);
    responder(erro(503, 'indisponivel', 'Serviço em baixo.'));
    expect(await within(dialogo).findByRole('alert')).toHaveTextContent('Serviço em baixo.');
  });

  it('mostra no formulário os erros do servidor e mantém o que foi escrito', async () => {
    const mock = simular({
      'GET /api/calendario': calendarios([]),
      'POST /api/prazos': () => resp({
        estado: 'erro', codigo: 'dados_invalidos', mensagem: 'Corrija os campos assinalados.',
        campos: { data: 'Indique uma data válida.', area: 'Escolha a área do prazo.' },
      }, 400),
    });
    abrir();
    const dialogo = await abrirNovo();
    await preencher(dialogo, { descricao: 'Rever estatutos' });
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Criar prazo' }));
    expect(await within(dialogo).findByText('Corrija os campos assinalados.')).toBeInTheDocument();
    expect(within(dialogo).getByText('Indique uma data válida.')).toBeInTheDocument();
    expect(within(dialogo).getByText('Escolha a área do prazo.')).toBeInTheDocument();
    expect(within(dialogo).getByLabelText('Data')).toHaveAttribute('aria-invalid', 'true');
    expect(within(dialogo).getByLabelText('Descrição')).toHaveValue('Rever estatutos');
    expect(pedidosCalendario(mock)).toHaveLength(1);
  });

  it('a Mesa da AG só vê a área AG, já escolhida; Escape fecha e devolve o foco', async () => {
    simular({ ...comoPerfil('mesa_ag'), 'GET /api/calendario': calendarios([]) });
    abrir();
    const dialogo = await abrirNovo();
    expect(within(dialogo).getByLabelText('Área')).toHaveValue('ag');
    expect(within(dialogo).getAllByRole('option').map((o) => o.textContent)).toEqual(['AG']);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Novo prazo' })).toHaveFocus();
  });

  it('o Colaborador não tem o botão Novo prazo', async () => {
    simular({ ...comoPerfil('colaborador'), 'GET /api/calendario': calendarios([EVENTO]) });
    abrir();
    expect(await screen.findByText('Pedir licença de ruído')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Novo prazo' })).not.toBeInTheDocument();
  });

  it('mostra quem criou o prazo e com que perfil, sem botões quando não pode editar', async () => {
    simular({ 'GET /api/calendario': calendarios([{ ...MANUAL, pode_editar: false }]) });
    abrir();
    expect(await screen.findByText('Inserido à mão · Área: AG')).toBeInTheDocument();
    expect(screen.queryByText(/Documento:/)).not.toBeInTheDocument();
    const dialogo = await abrirManual();
    expect(within(dialogo).getByText('Criado por Rui Fernandes (Mesa da AG)')).toBeInTheDocument();
    expect(within(dialogo).getByText('18 nov 2026')).toBeInTheDocument();
    expect(within(dialogo).queryByText('Documento de origem')).not.toBeInTheDocument();
    expect(within(dialogo).queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
    expect(within(dialogo).queryByRole('button', { name: 'Apagar' })).not.toBeInTheDocument();
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Convocar a assembleia/ })).toHaveFocus();
  });

  it('indica quando quem criou o prazo já não existe', async () => {
    simular({ 'GET /api/calendario': calendarios([{ ...MANUAL, criado_por_nome: null }]) });
    abrir();
    const dialogo = await abrirManual();
    expect(within(dialogo).getByText('Criado por Utilizador removido (Mesa da AG)')).toBeInTheDocument();
  });

  it('edita um prazo e mostra-o no novo dia', async () => {
    const editado = { ...MANUAL, titulo: 'Convocar a assembleia geral', data: '2026-12-20', urgencia: 'distante', dias: 38 };
    const mock = simular({
      'GET /api/calendario': calendarios([MANUAL], [editado]),
      'PATCH /api/prazos/m1': () => resp({ prazo: { id: 'm1', data: editado.data } }),
    });
    abrir();
    const dialogo = await abrirManual();
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Editar' }));
    expect(within(dialogo).getByLabelText('Descrição')).toHaveValue('Convocar a assembleia');
    expect(within(dialogo).getByLabelText('Descrição')).toHaveFocus();
    expect(within(dialogo).getByLabelText('Data')).toHaveValue('2026-11-18');
    expect(within(dialogo).getByLabelText('Área')).toHaveValue('ag');
    await preencher(dialogo, { descricao: editado.titulo, data: editado.data });
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar alterações' }));

    expect(await screen.findByText('Distante · em 38 dias')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Dezembro de 2026' })).toBeInTheDocument();
    expect(screen.getByRole('gridcell', { name: '20 dez: 1 prazo' })).toHaveAttribute('aria-pressed', 'true');
    const [[url, opcoes]] = pedidos(mock, 'PATCH');
    expect(url).toBe('/api/prazos/m1');
    expect(JSON.parse(opcoes.body)).toEqual({ descricao: editado.titulo, data: editado.data, area: 'ag' });
  });

  it('cancelar a edição volta ao detalhe sem gravar', async () => {
    const mock = simular({ 'GET /api/calendario': calendarios([MANUAL]) });
    abrir();
    const dialogo = await abrirManual();
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Editar' }));
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    expect(within(dialogo).getByRole('button', { name: 'Editar' })).toHaveFocus();
    expect(pedidos(mock, 'PATCH')).toHaveLength(0);
  });

  it('mostra o erro do servidor ao editar', async () => {
    simular({
      'GET /api/calendario': calendarios([MANUAL]),
      'PATCH /api/prazos/m1': () => erro(403, 'sem_permissao', 'Não tem permissão para esta ação.'),
    });
    abrir();
    const dialogo = await abrirManual();
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Editar' }));
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar alterações' }));
    expect(await within(dialogo).findByRole('alert')).toHaveTextContent('Não tem permissão para esta ação.');
  });

  it('cancelar a confirmação não apaga o prazo', async () => {
    const mock = simular({ 'GET /api/calendario': calendarios([MANUAL]) });
    abrir();
    const dialogo = await abrirManual();
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Apagar' }));
    expect(within(dialogo).getByText('Apagar "Convocar a assembleia"?')).toBeInTheDocument();
    expect(within(dialogo).getByRole('button', { name: 'Cancelar' })).toHaveFocus();
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    expect(within(dialogo).getByRole('button', { name: 'Apagar' })).toHaveFocus();
    expect(pedidos(mock, 'DELETE')).toHaveLength(0);
    expect(pedidosCalendario(mock)).toHaveLength(1);
  });

  it('apaga o prazo depois de confirmar e recarrega o calendário', async () => {
    const mock = simular({
      'GET /api/calendario': calendarios([MANUAL], []),
      'DELETE /api/prazos/m1': () => resp({ estado: 'ok', prazo_id: 'm1' }),
    });
    abrir();
    const dialogo = await abrirManual();
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Apagar' }));
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Apagar definitivamente' }));
    expect(await screen.findByText('Sem prazos neste mês.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText('Convocar a assembleia')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Novo prazo' })).toHaveFocus();
    expect(pedidos(mock, 'DELETE')).toHaveLength(1);
    expect(pedidosCalendario(mock)).toHaveLength(2);
  });

  it.each([
    ['ao editar', 'Editar', 'Guardar alterações', 'PATCH'],
    ['ao apagar', 'Apagar', 'Apagar definitivamente', 'DELETE'],
  ])('se o prazo já não existe %s, mostra o erro e recarrega ao fechar', async (_, acao, confirmar, metodo) => {
    const mock = simular({
      'GET /api/calendario': calendarios([MANUAL], []),
      [`${metodo} /api/prazos/m1`]: () => erro(404, 'prazo_nao_encontrado', 'Este prazo não existe.'),
    });
    abrir();
    const dialogo = await abrirManual();
    await userEvent.click(within(dialogo).getByRole('button', { name: acao }));
    await userEvent.click(within(dialogo).getByRole('button', { name: confirmar }));
    expect(await within(dialogo).findByRole('alert')).toHaveTextContent('Este prazo não existe.');
    expect(pedidosCalendario(mock)).toHaveLength(1);
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    expect(await screen.findByText('Sem prazos neste mês.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(pedidosCalendario(mock)).toHaveLength(2);
  });
});

describe('B4 aberto por endereço (ligações do painel)', () => {
  const DEZEMBRO = { ...MANUAL, data: '2026-12-20', urgencia: 'distante', dias: 38 };
  const CAMINHO = '/calendario?data=2026-12-20&prazo=m1';
  const titulo = (name) => screen.getByRole('heading', { level: 2, name });
  const endereco = () => screen.getByTestId('endereco').textContent;

  it.each([false, true])('abre o mês, o dia e a janela do prazo e limpa o endereço (StrictMode: %s)', async (estrito) => {
    const mock = simular({ 'GET /api/calendario': calendarios([DEZEMBRO]) });
    abrir(CAMINHO, { estrito });
    const dialogo = await screen.findByRole('dialog', { name: 'Convocar a assembleia' });
    expect(within(dialogo).getByText('20 dez 2026')).toBeInTheDocument();
    expect(titulo('Dezembro de 2026')).toBeInTheDocument();
    expect(titulo('Prazos de 20 dez')).toBeInTheDocument();
    expect(screen.getByRole('gridcell', { name: '20 dez: 1 prazo' })).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(endereco()).toBe('/calendario'));
    // Nunca pede o mês atual.
    expect(new Set(pedidosCalendario(mock))).toEqual(new Set(['/api/calendario?de=2026-11-30&ate=2027-01-03']));
  });

  it('fechar a janela não a reabre, mesmo depois de voltar a pedir os prazos', async () => {
    const mock = simular({ 'GET /api/calendario': calendarios([DEZEMBRO]) });
    abrir(CAMINHO);
    const dialogo = await screen.findByRole('dialog');
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(titulo('Dezembro de 2026')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Novo prazo' })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Mês seguinte' }));
    await userEvent.click(screen.getByRole('button', { name: 'Mês anterior' }));
    await waitFor(() => expect(pedidosCalendario(mock)).toHaveLength(3));
    expect(await screen.findByText('Convocar a assembleia')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(titulo('Dezembro de 2026')).toBeInTheDocument();
  });

  it('só abre a janela quando os dados chegam', async () => {
    let responder;
    simular({
      'GET /api/calendario': () => new Promise((r) => {
        responder = r;
      }),
    });
    abrir(CAMINHO);
    expect(await screen.findByText('A carregar prazos…')).toBeInTheDocument();
    expect(titulo('Dezembro de 2026')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(endereco()).toBe(CAMINHO);
    responder(resp({ hoje: '2026-11-12', itens: [DEZEMBRO] }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('se a pessoa mudar de mês com o pedido em curso, não abre a janela nem volta atrás', async () => {
    const respostas = [];
    simular({
      'GET /api/calendario': () => new Promise((r) => {
        respostas.push(r);
      }),
    });
    abrir(CAMINHO);
    await screen.findByText('A carregar prazos…');
    await userEvent.click(screen.getByRole('button', { name: 'Mês seguinte' }));
    await waitFor(() => expect(respostas).toHaveLength(2));
    respostas.forEach((r) => r(resp({ hoje: '2026-11-12', itens: [DEZEMBRO] })));
    await waitFor(() => expect(endereco()).toBe('/calendario'));
    expect(titulo('Janeiro de 2027')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('depois de um erro, tentar novamente abre o prazo', async () => {
    let n = 0;
    simular({
      'GET /api/calendario': () =>
        n++ === 0 ? erro(503, 'indisponivel', 'Serviço em baixo.') : resp({ hoje: '2026-11-12', itens: [DEZEMBRO] }),
    });
    abrir(CAMINHO);
    await userEvent.click(await screen.findByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('prazo inexistente mostra só o dia, sem janela', async () => {
    simular({ 'GET /api/calendario': calendarios([DEZEMBRO]) });
    abrir('/calendario?data=2026-12-20&prazo=nao-existe');
    expect(await screen.findByText('Convocar a assembleia')).toBeInTheDocument();
    expect(titulo('Prazos de 20 dez')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(endereco()).toBe('/calendario'));
  });

  it.each([
    'data=ontem&prazo=m1',
    'data=2026-02-31&prazo=m1',
    'data=2026-13-01',
    'prazo=m1',
  ])('ignora parâmetros inválidos (%s)', async (consulta) => {
    simular({ 'GET /api/calendario': calendarios([MANUAL]) });
    abrir(`/calendario?${consulta}`);
    expect(await screen.findByText('Convocar a assembleia')).toBeInTheDocument();
    expect(titulo('Novembro de 2026')).toBeInTheDocument();
    expect(titulo('Prazos do mês')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(endereco()).toBe('/calendario'));
  });
});
