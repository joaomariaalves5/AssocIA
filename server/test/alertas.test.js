import { describe, it, expect, beforeEach, vi } from 'vitest';
import { correrAlertas } from '../src/alertas.js';

const A = '44444444-4444-4444-8444-4444444444a1';
const B = '44444444-4444-4444-8444-4444444444b2';
const uid = (n) => `11111111-1111-4111-8111-1111111111${String(n).padStart(2, '0')}`;
const U = {
  ines: { id: uid(1), email: 'ines@ficticio.pt', nome: 'Inês Martins' }, // direção A
  marta: { id: uid(2), email: 'marta@ficticio.pt', nome: 'Marta Sousa' }, // colaborador A
  mesa: { id: uid(3), email: 'mesa@ficticio.pt', nome: 'Rui Mesa' }, // mesa AG A
  carla: { id: uid(4), email: 'carla@ficticio.pt', nome: 'Carla Ribeiro' }, // direção B
};
const EV_A = '77777777-7777-4777-8777-777777777701';
const EV_B = '77777777-7777-4777-8777-777777777702';
const HOJE = '2026-11-10';

let tabelas;
let enviarEmail;
let falhaPara;
let falhaDelete;
let enviados;

function reiniciar() {
  tabelas = {
    associacao: [
      { id: A, nome: 'Associação A' },
      { id: B, nome: 'Associação B' },
    ],
    evento: [
      { id: EV_A, associacao_id: A, nome: 'Festa de Halloween', inicio: '2026-12-31' },
      { id: EV_B, associacao_id: B, nome: 'Feira da B', inicio: '2026-12-31' },
    ],
    membro: [
      { utilizador_id: U.ines.id, associacao_id: A, perfis: ['direcao'] },
      { utilizador_id: U.marta.id, associacao_id: A, perfis: ['colaborador'] },
      { utilizador_id: U.mesa.id, associacao_id: A, perfis: ['mesa_ag'] },
      { utilizador_id: U.carla.id, associacao_id: B, perfis: ['direcao'] },
    ],
    utilizador: Object.values(U),
    tarefa_checklist: [],
    alerta_enviado: [],
    prazo_documento: [],
    documento: [],
    alerta_prazo_documento_enviado: [],
    prazo_manual: [],
    alerta_prazo_manual_enviado: [],
  };
  enviados = [];
  falhaPara = null;
  falhaDelete = false;
  enviarEmail = vi.fn(async (msg) => {
    if (msg.para === falhaPara) throw new Error('rede');
    enviados.push(msg);
  });
}

const somar = (iso, n) => new Date(Date.parse(iso) + n * 86400000).toISOString().slice(0, 10);
let seq = 0;
function tarefa(extra = {}) {
  const t = {
    id: `88888888-8888-4888-8888-8888888888${String(++seq).padStart(2, '0')}`,
    associacao_id: A,
    evento_id: EV_A,
    entidade: 'Câmara Municipal do Sardoal',
    tarefa: 'Licença especial de ruído',
    prazo: somar(HOJE, 15),
    tratada: false,
    ...extra,
  };
  tabelas.tarefa_checklist.push(t);
  return t;
}

const embutir = (tabela, l) => {
  if (tabela === 'tarefa_checklist') return { ...l, evento: tabelas.evento.find((e) => e.id === l.evento_id) };
  if (tabela === 'prazo_documento') return { ...l, documento: tabelas.documento.find((d) => d.id === l.documento_id) };
  if (tabela === 'membro') return { ...l, utilizador: tabelas.utilizador.find((u) => u.id === l.utilizador_id) };
  return l;
};

