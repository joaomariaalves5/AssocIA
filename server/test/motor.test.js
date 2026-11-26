import { describe, it, expect } from 'vitest';
import { gerarChecklist } from '../src/licenciamento/motor.js';
import { recuarUteis, paraDataUtc, paraIso } from '../src/licenciamento/datas.js';

const SARDOAL = 'sardoal-ficticio';
const FERIADOS = ['2026-01-01', '2026-04-03', '2026-04-05', '2026-04-25', '2026-05-01', '2026-06-04',
  '2026-06-10', '2026-08-15', '2026-10-05', '2026-11-01', '2026-12-01', '2026-12-08', '2026-12-25']
  .map((data) => ({ data, nome: 'Feriado', ambito: 'nacional' }));

const base = {
  concelho_id: null, antecedencia_valor: null, antecedencia_tipo: null, fonte: 'docs/produto/licenciamento.md',
  data_verificacao: null, a_verificar: true, tipos_evento: null, condicao_inclui: {}, enquadramento_ambiguo: false,
  quem_perguntar: null, observacoes: null,
};
let seq = 0;
const r = (cat, catOrdem, extra) => ({ ...base, id: `r${++seq}`, categoria: cat, categoria_ordem: catOrdem, ...extra });
const FESTA = ['festa_baile_musica'];

const SPA_NAC = r('SPA', 3, { tarefa: 'Licença de direitos de autor', antecedencia_valor: 7, antecedencia_tipo: 'corridos', tipos_evento: FESTA, ordem: 20 });
const AUDIO_NAC = r('Audiogest', 4, { tarefa: 'Licença de direitos conexos', antecedencia_valor: 7, antecedencia_tipo: 'corridos', tipos_evento: FESTA, condicao_inclui: { musica_gravada: true }, ordem: 30 });
const RC_NAC = r('Seguradora', 5, { tarefa: 'Seguro de responsabilidade civil', antecedencia_valor: 15, antecedencia_tipo: 'corridos', tipos_evento: null, ordem: 40 });
const AP_NAC = r('Seguradora', 5, { tarefa: 'Seguro de acidentes pessoais', ordem: 50 });
// No Sardoal, os anexos do requerimento substituem as regras nacionais nas festas (15 dias corridos).
const anexoSardoal = (nacional) => r(nacional.categoria, nacional.categoria_ordem, {
  concelho_id: SARDOAL, substitui_regra_id: nacional.id, tarefa: nacional.tarefa, antecedencia_valor: 15,
  antecedencia_tipo: 'corridos', a_verificar: false, tipos_evento: FESTA, condicao_inclui: nacional.condicao_inclui, ordem: nacional.ordem,
});

const REGRAS = [
  r('IGAC', 2, { tarefa: 'Registo de promotor ocasional', tipos_evento: FESTA, fonte: null, enquadramento_ambiguo: true, quem_perguntar: 'IGAC', ordem: 10 }),
  SPA_NAC, AUDIO_NAC, RC_NAC, AP_NAC,
  anexoSardoal(SPA_NAC), anexoSardoal(AUDIO_NAC), anexoSardoal(RC_NAC), anexoSardoal(AP_NAC),
  r('Câmara municipal', 1, { concelho_id: SARDOAL, tarefa: 'Pedido de cedência do Mercado Municipal', condicao_inclui: { espaco_municipal: true }, ordem: 10 }),
  r('Câmara municipal', 1, { concelho_id: SARDOAL, tarefa: 'Licença especial de ruído', antecedencia_valor: 15, antecedencia_tipo: 'corridos', a_verificar: false, tipos_evento: FESTA, ordem: 20 }),
  r('Câmara municipal', 1, { concelho_id: SARDOAL, tarefa: 'Licença de recinto (diversão provisória ou acidental)', antecedencia_valor: 15, antecedencia_tipo: 'corridos', tipos_evento: FESTA, enquadramento_ambiguo: true, quem_perguntar: 'Serviços de licenciamento da Câmara Municipal do Sardoal', ordem: 30 }),
  r('Câmara municipal', 1, { concelho_id: SARDOAL, tarefa: 'Comunicação da venda de bebidas', condicao_inclui: { venda_bebidas: true }, ordem: 40 }),
  r('Câmara municipal', 1, { concelho_id: SARDOAL, tarefa: 'Confirmar bombeiros ou GNR', ordem: 50 }),
  r('Câmara municipal', 1, { tarefa: 'Confirmar que licenças e comunicações se aplicam a este tipo de evento', tipos_evento: ['concerto', 'feira', 'atividade_desportiva', 'outro'], fonte: null, a_verificar: true, enquadramento_ambiguo: true, quem_perguntar: 'Serviços de licenciamento da câmara municipal', ordem: 60 }),
  r('Outra', 9, { concelho_id: 'outro-concelho', tarefa: 'Regra de outro concelho', ordem: 1 }),
];

