import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({ sessao: null }));
const auth = vi.hoisted(() => ({}));

vi.mock('./supabase.js', () => ({ supabase: { auth } }));

import App from './App.jsx';
import { formatarData, somarAnos } from './registo/datas.js';

const SESSAO = { access_token: 'token-ficticio', user: { id: 'u1', email: 'ines.martins@exemplo.pt' } };

const ASSOCIACAO = {
  id: 'a1',
  nome: 'Associação de Jovens do Sardoal',
  estado: 'experimental',
  fim_experimental: '2026-11-30',
  perfis: ['direcao'],
  admin_conta: true,
};
const EU_COM = { id: 'u1', email: 'ines.martins@exemplo.pt', nome: 'Inês Martins', associacoes: [ASSOCIACAO] };
const EU_SEM = { ...EU_COM, associacoes: [] };

const PLANOS = [
  { id: 'p1', nome: 'Normal', preco_anual: 200, perfis_permitidos: ['direcao'], max_contas: 3 },
  {
    id: 'p2',
    nome: 'Premium',
    preco_anual: 300,
    perfis_permitidos: ['direcao', 'mesa_ag', 'colaborador'],
    max_contas: null,
  },
];
const PAINEL = {
  associacao: {
    id: 'a1',
    nome: 'Associação de Jovens do Sardoal',
    estado: 'experimental',
    fim_experimental: '2026-11-30',
  },
  utilizador: { id: 'u1', nome: 'Inês Martins', email: 'ines.martins@exemplo.pt' },
  perfis: ['direcao'],
  painel: 'direcao',
  painel_titulo: 'Painel da Direção',
  perfis_detalhe: [{ chave: 'direcao', rotulo: 'Direção' }],
  menu: [{ chave: 'painel', rotulo: 'Painel', estado: 'ativo', acesso: 'total' }],
};
const CONCELHOS = [{ id: 'c1', nome: 'Sardoal', distrito: 'Santarém' }];

function resposta(corpo, status = 200) {
  return { ok: status < 400, status, json: async () => corpo };
}

let euAtual;
let post;
let falharEu;

beforeEach(() => {
  estado.sessao = SESSAO;
  euAtual = EU_SEM;
  falharEu = false;
  auth.getSession = vi.fn(async () => ({ data: { session: estado.sessao } }));
  auth.onAuthStateChange = vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } }));
  auth.signOut = vi.fn(async () => ({ error: null }));
  post = vi.fn(async () => {
    euAtual = EU_COM;
    return resposta({ associacao: ASSOCIACAO }, 201);
  });
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url, opcoes) => {
      if (url === '/api/saude') return resposta({ estado: 'ok' });
      if (url === '/api/eu') {
        return falharEu
          ? resposta({ estado: 'erro', mensagem: 'Base de dados em manutenção.' }, 503)
          : resposta(euAtual);
      }
      if (url === '/api/painel') return resposta(PAINEL);
      if (url === '/api/planos') return resposta({ planos: PLANOS });
      if (url === '/api/concelhos') return resposta({ concelhos: CONCELHOS });
      if (url === '/api/associacoes') return post(opcoes);
      throw new Error(`pedido inesperado ${url}`);
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function abrir(caminho) {
  render(
    <MemoryRouter initialEntries={[caminho]}>
      <App />
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.queryByText('A carregar…')).not.toBeInTheDocument());
}

async function preencherPasso1(nif = '501 234 560') {
  await userEvent.type(await screen.findByLabelText('Nome da associação'), 'Associação de Jovens do Sardoal');
  await userEvent.type(screen.getByLabelText('NIF (NIPC)'), nif);
  await userEvent.selectOptions(screen.getByLabelText('Concelho da sede'), 'c1');
  fireEvent.change(screen.getByLabelText('Início do mandato'), { target: { value: '2025-03-15' } });
}

const continuar = () => userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
const concluir = () =>
  userEvent.click(screen.getByRole('button', { name: 'Convidar mais tarde e concluir' }));

async function ateAoPasso3() {
  await abrir('/registo');
  await preencherPasso1();
  await continuar();
  await userEvent.click(await screen.findByLabelText(/Normal/));
  await continuar();
  expect(await screen.findByText('Quem vai usar a AssocIA consigo?')).toBeInTheDocument();
}