function simulado() {
  return {
    from: (tabela) => {
      const filtros = [];
      let modo = 'select';
      let novo;
      let conflito;
      const executar = () => {
        if (modo === 'upsert') {
          // Como na base de dados: há conflito quando coincidem as colunas do onConflict.
          const igual = (x) => conflito.every((c) => x[c] === novo[c]);
          if (tabelas[tabela].some(igual)) return { data: [], error: null };
          tabelas[tabela].push({ id: crypto.randomUUID(), ...novo });
          return { data: [{ id: 'novo' }], error: null };
        }
        const linhas = tabelas[tabela].filter((l) => filtros.every((f) => f(l)));
        if (modo === 'delete') {
          if (falhaDelete) return { data: null, error: { message: 'x' } };
          tabelas[tabela] = tabelas[tabela].filter((l) => !linhas.includes(l));
          return { data: null, error: null };
        }
        return { data: linhas.map((l) => embutir(tabela, l)), error: null };
      };
      const q = {
        select: () => q,
        upsert: (v, op) => ((modo = 'upsert'), (novo = v), (conflito = op.onConflict.split(',')), q),
        delete: () => ((modo = 'delete'), q),
        eq: (c, v) => (filtros.push((l) => l[c] === v), q),
        in: (c, vs) => (filtros.push((l) => vs.includes(l[c])), q),
        match: (o) => (filtros.push((l) => Object.entries(o).every(([c, v]) => l[c] === v)), q),
        then: (ok, ko) => Promise.resolve(executar()).then(ok, ko),
      };
      return q;
    },
  };
}

const reiniciarEnvios = () => {
  enviados = [];
  enviarEmail.mockClear();
};

const correr = (hoje = HOJE) =>
  correrAlertas({ supabase: simulado(), enviarEmail, urlCliente: 'https://app.exemplo.pt/', hoje });

beforeEach(() => {
  reiniciar();
  seq = 0;
});

describe('alertas por email', () => {
  it.each([30, 15, 7])('envia a %i dias do prazo à Direção e ao Colaborador', async (n) => {
    tarefa({ prazo: somar(HOJE, n) });
    const r = await correr();
    expect(r).toEqual({ enviados: 2, ignorados: 0, falhas: 0, reservasPorLimpar: 0 });
    expect(enviados.map((e) => e.para).sort()).toEqual([U.ines.email, U.marta.email]);
    expect(tabelas.alerta_enviado.every((a) => a.antecedencia_dias === n)).toBe(true);
  });

  it.each([29, 14, 8, 0, 31])('não envia a %i dias do prazo', async (n) => {
    tarefa({ prazo: somar(HOJE, n) });
    expect(await correr()).toEqual({ enviados: 0, ignorados: 0, falhas: 0, reservasPorLimpar: 0 });
    expect(enviarEmail).not.toHaveBeenCalled();
  });

  it('correr duas vezes no mesmo dia não repete emails', async () => {
    tarefa();
    await correr();
    const r = await correr();
    expect(r).toEqual({ enviados: 0, ignorados: 2, falhas: 0, reservasPorLimpar: 0 });
    expect(enviarEmail).toHaveBeenCalledTimes(2);
  });

  it('com data simulada seguinte, o alerta seguinte é enviado uma só vez', async () => {
    tarefa({ prazo: somar(HOJE, 15) });
    await correr(HOJE);
    await correr(somar(HOJE, 8)); // faltam 7
    await correr(somar(HOJE, 8));
    expect(enviarEmail).toHaveBeenCalledTimes(4);
  });

  it('tarefa tratada não gera alertas', async () => {
    tarefa({ tratada: true });
    expect((await correr()).enviados).toBe(0);
    expect(tabelas.alerta_enviado).toHaveLength(0);
  });

  it('a Mesa da AG não recebe os prazos da checklist (só Direção e Colaborador)', async () => {
    tarefa();
    await correr();
    expect(enviados.some((e) => e.para === U.mesa.email)).toBe(false);
  });

  it('só envia aos membros da própria associação', async () => {
    tarefa({ associacao_id: B, evento_id: EV_B });
    await correr();
    expect(enviados.map((e) => e.para)).toEqual([U.carla.email]);
  });

  it('envio falhado não regista e os outros continuam; é repetido depois', async () => {
    tarefa();
    falhaPara = U.ines.email;
    const r = await correr();
    expect(r).toEqual({ enviados: 1, ignorados: 0, falhas: 1, reservasPorLimpar: 0 });
    expect(tabelas.alerta_enviado.map((a) => a.utilizador_id)).toEqual([U.marta.id]);
    falhaPara = null;
    expect(await correr()).toEqual({ enviados: 1, ignorados: 1, falhas: 0, reservasPorLimpar: 0 });
  });

  it('o email tem a ligação para o evento e datas em português', async () => {
    tarefa();
    await correr();
    const e = enviados.find((x) => x.para === U.ines.email);
    expect(e.assunto).toBe('Faltam 15 dias: Licença especial de ruído · Festa de Halloween');
    expect(e.texto).toContain('https://app.exemplo.pt/eventos/' + EV_A);
    expect(e.html).toContain(`href="https://app.exemplo.pt/eventos/${EV_A}"`);
    expect(e.texto).toContain('Olá Inês,');
    expect(e.texto).toContain('25 nov 2026');
    expect(e.texto).toContain('31 dez 2026');
    expect(e.texto).toContain('Câmara Municipal do Sardoal');
  });

  it('o email mostra a fonte, a data de verificação e os avisos', async () => {
    tarefa({
      fonte: 'regra do concelho',
      data_verificacao: '2026-09-12',
      a_verificar: true,
      estado_enquadramento: 'a_confirmar',
      quem_perguntar: 'Balcão único da Câmara',
    });
    await correr();
    const e = enviados[0];
    for (const c of [e.texto, e.html]) {
      expect(c).toContain('Fonte: regra do concelho · verificada a 12 set 2026');
      expect(c).toContain('A verificar');
      expect(c).toContain('Enquadramento a confirmar');
      expect(c).toContain('Quem perguntar: Balcão único da Câmara');
    }
  });

  it('sem fonte não inventa texto de fonte', async () => {
    tarefa({ a_verificar: true });
    await correr();
    expect(enviados[0].texto).not.toContain('Fonte:');
    expect(enviados[0].texto).toContain('A verificar');
  });

  it('se apagar a reserva falhar, conta como falha e fica por limpar', async () => {
    tarefa();
    falhaPara = U.ines.email;
    falhaDelete = true;
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await correr();
    expect(r).toEqual({ enviados: 1, ignorados: 0, falhas: 1, reservasPorLimpar: 1 });
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0]).not.toContain('@');
    log.mockRestore();
  });

  it('destinatário de domínio reservado é ignorado, sem reserva nem envio', async () => {
    tabelas.utilizador = tabelas.utilizador.map((u) => ({ ...u, email: u.email.replace('ficticio.pt', 'exemplo.pt') }));
    tarefa();
    expect(await correr()).toEqual({ enviados: 0, ignorados: 2, falhas: 0, reservasPorLimpar: 0 });
    expect(enviarEmail).not.toHaveBeenCalled();
    expect(tabelas.alerta_enviado).toHaveLength(0);
  });

  it('com destinatários reservados e permitidos, só os permitidos recebem e ficam registados', async () => {
    tabelas.utilizador = tabelas.utilizador.map((u) => (u.id === U.ines.id ? { ...u, email: 'ines@example.org' } : u));
    tarefa();
    expect(await correr()).toEqual({ enviados: 1, ignorados: 1, falhas: 0, reservasPorLimpar: 0 });
    expect(enviados.map((e) => e.para)).toEqual([U.marta.email]);
    expect(tabelas.alerta_enviado.map((a) => a.utilizador_id)).toEqual([U.marta.id]);
  });
});

