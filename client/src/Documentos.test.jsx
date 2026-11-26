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
function erro(status, codigo, mensagem) {
  return resp({ estado: 'erro', codigo, mensagem }, status);
}

const ASSOCIACAO = { id: 'a1', nome: 'Associação de Jovens do Sardoal', estado: 'experimental' };
const MENU_COM = [
  { chave: 'painel', rotulo: 'Painel', estado: 'ativo', acesso: 'total' },
  { chave: 'documentos', rotulo: 'Documentos', estado: 'ativo', acesso: 'total' },
];
const MENU_SEM = [{ chave: 'painel', rotulo: 'Painel', estado: 'ativo', acesso: 'total' }];

const ROTULOS = { direcao: 'Direção', mesa_ag: 'Mesa da AG', colaborador: 'Colaborador' };

function painel(perfil, menu) {
  return {
    associacao: ASSOCIACAO,
    utilizador: { id: 'u1', nome: 'Inês Martins', email: 'ines.martins@exemplo.pt' },
    perfis: [perfil],
    painel: perfil,
    painel_titulo: 'Painel',
    perfis_detalhe: [{ chave: perfil, rotulo: ROTULOS[perfil] }],
    menu,
  };
}

const TIPOS = [
  { valor: 'ata_ag', rotulo: 'Ata da Assembleia Geral' },
  { valor: 'plano_atividades', rotulo: 'Plano de atividades' },
];
const LIMITES = {
  tamanho_maximo_bytes: 10485760,
  formatos: [
    { extensao: 'pdf', rotulo: 'PDF' },
    { extensao: 'docx', rotulo: 'DOCX' },
  ],
  titulo_maximo: 150,
};
const DOC = {
  id: 'd1',
  tipo: 'ata_ag',
  tipo_rotulo: 'Ata da Assembleia Geral',
  carregado_perfil_rotulo: 'Mesa da AG',
  titulo: 'Ata de outubro',
  nome_ficheiro: 'ata-outubro.pdf',
  formato: 'pdf',
  tamanho_bytes: 1258291,
  carregado_por: 'u2',
  carregado_por_nome: 'Rui Fernandes',
  carregado_perfil: 'mesa_ag',
  carregado_em: '2026-11-12T10:00:00Z',
};

