import { render, screen, waitFor, within } from '@testing-library/react';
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

const ASSOCIACAO = { id: 'a1', nome: 'Associação de Jovens do Sardoal', estado: 'experimental' };
const MENU = [
  { chave: 'painel', rotulo: 'Painel', estado: 'ativo', acesso: 'total' },
  { chave: 'socios', rotulo: 'Sócios e quotas', estado: 'ativo', acesso: 'total' },
];

function painel(perfil) {
  return {
    associacao: ASSOCIACAO,
    utilizador: { id: 'u1', nome: 'Inês Martins', email: 'ines.martins@exemplo.pt' },
    perfis: [perfil],
    painel: perfil,
    painel_titulo: 'Painel',
    perfis_detalhe: [{ chave: perfil, rotulo: perfil }],
    menu: MENU,
  };
}

const ANA = {
  id: 's1', numero: 1, nome: 'Ana Costa', email: 'ana.costa@exemplo.pt', telemovel: '910000001',
  data_entrada: '2024-03-15', estado: 'ativo', quota_em_dia: true, com_voto: true,
};
const BRUNO = {
  id: 's2', numero: 2, nome: 'Bruno Dias', email: null, telemovel: null,
  data_entrada: '2025-01-10', estado: 'ativo', quota_em_dia: false, com_voto: false,
};
const MANDATO = { inicio: '2025-03-15', fim: '2027-03-15' };
const QUOTA_PAGA = { mandato: MANDATO, paga: true, valor: 10, data_pagamento: '2025-04-02' };
const QUOTA_ATRASO = { mandato: MANDATO, paga: false, valor: null, data_pagamento: null };