describe('alertas dos prazos de documentos e da AG', () => {
  const DOC_A = '99999999-9999-4999-8999-999999999901';
  const DOC_B = '99999999-9999-4999-8999-999999999902';
  const DOC_P = '99999999-9999-4999-8999-999999999903';
  let sd = 0;
  function prazoDoc(extra = {}) {
    const p = {
      id: `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa${String(++sd).padStart(2, '0')}`,
      associacao_id: A,
      documento_id: DOC_A,
      descricao: 'Convocar a assembleia geral',
      data: somar(HOJE, 15),
      ...extra,
    };
    tabelas.prazo_documento.push(p);
    return p;
  }
  beforeEach(() => {
    sd = 0;
    tabelas.documento.push(
      { id: DOC_A, associacao_id: A, tipo: 'ata_ag', titulo: 'Ata da AG de 2026' },
      { id: DOC_B, associacao_id: B, tipo: 'ata_ag', titulo: 'Ata da B' },
      { id: DOC_P, associacao_id: A, tipo: 'plano_atividades', titulo: 'Plano 2027' },
    );
  });

  it.each([30, 15, 7])('envia a %i dias só à Mesa da AG', async (n) => {
    prazoDoc({ data: somar(HOJE, n) });
    const r = await correr();
    expect(r).toEqual({ enviados: 1, ignorados: 0, falhas: 0, reservasPorLimpar: 0 });
    expect(enviados.map((e) => e.para)).toEqual([U.mesa.email]);
    expect(tabelas.alerta_prazo_documento_enviado.every((a) => a.antecedencia_dias === n)).toBe(true);
    expect(tabelas.alerta_enviado).toHaveLength(0);
  });

  it.each([29, 14, 8, 0, 31])('não envia a %i dias do prazo', async (n) => {
    prazoDoc({ data: somar(HOJE, n) });
    expect(await correr()).toEqual({ enviados: 0, ignorados: 0, falhas: 0, reservasPorLimpar: 0 });
    expect(enviarEmail).not.toHaveBeenCalled();
  });

  it('a Direção e o Colaborador não recebem prazos de documentos', async () => {
    prazoDoc();
    prazoDoc({ documento_id: DOC_P });
    await correr();
    expect(enviados.some((e) => [U.ines.email, U.marta.email, U.carla.email].includes(e.para))).toBe(false);
  });

  it('correr duas vezes no mesmo dia não repete emails', async () => {
    prazoDoc();
    await correr();
    const r = await correr();
    expect(r).toEqual({ enviados: 0, ignorados: 1, falhas: 0, reservasPorLimpar: 0 });
    expect(enviarEmail).toHaveBeenCalledTimes(1);
  });

  it('com data simulada seguinte, o alerta seguinte é enviado uma só vez', async () => {
    prazoDoc({ data: somar(HOJE, 15) });
    await correr(HOJE);
    await correr(somar(HOJE, 8)); // faltam 7
    await correr(somar(HOJE, 8));
    expect(enviarEmail).toHaveBeenCalledTimes(2);
  });

  it('envio falhado apaga a reserva e a repetição envia', async () => {
    prazoDoc();
    falhaPara = U.mesa.email;
    expect(await correr()).toEqual({ enviados: 0, ignorados: 0, falhas: 1, reservasPorLimpar: 0 });
    expect(tabelas.alerta_prazo_documento_enviado).toHaveLength(0);
    falhaPara = null;
    expect(await correr()).toEqual({ enviados: 1, ignorados: 0, falhas: 0, reservasPorLimpar: 0 });
  });

  it('se apagar a reserva falhar, conta como por limpar', async () => {
    prazoDoc();
    falhaPara = U.mesa.email;
    falhaDelete = true;
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await correr()).toEqual({ enviados: 0, ignorados: 0, falhas: 1, reservasPorLimpar: 1 });
    expect(log.mock.calls[0][0]).not.toContain('@');
    log.mockRestore();
  });

  it('isola por associação', async () => {
    tabelas.membro.push({ utilizador_id: U.carla.id, associacao_id: B, perfis: ['direcao', 'mesa_ag'] });
    tabelas.membro = tabelas.membro.filter((m) => !(m.utilizador_id === U.carla.id && m.perfis.length === 1));
    prazoDoc({ associacao_id: A, documento_id: DOC_A });
    await correr();
    expect(enviados.map((e) => e.para)).toEqual([U.mesa.email]);
    reiniciarEnvios();
    prazoDoc({ associacao_id: B, documento_id: DOC_B, data: somar(HOJE, 30) });
    await correr();
    expect(enviados.map((e) => e.para)).toEqual([U.carla.email]);
  });

  it('o email do prazo da AG tem descrição, data, dias, documento e ligação ao calendário', async () => {
    prazoDoc();
    await correr();
    const e = enviados[0];
    expect(e.assunto).toBe('Faltam 15 dias: Convocar a assembleia geral');
    for (const c of [e.texto, e.html]) {
      expect(c).toContain('Convocar a assembleia geral');
      expect(c).toContain('25 nov 2026');
      expect(c).toContain('Ata da AG · Ata da AG de 2026');
      expect(c).toContain('https://app.exemplo.pt/calendario');
      expect(c).toContain('Mesa da AG');
    }
    expect(e.texto).toContain('Olá Rui,');
    expect(e.texto).toContain('Prazo da AG:');
    expect(e.html).toContain('href="https://app.exemplo.pt/calendario"');
  });

  it('os outros tipos são "prazo de documento"', async () => {
    prazoDoc({ documento_id: DOC_P });
    await correr();
    expect(enviados[0].texto).toContain('Prazo de documento:');
    expect(enviados[0].texto).toContain('Plano de atividades · Plano 2027');
  });

  it('prazos de checklist e de documentos somam no mesmo resumo', async () => {
    tarefa();
    prazoDoc();
    expect(await correr()).toEqual({ enviados: 3, ignorados: 0, falhas: 0, reservasPorLimpar: 0 });
  });
});
