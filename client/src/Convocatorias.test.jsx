import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({ sessao: null, ouvinte: null }));
const auth = vi.hoisted(() => ({}));

vi.mock('./supabase.js', () => ({ supabase: { auth } }));

import App from './App.jsx';
import { hojeIso } from './paginas/Quotas.jsx';
import { formatarDataExtenso, subtrairDias } from './registo/datas.js';

const SESSAO = { access_token: 'token-ficticio', user: { id: 'u1', email: 'ines.martins@exemplo.pt' } };

function resp(corpo, status = 200) {
  return { ok: status < 400, status, json: async () => corpo };
}

const ASSOCIACAO = { id: 'a1', nome: 'Associação de Jovens do Sardoal', estado: 'experimental' };
const item = (chave, rotulo) => ({ chave, rotulo, estado: 'ativo', acesso: 'total' });
const MENUS = {
  direcao: [item('painel', 'Painel'), item('socios', 'Sócios e quotas')],
  mesa_ag: [item('painel', 'Painel'), item('ag', 'Assembleia Geral'), item('socios', 'Sócios')],
  colaborador: [item('painel', 'Painel'), item('socios', 'Sócios')],
};

function painel(perfil) {
  return {
    associacao: ASSOCIACAO,
    utilizador: { id: 'u1', nome: 'Inês Martins', email: 'ines.martins@exemplo.pt' },
    perfis: [perfil],
    painel: perfil,
    painel_titulo: 'Painel',
    perfis_detalhe: [{ chave: perfil, rotulo: perfil }],
    menu: MENUS[perfil],
  };
}

const GUARDADA = {
  id: 'c1', orgao: 'assembleia_geral', data: '2026-09-20', hora: '18:30', local: 'Salão da junta',
  ordem_trabalhos: ['Relatório de contas', 'Outros assuntos'], estado: 'rascunho', enviar_ate: '2026-09-12',
  criado_por_nome: 'Rui Fernandes', criado_perfil: 'mesa_ag', criado_perfil_rotulo: 'Mesa da AG',
  criado_em: '2026-09-01T10:00:00Z', atualizado_em: '2026-09-01T10:00:00Z',
};
const NOVA = {
  ...GUARDADA, id: 'c2', data: '2026-11-07', hora: '21:00', local: 'Sede da associação',
  ordem_trabalhos: ['Aprovação da ata anterior'], enviar_ate: '2026-10-30',
  criado_por_nome: 'Inês Martins', criado_perfil: 'direcao', criado_perfil_rotulo: 'Direção',
};
const LISTA = {
  convocatorias: [GUARDADA],
  antecedencia_dias: 8,
  socios_com_voto: 72,
  associacao: { nome: ASSOCIACAO.nome, concelho: 'Sardoal' },
};
const uma = (convocatoria) => ({ convocatoria, antecedencia_dias: 8, socios_com_voto: 72 });

