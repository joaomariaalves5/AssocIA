// Prazos inseridos à mão: áreas que cada perfil gere (a API valida de novo).
const AREAS = [
  { valor: 'ag', rotulo: 'AG', perfis: ['direcao', 'mesa_ag'] },
  { valor: 'legal', rotulo: 'Legal', perfis: ['direcao'] },
];

export function areasDePrazo(perfis) {
  return AREAS.filter((a) => a.perfis.some((p) => (perfis ?? []).includes(p)));
}

export function podeCriarPrazo(perfis) {
  return areasDePrazo(perfis).length > 0;
}

export function rotuloArea(chave) {
  return AREAS.find((a) => a.valor === chave)?.rotulo ?? chave;
}