describe('guardas de rota', () => {
  it('sem associação, "/" leva a "/registo"', async () => {
    await abrir('/');
    expect(await screen.findByRole('heading', { name: 'Fale-nos da sua associação' })).toBeInTheDocument();
  });

  it('com associação, "/registo" leva a "/"', async () => {
    euAtual = EU_COM;
    await abrir('/registo');
    expect(await screen.findByText('Associação: Associação de Jovens do Sardoal')).toBeInTheDocument();
    expect(screen.getByText('Período experimental até 30 nov 2026')).toBeInTheDocument();
  });

  it('503 em /api/eu mostra o erro e "Tentar novamente" sem terminar a sessão', async () => {
    euAtual = EU_COM;
    falharEu = true;
    await abrir('/');
    expect(await screen.findByRole('alert')).toHaveTextContent('Base de dados em manutenção.');
    expect(auth.signOut).not.toHaveBeenCalled();
    falharEu = false;
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByText('Associação: Associação de Jovens do Sardoal')).toBeInTheDocument();
  });
});

describe('passo Associação', () => {
  it('valida o NIF e aceita espaços', async () => {
    await abrir('/registo');
    await preencherPasso1('12345');
    await continuar();
    expect(await screen.findByText('O NIF deve ter 9 dígitos.')).toBeInTheDocument();
    const nif = screen.getByLabelText('NIF (NIPC)');
    await userEvent.clear(nif);
    await userEvent.type(nif, '501234561');
    await continuar();
    expect(await screen.findByText('O NIF não é válido.')).toBeInTheDocument();
    await userEvent.clear(nif);
    await userEvent.type(nif, '501 234 560');
    await continuar();
    expect(await screen.findByRole('heading', { name: 'Escolha o plano da sua associação' })).toBeInTheDocument();
  });

  it('mostra as validações e calcula o fim do mandato', async () => {
    await abrir('/registo');
    await continuar();
    expect(await screen.findByText('Escolha um concelho.')).toBeInTheDocument();
    expect(screen.getByText('Indique uma data de início válida.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Início do mandato'), { target: { value: '2025-03-15' } });
    expect(screen.getByText('15 mar 2027')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Duração do mandato'), '4');
    expect(screen.getByText('15 mar 2029')).toBeInTheDocument();
  });
});

describe('validação cedo no passo Associação', () => {
  it('rejeita nomes com 1 e com 121 caracteres e aceita 2', async () => {
    await abrir('/registo');
    await preencherPasso1();
    const nome = screen.getByLabelText('Nome da associação');
    await userEvent.clear(nome);
    await userEvent.type(nome, 'A');
    await continuar();
    expect(await screen.findByText('Indique o nome da associação.')).toBeInTheDocument();
    fireEvent.change(nome, { target: { value: 'a'.repeat(121) } });
    await continuar();
    expect(await screen.findByText('O nome deve ter no máximo 120 caracteres.')).toBeInTheDocument();
    expect(nome).toHaveAttribute('aria-invalid', 'true');
    fireEvent.change(nome, { target: { value: 'AB' } });
    await continuar();
    expect(await screen.findByRole('heading', { name: 'Escolha o plano da sua associação' })).toBeInTheDocument();
  });

  it('rejeita datas fora do intervalo e fins depois de 2100', async () => {
    await abrir('/registo');
    await preencherPasso1();
    const inicio = screen.getByLabelText('Início do mandato');
    expect(inicio).toHaveAttribute('min', '1900-01-01');
    expect(inicio).toHaveAttribute('max', '2100-12-31');
    fireEvent.change(inicio, { target: { value: '1899-12-31' } });
    await continuar();
    expect(await screen.findByText('Indique uma data de início válida.')).toBeInTheDocument();
    fireEvent.change(inicio, { target: { value: '2101-01-01' } });
    await continuar();
    expect(await screen.findByText('Indique uma data de início válida.')).toBeInTheDocument();
    fireEvent.change(inicio, { target: { value: '2099-06-01' } });
    await continuar();
    expect(await screen.findByText('O fim do mandato não pode passar de 31 dez 2100.')).toBeInTheDocument();
    expect(screen.getByText('1 jun 2101')).toHaveAttribute('aria-describedby', 'erro-fim');
  });
});

describe('passo Plano', () => {
  it('mostra os planos da API, exige escolha e "Voltar" mantém os dados', async () => {
    await abrir('/registo');
    await preencherPasso1();
    await continuar();
    expect(await screen.findByText('200,00 €')).toBeInTheDocument();
    expect(screen.getByText('Até 3 contas pessoais')).toBeInTheDocument();
    expect(screen.getByText('Contas ilimitadas')).toBeInTheDocument();
    expect(screen.getByText('Perfil Direção')).toBeInTheDocument();
    expect(screen.getByText('Perfis: Direção, Mesa da AG e Colaborador')).toBeInTheDocument();
    expect(screen.queryByText(/Recomendado/)).not.toBeInTheDocument();
    await continuar();
    expect(await screen.findByText('Escolha um plano.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(screen.getByLabelText('Nome da associação')).toHaveValue('Associação de Jovens do Sardoal');
    expect(screen.getByLabelText('NIF (NIPC)')).toHaveValue('501 234 560');
    expect(screen.getByLabelText('Concelho da sede')).toHaveValue('c1');
    expect(screen.getByText('15 mar 2027')).toBeInTheDocument();
  });
});

describe('passo Equipa e conclusão', () => {
  it('mostra o cartão da própria pessoa e passa o foco para o título', async () => {
    await ateAoPasso3();
    expect(screen.getByRole('heading', { name: 'Quem vai usar a AssocIA consigo?' })).toHaveFocus();
    expect(screen.getByText('Inês Martins (você)')).toBeInTheDocument();
    expect(screen.getByText('ines.martins@exemplo.pt')).toBeInTheDocument();
    expect(screen.getByText('Direção')).toBeInTheDocument();
    expect(screen.getByText('Administrador da conta')).toBeInTheDocument();
    expect(screen.getByText('IM')).toBeInTheDocument();
    expect(screen.getByText(/Convida a equipa por email depois de concluir/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(screen.getByRole('heading', { name: 'Escolha o plano da sua associação' })).toHaveFocus();
  });

  it('envia o POST certo e vai para "/" com o período experimental', async () => {
    await ateAoPasso3();
    await concluir();
    expect(await screen.findByText('Período experimental até 30 nov 2026')).toBeInTheDocument();
    expect(post).toHaveBeenCalledTimes(1);
    expect(JSON.parse(post.mock.calls[0][0].body)).toEqual({
      nome: 'Associação de Jovens do Sardoal',
      nif: '501234560',
      concelho_id: 'c1',
      plano_id: 'p1',
      inicio_mandato: '2025-03-15',
      fim_mandato: '2027-03-15',
    });
  });

  it('409 do NIF volta ao passo 1 com a mensagem', async () => {
    const mensagem =
      'Já existe uma associação registada com este NIF. Se a associação é sua, contacte a equipa AssocIA.';
    post.mockImplementation(async () => resposta({ estado: 'erro', mensagem, campos: { nif: mensagem } }, 409));
    await ateAoPasso3();
    await concluir();
    expect(await screen.findByRole('heading', { name: 'Fale-nos da sua associação' })).toBeInTheDocument();
    expect(screen.getAllByText(mensagem).length).toBeGreaterThan(0);
    expect(screen.getByLabelText('Nome da associação')).toHaveValue('Associação de Jovens do Sardoal');
  });

  it('409 "já tem associação" vai para "/"', async () => {
    post.mockImplementation(async () => {
      euAtual = EU_COM;
      return resposta(
        { estado: 'erro', mensagem: 'Já tem uma associação registada.', codigo: 'ja_tem_associacao' },
        409,
      );
    });
    await ateAoPasso3();
    await concluir();
    expect(await screen.findByText('Associação: Associação de Jovens do Sardoal')).toBeInTheDocument();
  });

  it('503 ao concluir mostra a mensagem e mantém o passo', async () => {
    post.mockImplementation(async () => resposta({ estado: 'erro', mensagem: 'Serviço em manutenção.' }, 503));
    await ateAoPasso3();
    await concluir();
    expect(await screen.findByRole('alert')).toHaveTextContent('Serviço em manutenção.');
    expect(screen.getByText('Quem vai usar a AssocIA consigo?')).toBeInTheDocument();
  });
});

describe('datas em português', () => {
  it('formata e soma datas', () => {
    expect(formatarData('2026-10-09', { comAno: false })).toBe('9 out');
    expect(formatarData('2026-12-31')).toBe('31 dez 2026');
    expect(formatarData('2027-03-15')).toBe('15 mar 2027');
    expect(somarAnos('2025-03-15', 2)).toBe('2027-03-15');
    expect(somarAnos('2024-02-29', 1)).toBe('2025-02-28');
  });
});