const FESTA_EV = {
  tipo: 'festa_baile_musica', inicio: '2026-10-31', fim: '2026-11-01', concelho_id: SARDOAL,
  inclui: { espaco_municipal: true, venda_bebidas: true, musica_gravada: true, musica_ao_vivo: false },
};
const porNome = (ts, nome) => ts.find((t) => t.tarefa.includes(nome));

describe('dias úteis', () => {
  it('15 dias úteis antes de 31 out 2026 é 12 out 2026', () => {
    const f = new Set(FERIADOS.map((x) => x.data));
    expect(paraIso(recuarUteis(paraDataUtc('2026-10-31'), 15, f))).toBe('2026-10-12');
  });
  it('salta feriados', () => {
    const f = new Set(['2026-10-05']);
    expect(paraIso(recuarUteis(paraDataUtc('2026-10-06'), 1, f))).toBe('2026-10-02');
  });
});

describe('gerarChecklist - caso de referência', () => {
  const ts = gerarChecklist(FESTA_EV, REGRAS, FERIADOS);
  it('10 tarefas de 5 entidades, ordenadas', () => {
    expect(ts).toHaveLength(10);
    expect(new Set(ts.map((t) => t.entidade))).toEqual(new Set(['Câmara municipal', 'IGAC', 'SPA', 'Audiogest', 'Seguradora']));
    expect(ts[0].entidade).toBe('Câmara municipal');
    expect(ts.slice(0, 5).map((t) => t.ordem)).toEqual([10, 20, 30, 40, 50]);
    expect(ts[9].tarefa).toBe('Seguro de acidentes pessoais');
  });
  it('prazos', () => {
    // Modelo da câmara do Sardoal: "15 dias" corridos; os anexos têm o prazo do requerimento.
    expect(porNome(ts, 'ruído').prazo).toBe('2026-10-16');
    expect(porNome(ts, 'recinto').prazo).toBe('2026-10-16');
    expect(porNome(ts, 'responsabilidade civil').prazo).toBe('2026-10-16');
    expect(porNome(ts, 'direitos de autor').prazo).toBe('2026-10-16');
    expect(porNome(ts, 'direitos conexos').prazo).toBe('2026-10-16');
    expect(porNome(ts, 'acidentes').prazo).toBe('2026-10-16');
  });
  it('enquadramento a confirmar com quem perguntar', () => {
    for (const nome of ['promotor', 'recinto']) {
      const t = porNome(ts, nome);
      expect(t.estado_enquadramento).toBe('a_confirmar');
      expect(t.quem_perguntar).toBeTruthy();
    }
    expect(porNome(ts, 'ruído').estado_enquadramento).toBe('confirmado');
  });
});

