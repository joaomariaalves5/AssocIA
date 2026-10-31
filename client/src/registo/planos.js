export const NOMES_PERFIS = { direcao: 'Direção', mesa_ag: 'Mesa da AG', colaborador: 'Colaborador' };

const formatadorEuro = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' });

export function formatarPreco(valor) {
  return formatadorEuro.format(valor);
}

export function textoPerfis(perfis = []) {
  const nomes = perfis.map((p) => NOMES_PERFIS[p] ?? p);
  if (nomes.length === 1) return `Perfil ${nomes[0]}`;
  const ultimo = nomes[nomes.length - 1];
  return `Perfis: ${nomes.slice(0, -1).join(', ')} e ${ultimo}`;
}

export function textoContas(maxContas) {
  if (maxContas === null || maxContas === undefined) return 'Contas ilimitadas';
  return maxContas === 1 ? 'Até 1 conta pessoal' : `Até ${maxContas} contas pessoais`;
}