function simular(rotas = {}, perfil = 'direcao') {
  const base = {
    'GET /api/eu': () => resp({ id: 'u1', nome: 'Inês Martins', associacoes: [ASSOCIACAO] }),
    'GET /api/painel': () => resp(painel(perfil)),
    'GET /api/convocatorias': () => resp(LISTA),
    'GET /api/socios': () => resp({ socios: [], total: 0 }),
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

async function abrir(rota = '/socios/convocatorias') {
  render(
    <MemoryRouter initialEntries={[rota]}>
      <App />
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.queryByText('A carregar…')).not.toBeInTheDocument());
}

const pronto = () => screen.findByRole('form', { name: 'Convocatória' });
const preVisualizacao = () => screen.getByRole('region', { name: 'Pré-visualização' });
const prazo = (dias = 8) => screen.getByText(new RegExp(`Os estatutos exigem ${dias} dias? de antecedência`));
const pedidos = (mock, metodo) => mock.mock.calls.filter(([, o]) => o?.method === metodo);
const guardar = () => userEvent.click(screen.getByRole('button', { name: 'Guardar rascunho' }));

async function preencher() {
  await pronto();
  fireEvent.change(screen.getByLabelText('Data'), { target: { value: '2026-11-07' } });
  fireEvent.change(screen.getByLabelText('Hora'), { target: { value: '21:00' } });
  await userEvent.type(screen.getByLabelText('Local'), 'Sede da associação');
  await userEvent.type(screen.getByLabelText('Ponto 1'), 'Aprovação da ata anterior');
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

describe('datas da convocatória', () => {
  it('subtrai dias de calendário e escreve por extenso', () => {
    expect(subtrairDias('2026-11-07', 8)).toBe('2026-10-30');
    expect(subtrairDias('2028-03-01', 1)).toBe('2028-02-29');
    expect(subtrairDias('', 8)).toBe('');
    expect(subtrairDias('2026-13-40', 8)).toBe('');
    expect(formatarDataExtenso('2026-11-07')).toBe('7 de novembro de 2026');
  });
});

describe('B12 Convocatórias: pré-visualização', () => {
  it('atualiza ao vivo com o nome da associação, os votantes e o prazo de envio', async () => {
    const mock = simular();
    await abrir();
    await pronto();
    const previa = preVisualizacao();
    expect(previa).toHaveTextContent('[data]');
    expect(previa).toHaveTextContent('[ordem de trabalhos]');
    expect(screen.getByText('72 sócios com direito a voto')).toBeInTheDocument();
    expect(prazo()).toHaveTextContent('indique a data');

    await preencher();
    expect(prazo()).toHaveTextContent('Os estatutos exigem 8 dias de antecedência · enviar até 30 out');
    expect(previa).toHaveTextContent(ASSOCIACAO.nome);
    expect(previa).toHaveTextContent('CONVOCATÓRIA');
    expect(previa).toHaveTextContent(
      `convoco os sócios da ${ASSOCIACAO.nome} para a Assembleia Geral, a realizar no dia 7 de novembro de 2026, pelas 21h00, no seguinte local: Sede da associação, com a seguinte ordem de trabalhos:`,
    );
    expect(previa).toHaveTextContent(`Sardoal, ${formatarDataExtenso(hojeIso())}`);
    expect(previa).toHaveTextContent('O Presidente da Mesa da Assembleia Geral');
    expect(previa).not.toHaveTextContent('[');
    expect(pedidos(mock, 'POST')).toHaveLength(0);
  });

  it('numera os pontos preenchidos, sem duplicar pontuação', async () => {
    simular();
    await abrir();
    await pronto();
    const adicionar = screen.getByRole('button', { name: 'Adicionar ponto' });
    await userEvent.type(screen.getByLabelText('Ponto 1'), 'Contas;');
    await userEvent.click(adicionar);
    await userEvent.click(adicionar);
    await userEvent.type(screen.getByLabelText('Ponto 3'), 'Outros assuntos.');
    const linhas = () => within(preVisualizacao()).getAllByRole('listitem').map((li) => li.textContent);
    expect(linhas()).toEqual(['Contas;', 'Outros assuntos.']);
    await userEvent.click(screen.getByRole('button', { name: 'Retirar o ponto 3' }));
    expect(linhas()).toEqual(['Contas.']);
  });

  it('não permite mais de 30 pontos', async () => {
    simular({
      'GET /api/convocatorias': () =>
        resp({ ...LISTA, convocatorias: [{ ...GUARDADA, ordem_trabalhos: Array(30).fill('Ponto') }] }),
    });
    await abrir();
    await userEvent.click(await screen.findByRole('button', { name: /^Abrir a convocatória/ }));
    expect(screen.getByRole('button', { name: 'Adicionar ponto' })).toBeDisabled();
  });

  it('não tem "Enviar por email" nem a frase da segunda convocação', async () => {
    simular();
    await abrir();
    await preencher();
    expect(screen.queryByRole('button', { name: /Enviar/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/Enviar por email/)).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent('meia hora');
  });

  it('sem concelho mostra só a data; singular nos votantes e nos dias', async () => {
    simular({
      'GET /api/convocatorias': () =>
        resp({
          ...LISTA,
          antecedencia_dias: 1,
          socios_com_voto: 1,
          associacao: { nome: ASSOCIACAO.nome, concelho: null },
        }),
    });
    await abrir();
    await pronto();
    expect(within(preVisualizacao()).getByText(formatarDataExtenso(hojeIso()))).toBeInTheDocument();
    expect(screen.getByText('1 sócio com direito a voto')).toBeInTheDocument();
    expect(screen.getByText(/Os estatutos exigem 1 dia de antecedência/)).toBeInTheDocument();
  });
});

describe('B12 Convocatórias: guardar e abrir', () => {
  it('cria com POST, atualiza a lista e depois edita com PATCH', async () => {
    const mock = simular({
      'POST /api/convocatorias': () => resp(uma(NOVA), 201),
      'PATCH /api/convocatorias/c2': () => resp(uma({ ...NOVA, local: 'Sede da associação, sala 2' })),
    });
    await abrir();
    await preencher();
    await guardar();
    expect(await screen.findByRole('status')).toHaveTextContent('Rascunho guardado.');
    expect(JSON.parse(pedidos(mock, 'POST')[0][1].body)).toEqual({
      data: '2026-11-07',
      hora: '21:00',
      local: 'Sede da associação',
      ordem_trabalhos: ['Aprovação da ata anterior'],
    });
    expect(screen.getByRole('heading', { name: 'AG de 7 nov 2026' })).toBeInTheDocument();
    expect(screen.getByText('Criada por Inês Martins (Direção)')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Editar convocatória' })).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Local'), ', sala 2');
    expect(screen.queryByText('Rascunho guardado.')).not.toBeInTheDocument();
    await guardar();
    expect(await screen.findByText('Rascunho guardado.')).toBeInTheDocument();
    expect(pedidos(mock, 'POST')).toHaveLength(1);
    expect(JSON.parse(pedidos(mock, 'PATCH')[0][1].body).local).toBe('Sede da associação, sala 2');
    expect(screen.getAllByRole('button', { name: /^Abrir a convocatória/ })).toHaveLength(2);
  });

  it('impede o duplo clique enquanto guarda', async () => {
    let libertar;
    const mock = simular({
      'POST /api/convocatorias': () =>
        new Promise((r) => {
          libertar = () => r(resp(uma(NOVA), 201));
        }),
    });
    await abrir();
    await preencher();
    await guardar();
    const botao = await screen.findByRole('button', { name: 'A guardar…' });
    expect(botao).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Nova convocatória' })).toBeDisabled();
    await userEvent.click(botao);
    libertar();
    await screen.findByText('Rascunho guardado.');
    expect(pedidos(mock, 'POST')).toHaveLength(1);
  });

  it('abre uma guardada no formulário e "Nova convocatória" limpa', async () => {
    simular();
    await abrir();
    expect(await screen.findByRole('heading', { name: 'AG de 20 set 2026' })).toBeInTheDocument();
    expect(screen.getByText('18h30 · Salão da junta')).toBeInTheDocument();
    expect(screen.getByText('Criada por Rui Fernandes (Mesa da AG)')).toBeInTheDocument();
    expect(screen.getByText('Rascunho')).toBeInTheDocument();
    expect(screen.queryByText('Enviada')).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Abrir a convocatória da AG de 20 set 2026, 18h30, Salão da junta' }),
    );
    expect(screen.getByLabelText('Data')).toHaveValue('2026-09-20');
    expect(screen.getByLabelText('Hora')).toHaveValue('18:30');
    expect(screen.getByLabelText('Local')).toHaveValue('Salão da junta');
    expect(screen.getByLabelText('Ponto 2')).toHaveValue('Outros assuntos');
    expect(preVisualizacao()).toHaveTextContent('20 de setembro de 2026');
    expect(prazo()).toHaveTextContent('enviar até 12 set');

    await userEvent.click(screen.getByRole('button', { name: 'Nova convocatória' }));
    expect(screen.getByLabelText('Local')).toHaveValue('');
    expect(screen.queryByLabelText('Ponto 2')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Nova convocatória' })).toBeInTheDocument();
  });

  it('mostra o estado vazio', async () => {
    simular({ 'GET /api/convocatorias': () => resp({ ...LISTA, convocatorias: [] }) });
    await abrir();
    expect(await screen.findByText('Ainda não há convocatórias guardadas.')).toBeInTheDocument();
  });
});

describe('B12 Convocatórias: antecedência', () => {
  async function alterarPara(dias) {
    await userEvent.click(await screen.findByRole('button', { name: 'Alterar a antecedência' }));
    await userEvent.clear(screen.getByLabelText('Dias de antecedência'));
    await userEvent.type(screen.getByLabelText('Dias de antecedência'), dias);
    await userEvent.click(screen.getByRole('button', { name: 'Guardar antecedência' }));
  }

  it('altera com PUT e recalcula o prazo de envio, sem guardar a convocatória', async () => {
    const mock = simular({ 'PUT /api/convocatorias/antecedencia': () => resp({ antecedencia_dias: 15 }) });
    await abrir();
    await preencher();
    await alterarPara('15');
    expect(await screen.findByText('Antecedência guardada.')).toBeInTheDocument();
    expect(prazo(15)).toHaveTextContent('enviar até 23 out');
    expect(JSON.parse(pedidos(mock, 'PUT')[0][1].body)).toEqual({ dias: 15 });
    expect(pedidos(mock, 'POST')).toHaveLength(0);
    expect(screen.getByLabelText('Local')).toHaveValue('Sede da associação');
  });

  it('mostra o erro do servidor no campo dos dias', async () => {
    const mensagem = 'Indique um número inteiro de dias entre 1 e 60.';
    simular({
      'PUT /api/convocatorias/antecedencia': () =>
        resp(
          { estado: 'erro', codigo: 'dados_invalidos', mensagem: 'Corrija os campos assinalados.', campos: { dias: mensagem } },
          400,
        ),
    });
    await abrir();
    await alterarPara('90');
    await waitFor(() =>
      expect(screen.getByLabelText('Dias de antecedência')).toHaveAccessibleDescription(mensagem),
    );
    expect(prazo()).toBeInTheDocument();
  });
});

describe('B12 Convocatórias: erros do servidor', () => {
  it('mostra a mensagem geral e as mensagens por campo', async () => {
    const campos = {
      data: 'Indique uma data válida.',
      hora: 'Indique uma hora válida.',
      local: 'Indique o local da reunião.',
      ordem_trabalhos: 'Preencha o ponto 1 ou retire-o.',
    };
    simular({
      'POST /api/convocatorias': () =>
        resp({ estado: 'erro', codigo: 'dados_invalidos', mensagem: 'Corrija os campos assinalados.', campos }, 400),
    });
    await abrir();
    await pronto();
    await guardar();
    expect(await screen.findByText('Corrija os campos assinalados.')).toBeInTheDocument();
    expect(screen.getByLabelText('Data')).toHaveAccessibleDescription(campos.data);
    expect(screen.getByLabelText('Hora')).toHaveAccessibleDescription(campos.hora);
    expect(screen.getByLabelText('Local')).toHaveAccessibleDescription(campos.local);
    expect(screen.getByRole('group', { name: 'Ordem de trabalhos' })).toHaveAccessibleDescription(
      campos.ordem_trabalhos,
    );
    expect(screen.queryByText('Rascunho guardado.')).not.toBeInTheDocument();
  });

  it('convocatória que já não existe mostra a mensagem e mantém o formulário', async () => {
    simular({
      'PATCH /api/convocatorias/c1': () =>
        resp({ estado: 'erro', codigo: 'convocatoria_nao_encontrada', mensagem: 'Esta convocatória não existe.' }, 404),
    });
    await abrir();
    await userEvent.click(await screen.findByRole('button', { name: /^Abrir a convocatória/ }));
    await guardar();
    expect(await screen.findByRole('alert')).toHaveTextContent('Esta convocatória não existe.');
    expect(screen.getByLabelText('Local')).toHaveValue('Salão da junta');
  });

  it('403 ao guardar mostra falta de permissão', async () => {
    simular({ 'POST /api/convocatorias': () => resp({ estado: 'erro', mensagem: 'Sem permissão.' }, 403) });
    await abrir();
    await pronto();
    await guardar();
    expect(await screen.findByRole('alert')).toHaveTextContent('Não tem permissão para guardar convocatórias.');
  });

  it('403 ao carregar mostra sem acesso', async () => {
    simular({ 'GET /api/convocatorias': () => resp({ estado: 'erro', mensagem: 'Sem permissão.' }, 403) });
    await abrir();
    expect(await screen.findByText('Não tem acesso a este ecrã.')).toBeInTheDocument();
  });

  it('falha ao carregar permite tentar novamente', async () => {
    let falhar = true;
    simular({
      'GET /api/convocatorias': () => (falhar ? resp({ estado: 'erro', mensagem: 'Falhou.' }, 500) : resp(LISTA)),
    });
    await abrir();
    expect(await screen.findByText('Falhou.')).toBeInTheDocument();
    falhar = false;
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await pronto()).toBeInTheDocument();
  });
});

describe('B12 Convocatórias: acesso por perfil', () => {
  const separadores = () => screen.queryByRole('navigation', { name: 'Separadores de sócios e quotas' });

  it('Direção chega pelo separador em Sócios e quotas', async () => {
    simular();
    await abrir('/socios');
    await userEvent.click(within(separadores()).getByRole('link', { name: 'Convocatórias' }));
    expect(await pronto()).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Sócios e quotas' })).toBeInTheDocument();
    expect(within(separadores()).getByRole('link', { name: 'Convocatórias' })).toHaveAttribute('aria-current', 'page');
    expect(within(separadores()).getByRole('link', { name: 'Sócios' })).not.toHaveAttribute('aria-current');
    expect(within(separadores()).getByRole('link', { name: 'Quotas' })).toHaveAttribute('href', '/quotas');
  });

  it('Mesa da AG abre em Assembleia Geral, sem separadores', async () => {
    simular({}, 'mesa_ag');
    await abrir('/ag');
    expect(await pronto()).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Assembleia Geral' })).toBeInTheDocument();
    expect(separadores()).not.toBeInTheDocument();
  });

  it('Mesa da AG não vê separadores em Sócios', async () => {
    simular({}, 'mesa_ag');
    await abrir('/socios');
    expect(await screen.findByText('Nenhum sócio encontrado.')).toBeInTheDocument();
    expect(separadores()).not.toBeInTheDocument();
  });

  it.each([
    ['colaborador', '/ag'],
    ['colaborador', '/socios/convocatorias'],
    ['mesa_ag', '/socios/convocatorias'],
    ['direcao', '/ag'],
  ])('%s em %s: sem acesso e sem pedidos', async (perfil, rota) => {
    const mock = simular({}, perfil);
    await abrir(rota);
    expect(await screen.findByText('Não tem acesso a este ecrã.')).toBeInTheDocument();
    expect(mock.mock.calls.filter(([url]) => url.startsWith('/api/convocatorias'))).toHaveLength(0);
  });
});