function simular(rotas = {}, perfil = 'direcao', menu = MENU_COM) {
  const base = {
    'GET /api/eu': () => resp({ id: 'u1', nome: 'Inês Martins', associacoes: [ASSOCIACAO] }),
    'GET /api/painel': () => resp(painel(perfil, menu)),
    'GET /api/documentos': () => resp({ documentos: [DOC], tipos: TIPOS, limites: LIMITES }),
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

async function abrir() {
  render(
    <MemoryRouter initialEntries={['/documentos']}>
      <App />
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.queryByText('A carregar…')).not.toBeInTheDocument());
}

async function preencher(nome = 'ata.pdf', tamanho) {
  await userEvent.selectOptions(await screen.findByLabelText('Tipo de documento'), 'ata_ag');
  const f = new File(['conteudo'], nome, { type: 'application/pdf' });
  if (tamanho) Object.defineProperty(f, 'size', { value: tamanho });
  await userEvent.upload(screen.getByLabelText('Ficheiro'), f);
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

describe('B5 Documentos', () => {
  it('lista os documentos com tipo e quem carregou', async () => {
    simular();
    await abrir();
    expect(await screen.findByText('Carregado por Rui Fernandes (Mesa da AG) · 12 nov')).toBeInTheDocument();
    expect(screen.getByText('Ata de outubro')).toBeInTheDocument();
    expect(screen.getByText(/ata-outubro\.pdf · PDF · 1,2 MB/)).toBeInTheDocument();
    expect(screen.getByText('Use apenas documentos fictícios ou sem dados pessoais.')).toBeInTheDocument();
  });

  it('mostra o rótulo do tipo vindo da API, mesmo que não possa ser carregado por quem vê', async () => {
    const ataDirecao = { ...DOC, tipo: 'ata_direcao', tipo_rotulo: 'Ata da Direção', carregado_perfil_rotulo: 'Direção' };
    simular({ 'GET /api/documentos': () => resp({ documentos: [ataDirecao], tipos: TIPOS, limites: LIMITES }) }, 'mesa_ag');
    await abrir();
    expect(await screen.findByText('Ata da Direção')).toBeInTheDocument();
    expect(screen.queryByText('ata_direcao')).not.toBeInTheDocument();
  });

  it('Direção vê o rótulo de uma ata da AG da Mesa', async () => {
    simular();
    await abrir();
    expect(await screen.findByText('Ata da Assembleia Geral', { selector: 'p' })).toBeInTheDocument();
  });

  it('autor sem nome mostra texto alternativo sem espaços duplos', async () => {
    const orfao = { ...DOC, carregado_por_nome: null };
    simular({ 'GET /api/documentos': () => resp({ documentos: [orfao], tipos: TIPOS, limites: LIMITES }) });
    await abrir();
    expect(
      await screen.findByText('Carregado por alguém que já não está na associação (Mesa da AG) · 12 nov'),
    ).toBeInTheDocument();
  });

  it('dica, accept e limite do título vêm de limites', async () => {
    simular();
    await abrir();
    expect(await screen.findByText('PDF ou DOCX, até 10 MB')).toBeInTheDocument();
    expect(screen.getByLabelText('Ficheiro')).toHaveAttribute('accept', '.pdf,.docx');
    expect(screen.getByLabelText('Título (opcional)')).toHaveAttribute('maxlength', '150');
  });

  it('o seletor só tem os tipos da API', async () => {
    simular();
    await abrir();
    const select = await screen.findByLabelText('Tipo de documento');
    const opcoes = Array.from(select.querySelectorAll('option')).map((o) => o.textContent);
    expect(opcoes).toEqual(['Escolha o tipo', 'Ata da Assembleia Geral', 'Plano de atividades']);
  });

  it('mostra estado vazio', async () => {
    simular({ 'GET /api/documentos': () => resp({ documentos: [], tipos: TIPOS, limites: LIMITES }) });
    await abrir();
    expect(await screen.findByText('Ainda não há documentos.')).toBeInTheDocument();
  });

  it('o botão Carregar começa desativado', async () => {
    simular();
    await abrir();
    expect(await screen.findByRole('button', { name: 'Carregar' })).toBeDisabled();
  });

  it('carregar com sucesso atualiza a lista e mostra confirmação', async () => {
    let chamadas = 0;
    const novo = { ...DOC, id: 'd2', titulo: 'Plano 2027', nome_ficheiro: 'plano.pdf' };
    const mock = simular({
      'GET /api/documentos': () => {
        chamadas += 1;
        return resp({ documentos: chamadas > 1 ? [novo, DOC] : [DOC], tipos: TIPOS, limites: LIMITES });
      },
      'POST /api/documentos': () => resp({ documento: novo }, 201),
    });
    await abrir();
    await preencher('plano.pdf');
    await userEvent.click(screen.getByRole('button', { name: 'Carregar' }));
    expect(await screen.findByText('Documento "Plano 2027" carregado.')).toBeInTheDocument();
    expect(await screen.findByText('Plano 2027', { selector: 'h3' })).toBeInTheDocument();
    const envio = mock.mock.calls.find(([, o]) => o?.method === 'POST');
    expect(envio[1].body).toBeInstanceOf(FormData);
    expect(envio[1].body.get('tipo')).toBe('ata_ag');
  });

  it('mostra a mensagem da API quando o ficheiro é rejeitado (422)', async () => {
    simular({
      'POST /api/documentos': () => erro(422, 'formato_invalido', 'O ficheiro tem de ser PDF ou DOCX.'),
    });
    await abrir();
    await preencher();
    await userEvent.click(screen.getByRole('button', { name: 'Carregar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('O ficheiro tem de ser PDF ou DOCX.');
  });

  it('mostra a mensagem da API quando o ficheiro é demasiado grande (413)', async () => {
    simular({
      'POST /api/documentos': () => erro(413, 'ficheiro_demasiado_grande', 'O ficheiro excede os 10 MB.'),
    });
    await abrir();
    await preencher();
    await userEvent.click(screen.getByRole('button', { name: 'Carregar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('O ficheiro excede os 10 MB.');
  });

  it('Colaborador sem item no menu vê mensagem de sem permissão', async () => {
    const mock = simular({}, 'colaborador', MENU_SEM);
    await abrir();
    expect(await screen.findByRole('heading', { name: 'Sem permissão' })).toBeInTheDocument();
    expect(mock.mock.calls.some(([u]) => u === '/api/documentos')).toBe(false);
  });

  it('403 da API mostra mensagem de sem permissão', async () => {
    simular({ 'GET /api/documentos': () => erro(403, 'sem_permissao', 'Sem permissão.') });
    await abrir();
    expect(await screen.findByRole('heading', { name: 'Sem permissão' })).toBeInTheDocument();
  });
});

const PROPOSTAS = [
  {
    id: 'p1',
    documento_id: 'd1',
    descricao: 'Entregar o RCBE',
    data: '2026-12-31',
    trecho_origem: 'A direção compromete-se a entregar o RCBE até 31 de dezembro.',
    inferida: false,
    estado: 'pendente',
  },
  {
    id: 'p2',
    documento_id: 'd1',
    descricao: 'Renovar o seguro',
    data: '2027-03-01',
    trecho_origem: 'O seguro será renovado no início de março.',
    inferida: true,
    estado: 'pendente',
  },
];
const LIDO = { ...DOC, estado_leitura: 'lido', total_propostas: 2 };
const POR_LER = { ...DOC, estado_leitura: 'por_ler', total_propostas: 0 };
const lista = (documentos) => () => resp({ documentos, tipos: TIPOS, limites: LIMITES });

describe('B5 propostas da IA', () => {
  it('mostra etiqueta, descrição, data, trecho e "verifique" só nas inferidas', async () => {
    simular({
      'GET /api/documentos': lista([LIDO]),
      'GET /api/documentos/d1/propostas': () =>
        resp({ documento_id: 'd1', estado_leitura: 'lido', propostas: PROPOSTAS }),
    });
    await abrir();
    expect(await screen.findByText('Entregar o RCBE')).toBeInTheDocument();
    expect(screen.getAllByText('Proposta da IA')).toHaveLength(2);
    expect(screen.getByText(/31 dez 2026/)).toBeInTheDocument();
    expect(screen.getByText(/A direção compromete-se a entregar o RCBE/)).toBeInTheDocument();
    expect(screen.getAllByText('verifique')).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /^Confirmar/ })).toHaveLength(2);
  });

  it('Direção vê "Ler com IA" em documento por ler, mas não em documento lido', async () => {
    simular({ 'GET /api/documentos': lista([POR_LER]) });
    await abrir();
    expect(await screen.findByRole('button', { name: /Ler com IA/ })).toBeInTheDocument();
  });

  it('não mostra "Ler com IA" quando já foi lido', async () => {
    simular({
      'GET /api/documentos': lista([LIDO]),
      'GET /api/documentos/d1/propostas': () => resp({ propostas: PROPOSTAS }),
    });
    await abrir();
    await screen.findByText('Entregar o RCBE');
    expect(screen.queryByRole('button', { name: /Ler com IA/ })).not.toBeInTheDocument();
  });

  it('Mesa da AG só vê o botão nos documentos que carregou', async () => {
    const meu = { ...POR_LER, id: 'd2', titulo: 'Meu', carregado_por: 'u1' };
    simular({ 'GET /api/documentos': lista([POR_LER, meu]) }, 'mesa_ag');
    await abrir();
    const botoes = await screen.findAllByRole('button', { name: /Ler com IA/ });
    expect(botoes).toHaveLength(1);
    expect(botoes[0]).toHaveAccessibleName('Ler com IA Meu');
  });

  it('Colaborador não vê o botão nem a secção', async () => {
    simular({ 'GET /api/documentos': lista([POR_LER]) }, 'colaborador');
    await abrir();
    await screen.findByText('Ata de outubro');
    expect(screen.queryByRole('button', { name: /Ler com IA/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Propostas da IA' })).not.toBeInTheDocument();
  });

  it('mostra "A ler…", bloqueia duplo clique e depois mostra as propostas', async () => {
    let concluir;
    const mock = simular({
      'GET /api/documentos': lista([POR_LER]),
      'POST /api/documentos/d1/ler': () =>
        new Promise((r) => {
          concluir = () =>
            r(resp({ estado: 'ok', documento_id: 'd1', estado_leitura: 'lido', propostas: PROPOSTAS }));
        }),
    });
    await abrir();
    const botao = await screen.findByRole('button', { name: /Ler com IA/ });
    await userEvent.click(botao);
    await userEvent.click(botao);
    expect(await screen.findByRole('button', { name: /A ler/ })).toBeDisabled();
    expect(mock.mock.calls.filter(([, o]) => o?.method === 'POST')).toHaveLength(1);
    concluir();
    expect(await screen.findByText('Entregar o RCBE')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Ler com IA/ })).not.toBeInTheDocument();
  });

  it('erro da API mostra "Não foi possível ler o documento." sem propostas', async () => {
    simular({
      'GET /api/documentos': lista([POR_LER]),
      'POST /api/documentos/d1/ler': () => erro(502, 'gemini_falhou', 'Falha do serviço.'),
    });
    await abrir();
    await userEvent.click(await screen.findByRole('button', { name: /Ler com IA/ }));
    expect(await screen.findByText('Não foi possível ler o documento.')).toBeInTheDocument();
    expect(screen.queryByText('Proposta da IA')).not.toBeInTheDocument();
  });

  it('documento com leitura falhada mostra o erro ao abrir o ecrã', async () => {
    simular({ 'GET /api/documentos': lista([{ ...DOC, estado_leitura: 'falhou', total_propostas: 0 }]) });
    await abrir();
    expect(await screen.findByText('Não foi possível ler o documento.')).toBeInTheDocument();
  });

  it('PDF digitalizado mostra a mensagem do servidor', async () => {
    simular({
      'GET /api/documentos': lista([POR_LER]),
      'POST /api/documentos/d1/ler': () =>
        erro(422, 'sem_texto', 'O PDF parece digitalizado e não tem texto legível.'),
    });
    await abrir();
    await userEvent.click(await screen.findByRole('button', { name: /Ler com IA/ }));
    expect(await screen.findByText('Não foi possível ler o documento.')).toBeInTheDocument();
    expect(screen.getByText('O PDF parece digitalizado e não tem texto legível.')).toBeInTheDocument();
  });

  it('leitura sem propostas mostra mensagem própria', async () => {
    simular({
      'GET /api/documentos': lista([POR_LER]),
      'POST /api/documentos/d1/ler': () =>
        resp({ estado: 'ok', documento_id: 'd1', estado_leitura: 'lido', propostas: [] }),
    });
    await abrir();
    await userEvent.click(await screen.findByRole('button', { name: /Ler com IA/ }));
    expect(await screen.findByText('A IA não encontrou prazos neste documento.')).toBeInTheDocument();
  });
});

describe('B5 decidir propostas', () => {
  const GET_PROPOSTAS = (itens = PROPOSTAS) => () =>
    resp({ documento_id: 'd1', estado_leitura: 'lido', propostas: itens });
  const base = (extra = {}) => ({
    'GET /api/documentos': lista([LIDO]),
    'GET /api/documentos/d1/propostas': GET_PROPOSTAS(),
    ...extra,
  });

  it('confirmar cria o prazo, tira a proposta da lista e mostra quem confirmou', async () => {
    const mock = simular(
      base({
        'POST /api/documentos/d1/propostas/p1/confirmar': () =>
          resp(
            {
              prazo: {
                id: 'z1',
                descricao: 'Entregar o RCBE',
                data: '2026-12-31',
                confirmado_por_nome: 'Inês Martins',
                confirmado_perfil_rotulo: 'Direção',
              },
              proposta: {},
            },
            201,
          ),
      }),
    );
    await abrir();
    await userEvent.click(await screen.findByRole('button', { name: 'Confirmar Entregar o RCBE' }));
    expect(await screen.findByText(/confirmado por Inês Martins \(Direção\)/)).toBeInTheDocument();
    expect(screen.getByText(/31 dez 2026\) confirmado/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Confirmar Entregar o RCBE' })).not.toBeInTheDocument();
    expect(screen.getByText('Renovar o seguro')).toBeInTheDocument();
    expect(mock.mock.calls.some(([u, o]) => u.endsWith('/p1/confirmar') && o.method === 'POST')).toBe(true);
  });

  it('rejeitar tira a proposta da lista e mostra a confirmação', async () => {
    simular(base({ 'POST /api/documentos/d1/propostas/p2/rejeitar': () =>
          resp({ proposta: { decidido_por_nome: 'Inês Martins', decidido_perfil_rotulo: 'Direção' } }),
      }));
    await abrir();
    await userEvent.click(await screen.findByRole('button', { name: 'Rejeitar Renovar o seguro' }));
    expect(await screen.findByText(/Proposta "Renovar o seguro" rejeitada por Inês Martins \(Direção\)/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Rejeitar Renovar o seguro' })).not.toBeInTheDocument();
    expect(screen.getByText('Entregar o RCBE')).toBeInTheDocument();
  });

  it('editar e guardar altera a proposta e o "verifique" desaparece', async () => {
    const mock = simular(
      base({
        'PATCH /api/documentos/d1/propostas/p2': () =>
          resp({
            proposta: { ...PROPOSTAS[1], descricao: 'Renovar o seguro da sede', data: '2027-03-15', inferida: false },
          }),
      }),
    );
    await abrir();
    expect(await screen.findByText('verifique')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Editar Renovar o seguro' }));
    const descricao = screen.getByLabelText('Descrição');
    expect(descricao).toHaveFocus();
    await userEvent.clear(descricao);
    await userEvent.type(descricao, 'Renovar o seguro da sede');
    fireEvent.change(screen.getByLabelText('Data'), { target: { value: '2027-03-15' } });
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByText('Renovar o seguro da sede')).toBeInTheDocument();
    expect(screen.getByText(/15 mar 2027/)).toBeInTheDocument();
    expect(screen.queryByText('verifique')).not.toBeInTheDocument();
    const corpo = JSON.parse(mock.mock.calls.find(([, o]) => o?.method === 'PATCH')[1].body);
    expect(corpo).toEqual({ descricao: 'Renovar o seguro da sede', data: '2027-03-15' });
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Editar Renovar o seguro da sede' })).toHaveFocus(),
    );
  });

  it('validação local e erros por campo da API', async () => {
    simular(
      base({
        'PATCH /api/documentos/d1/propostas/p1': () =>
          resp(
            {
              estado: 'erro',
              codigo: 'dados_invalidos',
              mensagem: 'Dados inválidos.',
              campos: { data: 'A data não pode ser anterior a hoje.' },
            },
            400,
          ),
      }),
    );
    await abrir();
    await userEvent.click(await screen.findByRole('button', { name: 'Editar Entregar o RCBE' }));
    await userEvent.clear(screen.getByLabelText('Descrição'));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByText('Indique a descrição do prazo.')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Descrição'), 'Entregar o RCBE');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByText('A data não pode ser anterior a hoje.')).toBeInTheDocument();
    expect(screen.getByLabelText('Data')).toHaveAttribute('aria-invalid', 'true');
  });

  it('Colaborador não vê botões de decisão', async () => {
    simular(base(), 'colaborador');
    await abrir();
    await screen.findByText('Ata de outubro');
    expect(screen.queryByRole('button', { name: /^(Confirmar|Editar|Rejeitar)/ })).not.toBeInTheDocument();
  });

  it('Mesa da AG não vê botões em documento de outra pessoa', async () => {
    simular(base(), 'mesa_ag');
    await abrir();
    await screen.findByText('Entregar o RCBE');
    expect(screen.queryByRole('button', { name: /^Confirmar/ })).not.toBeInTheDocument();
  });

  it('Mesa da AG vê botões no documento que carregou', async () => {
    simular({ ...base(), 'GET /api/documentos': lista([{ ...LIDO, carregado_por: 'u1' }]) }, 'mesa_ag');
    await abrir();
    expect(await screen.findAllByRole('button', { name: /^Rejeitar/ })).toHaveLength(2);
  });

  it('409 mostra a mensagem e atualiza a lista', async () => {
    let chamadas = 0;
    simular(
      base({
        'GET /api/documentos/d1/propostas': () => {
          chamadas += 1;
          return resp({ propostas: chamadas > 1 ? [PROPOSTAS[1]] : PROPOSTAS });
        },
        'POST /api/documentos/d1/propostas/p1/confirmar': () =>
          erro(409, 'proposta_ja_decidida', 'Esta proposta já foi decidida.'),
      }),
    );
    await abrir();
    await userEvent.click(await screen.findByRole('button', { name: 'Confirmar Entregar o RCBE' }));
    expect(await screen.findByText('Esta proposta já foi decidida.')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Confirmar Entregar o RCBE' })).not.toBeInTheDocument(),
    );
  });

  it('403 mostra mensagem de sem permissão', async () => {
    simular(
      base({ 'POST /api/documentos/d1/propostas/p1/rejeitar': () => erro(403, 'sem_permissao', 'Sem permissão.') }),
    );
    await abrir();
    await userEvent.click(await screen.findByRole('button', { name: 'Rejeitar Entregar o RCBE' }));
    expect(await screen.findByText('Não tem permissão para decidir as propostas deste documento.')).toBeInTheDocument();
  });

  it('bloqueia duplo clique enquanto a decisão está a decorrer', async () => {
    let concluir;
    const mock = simular(
      base({
        'POST /api/documentos/d1/propostas/p1/rejeitar': () =>
          new Promise((r) => {
            concluir = () => r(resp({ proposta: {} }));
          }),
      }),
    );
    await abrir();
    const botao = await screen.findByRole('button', { name: 'Rejeitar Entregar o RCBE' });
    await userEvent.click(botao);
    await userEvent.click(botao);
    expect(botao).toBeDisabled();
    expect(mock.mock.calls.filter(([, o]) => o?.method === 'POST')).toHaveLength(1);
    concluir();
    expect(await screen.findByText(/rejeitada/)).toBeInTheDocument();
  });
});

describe('B5 eliminar documentos', () => {
  const ELIMINAVEL = { ...DOC, pode_eliminar: true, total_prazos: 2 };
  const abrirConfirmacao = async () =>
    userEvent.click(await screen.findByRole('button', { name: 'Eliminar Ata de outubro' }));

  it('não mostra o botão quando a API diz que não pode eliminar', async () => {
    simular({ 'GET /api/documentos': lista([{ ...DOC, pode_eliminar: false }]) });
    await abrir();
    await screen.findByText('Ata de outubro');
    expect(screen.queryByRole('button', { name: /Eliminar/ })).not.toBeInTheDocument();
  });

  it('pede confirmação, avisa dos prazos e cancelar não apaga nada', async () => {
    const mock = simular({ 'GET /api/documentos': lista([ELIMINAVEL]) });
    await abrir();
    await abrirConfirmacao();
    expect(screen.getByText(/^2 prazos confirmados/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('button', { name: 'Eliminar definitivamente' })).not.toBeInTheDocument();
    expect(mock.mock.calls.some(([, o]) => o?.method === 'DELETE')).toBe(false);
  });

  it('elimina depois de confirmar e retira o documento da lista', async () => {
    simular({
      'GET /api/documentos': lista([ELIMINAVEL]),
      'DELETE /api/documentos/d1': () => resp({ estado: 'ok', documento_id: 'd1' }),
    });
    await abrir();
    await abrirConfirmacao();
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar definitivamente' }));
    expect(await screen.findByText('Documento "Ata de outubro" eliminado.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Ata de outubro' })).not.toBeInTheDocument();
    expect(screen.getByText('Ainda não há documentos.')).toBeInTheDocument();
  });

  it('se falhar, o documento fica e mostra a mensagem do servidor', async () => {
    simular({
      'GET /api/documentos': lista([ELIMINAVEL]),
      'DELETE /api/documentos/d1': () => erro(403, 'sem_permissao', 'Não tem permissão para eliminar este documento.'),
    });
    await abrir();
    await abrirConfirmacao();
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar definitivamente' }));
    expect(await screen.findByText('Não tem permissão para eliminar este documento.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ata de outubro' })).toBeInTheDocument();
  });
});
