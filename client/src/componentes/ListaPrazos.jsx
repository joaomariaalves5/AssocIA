import { Link } from 'react-router-dom';
import { rotuloArea } from '../navegacao/prazos.js';
import { formatarData } from '../registo/datas.js';
import { EtiquetaUrgencia } from './urgencia.jsx';

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde';

function destino(item) {
  if (item.tipo === 'evento') return `/eventos/${encodeURIComponent(item.evento.id)}`;
  return `/calendario?${new URLSearchParams({ data: item.data, prazo: item.id })}`;
}

function origem(item) {
  if (item.tipo === 'manual') return `Inserido à mão · Área: ${rotuloArea(item.area)}`;
  return item.entidade ? `${item.evento.nome} · ${item.entidade}` : item.evento.nome;
}

// Secção com os prazos de um painel, já filtrados e ordenados pelo servidor.
// Cada linha abre o evento ou o prazo no calendário. `acao` é opcional, ao lado do título.
export default function ListaPrazos({ titulo, id, itens, vazio, acao }) {
  return (
    <section aria-labelledby={id}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={id} className="text-lg font-bold">
          {titulo}
        </h2>
        {acao}
      </div>
      {itens.length === 0 ? (
        <p className="mt-2 text-sm text-cinza">{vazio}</p>
      ) : (
        <ul className="mt-2 divide-y divide-black/10 overflow-hidden rounded-2xl border border-black/10">
          {itens.map((item) => (
            <li key={`${item.tipo}-${item.id}`}>
              <Link
                to={destino(item)}
                className={`grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 p-3 hover:bg-black/5 sm:grid-cols-[3.5rem_minmax(0,1fr)_auto] ${FOCO}`}
              >
                <span className="text-sm font-bold">{formatarData(item.data, { comAno: false })}</span>
                <span className="min-w-0">
                  <span className="block break-words font-semibold">{item.titulo}</span>
                  <span className="block break-words text-sm text-cinza">{origem(item)}</span>
                </span>
                {/* No telemóvel a etiqueta passa para baixo do texto. */}
                <span className="col-start-2 sm:col-start-3">
                  <EtiquetaUrgencia item={item} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