function simular(rotas = {}, perfil = 'direcao') {
  const base = {
    'GET /api/eu': () => resp({ id: 'u1', nome: 'Inês Martins', associacoes: [ASSOCIACAO] }),
    'GET /api/painel': () => resp(painel(perfil)),
    'GET /api/socios': () => resp({ socios: [ANA, BRUNO], total: 2 }),
    'GET /api/socios/s1': () => resp({ socio: ANA, quota: QUOTA_PAGA }),
    'GET /api/socios/s2': () => resp({ socio: BRUNO, quota: QUOTA_ATRASO }),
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

async function abrir(rota = '/socios') {
  render(
    <MemoryRouter initialEntries={[rota]}>
      <App />
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.queryByText('A carregar…')).not.toBeInTheDocument());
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

describe('B9 Sócios: lista', () => {
  it('lista os sócios com número, quota e direito a voto', async () => {
    simular();
    await abrir();
    expect(await screen.findByRole('link', { name: 'Ana Costa' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Bruno Dias' })).toBeInTheDocument();
    expect(screen.getByText('Sócio n.º 1')).toBeInTheDocument();
    expect(screen.getByText('Quota em dia')).toBeInTheDocument();
    expect(screen.getByText('Quota em atraso')).toBeInTheDocument();
    const linhas = screen.getAllByRole('listitem');
    expect(within(linhas[0]).getByText('Com direito a voto')).toBeInTheDocument();
    expect(within(linhas[1]).queryByText('Com direito a voto')).not.toBeInTheDocument();
  });

  it('pesquisa envia o texto à API', async () => {
    const mock = simular({ 'GET /api/socios?pesquisa=ana': () => resp({ socios: [ANA], total: 1 }) });
    await abrir();
    await userEvent.type(await screen.findByLabelText('Pesquisar por nome ou número'), 'ana');
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Bruno Dias' })).not.toBeInTheDocument());
    expect(screen.getByRole('link', { name: 'Ana Costa' })).toBeInTheDocument();
    expect(mock).toHaveBeenCalledWith('/api/socios?pesquisa=ana', expect.anything());
  });

  it('filtro "com direito a voto" envia com_voto=true', async () => {
    const mock = simular({ 'GET /api/socios?com_voto=true': () => resp({ socios: [ANA], total: 1 }) });
    await abrir();
    await userEvent.click(await screen.findByLabelText('Com direito a voto'));
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Bruno Dias' })).not.toBeInTheDocument());
    expect(mock).toHaveBeenCalledWith('/api/socios?com_voto=true', expect.anything());
  });

  it('sem resultados mostra "Nenhum sócio encontrado."', async () => {
    simular({ 'GET /api/socios': () => resp({ socios: [], total: 0 }) });
    await abrir();
    expect(await screen.findByText('Nenhum sócio encontrado.')).toBeInTheDocument();
  });

  it('falha da API mostra a mensagem e "Tentar novamente"', async () => {
    simular({ 'GET /api/socios': () => resp({ estado: 'erro', mensagem: 'Falhou.' }, 500) });
    await abrir();
    expect(await screen.findByText('Falhou.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
  });

  it('Direção vê "Novo sócio"', async () => {
    simular();
    await abrir();
    expect(await screen.findByRole('link', { name: 'Novo sócio' })).toBeInTheDocument();
  });

  it.each(['mesa_ag', 'colaborador'])('%s não vê "Novo sócio"', async (perfil) => {
    simular({}, perfil);
    await abrir();
    await screen.findByRole('link', { name: 'Ana Costa' });
    expect(screen.queryByRole('link', { name: 'Novo sócio' })).not.toBeInTheDocument();
  });
});

describe('B10 Sócios: ficha', () => {
  it('mostra a ficha e a quota paga com valor e data', async () => {
    simular();
    await abrir('/socios/s1');
    expect(await screen.findByRole('heading', { name: 'Ana Costa' })).toBeInTheDocument();
    expect(screen.getByText('15 mar 2024')).toBeInTheDocument();
    expect(screen.getByText('Mandato de 15 mar 2025 a 15 mar 2027')).toBeInTheDocument();
    expect(screen.getByText('Quota paga')).toBeInTheDocument();
    expect(screen.getByText(/10,00\s€ em 2 abr 2025/)).toBeInTheDocument();
  });

  it('mostra "Em atraso" quando a quota não está paga', async () => {
    simular();
    await abrir('/socios/s2');
    expect(await screen.findByText('Em atraso')).toBeInTheDocument();
    expect(screen.queryByText('Quota paga')).not.toBeInTheDocument();
  });

  it('sem mandato avisa que faltam as datas', async () => {
    simular({
      'GET /api/socios/s1': () =>
        resp({ socio: ANA, quota: { mandato: null, paga: false, valor: null, data_pagamento: null } }),
    });
    await abrir('/socios/s1');
    expect(await screen.findByText(/ainda não tem as datas do mandato/)).toBeInTheDocument();
    expect(screen.queryByText('Em atraso')).not.toBeInTheDocument();
  });

  it('Direção edita e vê os erros de campo da API', async () => {
    const mock = simular({
      'PUT /api/socios/s1': () =>
        resp({ estado: 'erro', codigo: 'dados_invalidos', mensagem: 'Dados inválidos.', campos: { email: 'Email inválido.' } }, 400),
    });
    await abrir('/socios/s1');
    await userEvent.click(await screen.findByRole('button', { name: 'Editar' }));
    const form = screen.getByRole('form', { name: 'Editar sócio' });
    await userEvent.click(within(form).getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByText('Email inválido.')).toBeInTheDocument();
    const put = mock.mock.calls.find(([, o]) => o?.method === 'PUT');
    expect(JSON.parse(put[1].body)).toMatchObject({ numero: 1, nome: 'Ana Costa', estado: 'ativo' });
  });

  it('Direção cria um sócio e segue para a ficha', async () => {
    simular({
      'POST /api/socios': () => resp({ socio: ANA }, 201),
    });
    await abrir('/socios/novo');
    await userEvent.type(await screen.findByLabelText('Número de sócio'), '1');
    await userEvent.type(screen.getByLabelText('Nome'), 'Ana Costa');
    await userEvent.type(screen.getByLabelText('Data de entrada'), '2024-03-15');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByRole('heading', { name: 'Ana Costa' })).toBeInTheDocument();
  });

  it('número repetido aparece no campo número', async () => {
    simular({
      'POST /api/socios': () =>
        resp({ estado: 'erro', codigo: 'numero_repetido', mensagem: 'Esse número já existe.' }, 409),
    });
    await abrir('/socios/novo');
    await userEvent.type(await screen.findByLabelText('Número de sócio'), '1');
    await userEvent.type(screen.getByLabelText('Nome'), 'Ana Costa');
    await userEvent.type(screen.getByLabelText('Data de entrada'), '2024-03-15');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByLabelText('Número de sócio')).toHaveAccessibleDescription('Esse número já existe.');
  });

  it.each(['mesa_ag', 'colaborador'])('%s só lê: sem botão Editar', async (perfil) => {
    simular({}, perfil);
    await abrir('/socios/s1');
    expect(await screen.findByRole('heading', { name: 'Ana Costa' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
  });

  it.each(['mesa_ag', 'colaborador'])('%s não abre /socios/novo', async (perfil) => {
    simular({}, perfil);
    await abrir('/socios/novo');
    expect(await screen.findByText('Não tem permissão para guardar sócios.')).toBeInTheDocument();
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
  });
});

const QUOTAS = {
  mandato: MANDATO,
  mandato_definido: true,
  valor_quota: 10,
  pode_editar: true,
  socios_em_atraso: [{ id: 's2', numero: 2, nome: 'Bruno Dias' }],
  total_em_atraso: 1,
};

describe('B11 Quotas', () => {
  it('mostra mandato, valor e sócios em atraso', async () => {
    simular({ 'GET /api/quotas': () => resp(QUOTAS) });
    await abrir('/quotas');
    expect(await screen.findByText('15 mar 2025 a 15 mar 2027')).toBeInTheDocument();
    expect(screen.getByText(/Quota de 10,00\s€/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Bruno Dias' })).toBeInTheDocument();
    expect(screen.getByText('Sócio n.º 2')).toBeInTheDocument();
  });

  it('regista o pagamento sem enviar o valor e o sócio sai da lista', async () => {
    let atraso = true;
    const mock = simular({
      'GET /api/quotas': () => resp({ ...QUOTAS, socios_em_atraso: atraso ? QUOTAS.socios_em_atraso : [], total_em_atraso: atraso ? 1 : 0 }),
      'POST /api/quotas/pagamentos': () => {
        atraso = false;
        return resp({ pagamento: { id: 'p1' } }, 201);
      },
    });
    await abrir('/quotas');
    await userEvent.click(await screen.findByRole('button', { name: 'Registar pagamento de Bruno Dias' }));
    expect(await screen.findByText('Todos os sócios têm a quota em dia')).toBeInTheDocument();
    const post = mock.mock.calls.find(([, o]) => o?.method === 'POST');
    const corpo = JSON.parse(post[1].body);
    expect(corpo.socio_id).toBe('s2');
    expect(corpo).not.toHaveProperty('valor');
    expect(corpo.data_pagamento).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('pagamento duplicado mostra mensagem', async () => {
    simular({
      'GET /api/quotas': () => resp(QUOTAS),
      'POST /api/quotas/pagamentos': () =>
        resp({ estado: 'erro', codigo: 'pagamento_duplicado', mensagem: 'Este sócio já pagou a quota deste mandato.' }, 409),
    });
    await abrir('/quotas');
    await userEvent.click(await screen.findByRole('button', { name: 'Registar pagamento de Bruno Dias' }));
    expect(await screen.findByText('Este sócio já pagou a quota deste mandato.')).toBeInTheDocument();
  });

  it('sem finanças: lista sem botões de escrita e sem formulário', async () => {
    simular({ 'GET /api/quotas': () => resp({ ...QUOTAS, pode_editar: false }) });
    await abrir('/quotas');
    expect(await screen.findByRole('link', { name: 'Bruno Dias' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Registar pagamento/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Mandato e valor da quota' })).not.toBeInTheDocument();
    expect(screen.getByText(/Não tem acesso às finanças/)).toBeInTheDocument();
  });

  it('sem mandato pede as datas e não permite registar', async () => {
    simular({
      'GET /api/quotas': () =>
        resp({ ...QUOTAS, mandato: null, mandato_definido: false, valor_quota: null, socios_em_atraso: [], total_em_atraso: 0 }),
    });
    await abrir('/quotas');
    expect(await screen.findByText(/Preencha as datas do mandato/)).toBeInTheDocument();
    expect(screen.getByRole('form', { name: 'Mandato e valor da quota' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Registar pagamento/ })).not.toBeInTheDocument();
  });

  it('guarda o mandato e mostra erros de campo e de mandato com pagamentos', async () => {
    const mock = simular({
      'GET /api/quotas': () => resp(QUOTAS),
      'PUT /api/quotas/mandato': () =>
        resp({ estado: 'erro', codigo: 'mandato_com_pagamentos', mensagem: 'O mandato já tem pagamentos.' }, 409),
    });
    await abrir('/quotas');
    await userEvent.click(await screen.findByRole('button', { name: 'Guardar mandato' }));
    expect(await screen.findByText('O mandato já tem pagamentos.')).toBeInTheDocument();
    const put = mock.mock.calls.find(([, o]) => o?.method === 'PUT');
    expect(JSON.parse(put[1].body)).toEqual({ inicio_mandato: '2025-03-15', fim_mandato: '2027-03-15', valor_quota: 10 });
  });

  it('campos inválidos aparecem junto do campo', async () => {
    simular({
      'GET /api/quotas': () => resp(QUOTAS),
      'PUT /api/quotas/mandato': () =>
        resp({ estado: 'erro', codigo: 'dados_invalidos', mensagem: 'Dados inválidos.', campos: { fim_mandato: 'O fim tem de ser depois do início.' } }, 400),
    });
    await abrir('/quotas');
    await userEvent.click(await screen.findByRole('button', { name: 'Guardar mandato' }));
    expect(await screen.findByLabelText('Fim do mandato')).toHaveAccessibleDescription('O fim tem de ser depois do início.');
  });

  it.each(['mesa_ag', 'colaborador'])('%s não vê B11', async (perfil) => {
    const mock = simular({}, perfil);
    await abrir('/quotas');
    expect(await screen.findByText('Não tem acesso a este ecrã.')).toBeInTheDocument();
    expect(mock).not.toHaveBeenCalledWith('/api/quotas', expect.anything());
  });

  it('403 da API mostra sem acesso', async () => {
    simular({ 'GET /api/quotas': () => resp({ estado: 'erro', mensagem: 'Sem permissão.' }, 403) });
    await abrir('/quotas');
    expect(await screen.findByText('Não tem acesso a este ecrã.')).toBeInTheDocument();
  });

  it('erro da API oferece tentar novamente', async () => {
    simular({ 'GET /api/quotas': () => resp({ estado: 'erro', mensagem: 'Falhou.' }, 500) });
    await abrir('/quotas');
    expect(await screen.findByText('Falhou.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
  });

  it('a ficha de sócio em atraso liga a B11 (Direção)', async () => {
    simular();
    await abrir('/socios/s2');
    expect(await screen.findByRole('link', { name: 'Registar pagamento em Quotas' })).toHaveAttribute('href', '/quotas');
  });
});

describe('B11 Quotas: lembrete de quota em atraso', () => {
  const atraso = (extra = {}) => ({
    ...QUOTAS,
    socios_em_atraso: [{ id: 's2', numero: 2, nome: 'Bruno Dias', ultimo_lembrete: null, tem_email: true, ...extra }],
  });
  const botao = () => screen.findByRole('button', { name: 'Enviar lembrete a Bruno Dias' });
  const posts = (mock) => mock.mock.calls.filter(([, o]) => o?.method === 'POST');

  it('sem finanças não mostra o botão', async () => {
    simular({ 'GET /api/quotas': () => resp({ ...atraso(), pode_editar: false }) });
    await abrir('/quotas');
    expect(await screen.findByRole('link', { name: 'Bruno Dias' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Enviar lembrete/ })).not.toBeInTheDocument();
  });

  it('pede confirmação, envia só o socio_id e atualiza a data', async () => {
    let ultimo = null;
    const mock = simular({
      'GET /api/quotas': () => resp(atraso({ ultimo_lembrete: ultimo })),
      'POST /api/quotas/lembretes': () => {
        ultimo = '2026-11-12T10:00:00Z';
        return resp({ lembrete: { socio_id: 's2', enviado_em: ultimo } }, 201);
      },
    });
    await abrir('/quotas');
    expect(await screen.findByText('Ainda sem lembrete')).toBeInTheDocument();
    await userEvent.click(await botao());
    expect(posts(mock)).toHaveLength(0);
    expect(screen.getByText('Enviar um lembrete por email a Bruno Dias?')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Enviar o lembrete' }));
    expect(await screen.findByText('Último lembrete: 12 nov 2026')).toBeInTheDocument();
    expect(screen.getByText('Lembrete enviado a Bruno Dias.')).toBeInTheDocument();
    expect(JSON.parse(posts(mock)[0][1].body)).toEqual({ socio_id: 's2' });
  });

  it('avisa na confirmação que já houve lembrete', async () => {
    simular({ 'GET /api/quotas': () => resp(atraso({ ultimo_lembrete: '2026-11-05T09:00:00Z' })) });
    await abrir('/quotas');
    expect(await screen.findByText('Último lembrete: 5 nov 2026')).toBeInTheDocument();
    await userEvent.click(await botao());
    expect(screen.getByText('Já foi enviado um lembrete em 5 nov 2026.')).toBeInTheDocument();
  });

  it('sem email: botão desativado e ligação à ficha', async () => {
    simular({ 'GET /api/quotas': () => resp(atraso({ tem_email: false })) });
    await abrir('/quotas');
    expect(await botao()).toBeDisabled();
    expect(screen.getByText('Sem email na ficha.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir a ficha de Bruno Dias' })).toHaveAttribute('href', '/socios/s2');
  });

  it.each([
    [502, 'envio_falhou', 'Não foi possível enviar o email. Tente novamente.'],
    [409, 'socio_sem_email', 'O sócio não tem email na ficha.'],
  ])('erro %s mostra a mensagem do servidor', async (status, codigo, mensagem) => {
    simular({
      'GET /api/quotas': () => resp(atraso()),
      'POST /api/quotas/lembretes': () => resp({ estado: 'erro', codigo, mensagem }, status),
    });
    await abrir('/quotas');
    await userEvent.click(await botao());
    await userEvent.click(screen.getByRole('button', { name: 'Enviar o lembrete' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(mensagem);
  });

  it('bloqueia o botão durante o pedido (sem duplo clique)', async () => {
    let libertar;
    const mock = simular({
      'GET /api/quotas': () => resp(atraso()),
      'POST /api/quotas/lembretes': () =>
        new Promise((r) => {
          libertar = () => r(resp({ lembrete: { socio_id: 's2', enviado_em: '2026-11-12T10:00:00Z' } }, 201));
        }),
    });
    await abrir('/quotas');
    await userEvent.click(await botao());
    await userEvent.click(screen.getByRole('button', { name: 'Enviar o lembrete' }));
    const a = await screen.findByRole('button', { name: 'A enviar…' });
    expect(a).toBeDisabled();
    await userEvent.click(a);
    libertar();
    await screen.findByText('Lembrete enviado a Bruno Dias.');
    expect(posts(mock)).toHaveLength(1);
  });
});
