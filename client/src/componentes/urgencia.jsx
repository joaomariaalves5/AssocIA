import { APRESENTACAO_URGENCIA } from '../navegacao/urgencia.js';

function descricaoDias(item) {
  const n = Math.abs(item.dias);
  const unidade = n === 1 ? 'dia' : 'dias';
  if (item.dias < 0) return `há ${n} ${unidade}`;
  if (item.dias === 0) return 'hoje';
  return `em ${n} ${unidade}`;
}

// Etiqueta de urgência de um item do calendário ({ urgencia, dias } vindos do servidor).
export function EtiquetaUrgencia({ item }) {
  const a = APRESENTACAO_URGENCIA[item.urgencia];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
        a?.etiqueta ?? 'bg-black/5 text-cinza'
      }`}
    >
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${a?.ponto ?? 'bg-cinza'}`} />
      {a?.rotulo ?? item.urgencia} · {descricaoDias(item)}
    </span>
  );
}
