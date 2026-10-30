// Perfis que se atribuem num convite. Os valores são os do servidor.
export const PERFIS_CONVITE = [
  { chave: 'direcao', rotulo: 'Direção' },
  { chave: 'mesa_ag', rotulo: 'Mesa da AG' },
  { chave: 'colaborador', rotulo: 'Colaborador' },
];

export function rotuloDoPerfil(chave) {
  return PERFIS_CONVITE.find((p) => p.chave === chave)?.rotulo ?? chave;
}

export const ESTADOS_CONVITE = {
  pendente: { rotulo: 'Pendente', classe: 'bg-amber-100 text-amber-900' },
  aceite: { rotulo: 'Aceite', classe: 'bg-verde-claro text-verde' },
  cancelado: { rotulo: 'Cancelado', classe: 'bg-black/10 text-cinza' },
  expirado: { rotulo: 'Expirado', classe: 'bg-perigo/10 text-perigo' },
};