describe('gerarChecklist - outros casos', () => {
  it('concerto, feira, desporto e outro geram regras comuns mais a tarefa a confirmar', () => {
    for (const tipo of ['concerto', 'feira', 'atividade_desportiva', 'outro']) {
      const ts = gerarChecklist({ ...FESTA_EV, tipo }, REGRAS, FERIADOS);
      expect(ts.map((t) => t.tarefa).sort()).toEqual([
        'Comunicação da venda de bebidas', 'Confirmar bombeiros ou GNR', 'Pedido de cedência do Mercado Municipal',
        'Seguro de acidentes pessoais', 'Seguro de responsabilidade civil',
        'Confirmar que licenças e comunicações se aplicam a este tipo de evento',
      ].sort());
      const t = porNome(ts, 'se aplicam a este tipo');
      expect(t.estado_enquadramento).toBe('a_confirmar');
      expect(t.quem_perguntar).toBeTruthy();
      expect(t.fonte).toBeNull();
    }
  });
  it('a festa não tem a tarefa a confirmar do tipo de evento', () => {
    const ts = gerarChecklist(FESTA_EV, REGRAS, FERIADOS);
    expect(ts).toHaveLength(10);
    expect(porNome(ts, 'se aplicam a este tipo')).toBeUndefined();
  });
  it('quem perguntar por omissão depende da entidade', () => {
    const cam = r('Câmara municipal', 1, { tarefa: 'A', fonte: null, ordem: 1 });
    const spa = r('SPA', 3, { tarefa: 'B', fonte: null, ordem: 1 });
    const ts = gerarChecklist(FESTA_EV, [cam, spa], FERIADOS);
    expect(ts[0].quem_perguntar).toBe('Serviços de licenciamento da câmara municipal');
    expect(ts[1].quem_perguntar).toBe('Entidade responsável: SPA');
  });
  it('categoria_ordem inválida conta como 0, sem NaN', () => {
    const a = r('X', 'abc', { tarefa: 'A', ordem: 2 });
    const b = r('Y', undefined, { tarefa: 'B', ordem: 1 });
    const c = r('Z', 1, { tarefa: 'C', ordem: 0 });
    expect(gerarChecklist(FESTA_EV, [c, a, b], FERIADOS).map((t) => t.tarefa)).toEqual(['B', 'A', 'C']);
  });
  it('sem venda de bebidas a regra não sai', () => {
    const ev = { ...FESTA_EV, inclui: { ...FESTA_EV.inclui, venda_bebidas: false } };
    expect(porNome(gerarChecklist(ev, REGRAS, FERIADOS), 'bebidas')).toBeUndefined();
  });
  it('regra sem fonte fica a confirmar, com quem perguntar por omissão', () => {
    const regra = r('SPA', 3, { tarefa: 'Sem fonte', fonte: '  ', ordem: 1 });
    const [t] = gerarChecklist(FESTA_EV, [regra], FERIADOS);
    expect(t.estado_enquadramento).toBe('a_confirmar');
    expect(t.quem_perguntar).toBeTruthy();
    expect(t.fonte).toBeNull();
  });
  it('tipos_evento vazio aplica-se a todos', () => {
    const regra = r('SPA', 3, { tarefa: 'Todos', tipos_evento: [], ordem: 1 });
    expect(gerarChecklist({ ...FESTA_EV, tipo: 'feira' }, [regra], FERIADOS)).toHaveLength(1);
  });
  it('não muta as entradas', () => {
    const ev = structuredClone(FESTA_EV);
    const rg = structuredClone(REGRAS);
    const fe = structuredClone(FERIADOS);
    gerarChecklist(ev, rg, fe);
    expect(ev).toEqual(FESTA_EV);
    expect(rg).toEqual(REGRAS);
    expect(fe).toEqual(FERIADOS);
  });
  it('erro claro sem início', () => {
    expect(() => gerarChecklist({ ...FESTA_EV, inicio: undefined }, REGRAS, FERIADOS))
      .toThrow('O evento tem de ter uma data de início válida.');
  });
});

describe('regras do concelho que substituem regras nacionais', () => {
  it('no Sardoal, cada anexo aparece uma só vez, com a versão do concelho', () => {
    const ts = gerarChecklist(FESTA_EV, REGRAS, FERIADOS);
    for (const nome of ['direitos de autor', 'direitos conexos', 'responsabilidade civil', 'acidentes']) {
      const iguais = ts.filter((t) => t.tarefa.includes(nome));
      expect(iguais).toHaveLength(1);
      expect(iguais[0].a_verificar).toBe(false);
    }
  });

  it('noutro concelho fica a regra nacional', () => {
    const ts = gerarChecklist({ ...FESTA_EV, concelho_id: 'outro-concelho' }, REGRAS, FERIADOS);
    expect(porNome(ts, 'direitos de autor').prazo).toBe('2026-10-24');
    expect(porNome(ts, 'acidentes').prazo).toBeNull();
    expect(ts.filter((t) => t.tarefa.includes('acidentes'))).toHaveLength(1);
  });

  it('no Sardoal, fora das festas, fica a regra nacional dos seguros', () => {
    const ts = gerarChecklist({ ...FESTA_EV, tipo: 'feira', inclui: {} }, REGRAS, FERIADOS);
    expect(porNome(ts, 'acidentes').prazo).toBeNull();
    expect(porNome(ts, 'acidentes').a_verificar).toBe(true);
  });
});
