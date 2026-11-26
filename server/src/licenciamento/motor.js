// Motor de regras de licenciamento. FUNÇÃO PURA: sem base de dados, sem rede, sem IA.
// As regras são fixas (docs/produto/licenciamento.md); a IA não decide licenças.
//
// gerarChecklist(evento, regras, feriados) -> tarefas[]
//
// evento: {
//   tipo: 'festa_baile_musica'|'concerto'|'feira'|'atividade_desportiva'|'outro',
//   inicio: 'AAAA-MM-DD' (ou ISO / Date)   // obrigatório
//   fim: data (opcional, não usado no cálculo),
//   inclui: { musica_gravada, venda_bebidas, espaco_municipal, musica_ao_vivo } (booleanos),
//   concelho_id
// }
// regras: linhas de regra_licenciamento já unidas com a categoria. O nome da categoria vem em
//   `categoria` ou `categoria_nome`; `categoria_ordem` é
//   OBRIGATÓRIO (número finito, ordem da categoria); se faltar ou não for numérico conta como 0.
//   Colunas: id, categoria_regra_id, concelho_id (nulo = nacional), tarefa, antecedencia_valor,
//   antecedencia_tipo ('uteis'|'corridos'), fonte, data_verificacao, a_verificar,
//   tipos_evento (nulo ou [] = todos), condicao_inclui (todas as chaves a true no evento),
//   enquadramento_ambiguo, quem_perguntar, observacoes, ordem, substitui_regra_id (regra nacional que
//   esta regra do concelho substitui quando se aplica).
// feriados: [{ data, nome, ambito }]
//
// Tarefa: { regra_id, entidade, tarefa, prazo (AAAA-MM-DD|null), fonte, data_verificacao, a_verificar,
//   quem_perguntar, estado_enquadramento: 'confirmado'|'a_confirmar', observacoes, ordem }
//
// Ordenação (estável): categoria_ordem (0 se ausente), depois ordem da regra, depois posição original.
// Nunca se descarta uma regra aplicável, exceto a regra nacional substituída por uma regra do concelho aplicável.

import { paraDataUtc, paraIso, recuarCorridos, recuarUteis } from './datas.js';

export const ROTULO_A_CONFIRMAR = 'Enquadramento a confirmar';

const vazio = (v) => v === null || v === undefined || (typeof v === 'string' && v.trim() === '');

// Valor por omissão de "quem perguntar", por entidade.
function quemPerguntarOmissao(entidade) {
  if (vazio(entidade)) return 'Entidade responsável pela licença';
  if (String(entidade).trim().toLowerCase() === 'câmara municipal') {
    return 'Serviços de licenciamento da câmara municipal';
  }
  return `Entidade responsável: ${String(entidade).trim()}`;
}

// Número finito ou 0 (evita NaN na ordenação).
const numeroOuZero = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

function aplica(regra, evento) {
  if (!vazio(regra.concelho_id) && regra.concelho_id !== evento.concelho_id) return false;
  const tipos = regra.tipos_evento;
  if (Array.isArray(tipos) && tipos.length > 0 && !tipos.includes(evento.tipo)) return false;
  const cond = regra.condicao_inclui;
  if (cond && typeof cond === 'object') {
    const inclui = evento.inclui || {};
    for (const [chave, valor] of Object.entries(cond)) {
      if (valor === true && inclui[chave] !== true) return false;
    }
  }
  return true;
}

function calcularPrazo(inicio, regra, feriadosIso) {
  const n = regra.antecedencia_valor;
  if (n === null || n === undefined || vazio(regra.antecedencia_tipo)) return null;
  if (regra.antecedencia_tipo === 'uteis') return paraIso(recuarUteis(inicio, n, feriadosIso));
  if (regra.antecedencia_tipo === 'corridos') return paraIso(recuarCorridos(inicio, n));
  return null;
}

export function gerarChecklist(evento, regras, feriados) {
  if (!evento || typeof evento !== 'object') {
    throw new Error('Os dados do evento são inválidos.');
  }
  const inicio = paraDataUtc(evento.inicio);
  if (!inicio) throw new Error('O evento tem de ter uma data de início válida.');
  if (!Array.isArray(regras)) throw new Error('As regras de licenciamento são inválidas.');

  const feriadosIso = new Set(
    (Array.isArray(feriados) ? feriados : [])
      .map((f) => paraDataUtc(f && f.data))
      .filter(Boolean)
      .map(paraIso),
  );

  const aplicaveis = regras.map((regra, pos) => ({ regra, pos })).filter(({ regra }) => aplica(regra, evento));
  // Uma regra do concelho que se aplica pode substituir uma regra nacional (substitui_regra_id).
  const substituidas = new Set(aplicaveis.map(({ regra }) => regra.substitui_regra_id).filter((id) => !vazio(id)));

  return aplicaveis
    .filter(({ regra }) => !substituidas.has(regra.id))
    .map(({ regra, pos }) => {
      const entidade = regra.categoria ?? regra.categoria_nome ?? null;
      const aConfirmar = regra.enquadramento_ambiguo === true || vazio(regra.fonte);
      let quem = regra.quem_perguntar;
      if (aConfirmar && vazio(quem)) quem = quemPerguntarOmissao(entidade);
      return {
        chave: [numeroOuZero(regra.categoria_ordem), numeroOuZero(regra.ordem), pos],
        tarefa: {
          regra_id: regra.id,
          entidade,
          tarefa: regra.tarefa,
          prazo: calcularPrazo(inicio, regra, feriadosIso),
          fonte: vazio(regra.fonte) ? null : regra.fonte,
          data_verificacao: regra.data_verificacao ?? null,
          a_verificar: regra.a_verificar === true,
          quem_perguntar: vazio(quem) ? null : quem,
          estado_enquadramento: aConfirmar ? 'a_confirmar' : 'confirmado',
          observacoes: regra.observacoes ?? null,
          ordem: regra.ordem ?? null,
        },
      };
    })
    .sort((a, b) => a.chave[0] - b.chave[0] || a.chave[1] - b.chave[1] || a.chave[2] - b.chave[2])
    .map((x) => x.tarefa);
}
