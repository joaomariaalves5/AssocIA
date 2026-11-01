import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, ErroApi, NaoAutorizado } from '../api.js';
import { SERVICO_INDISPONIVEL } from '../auth/mensagens.js';
import { textoProgresso } from '../navegacao/eventos.js';
import { formatarData } from '../registo/datas.js';

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde';

// Etiqueta de dias; o nível e os dias vêm do servidor.
export function etiquetaDias(dias) {
  const n = Math.abs(dias);
  const unidade = n === 1 ? 'dia' : 'dias';
  if (dias < 0) return `Atrasada há ${n} ${unidade}`;
  if (dias === 0) return 'Hoje';
  return `${n} ${unidade}`;
}

const CLASSE_NIVEL = {
  atrasado: 'bg-perigo/10 text-perigo',
  urgente: 'bg-perigo/10 text-perigo',
  proximo: 'bg-black/5 text-texto',
};

function Etiqueta({ item }) {
  return (
    <span
      className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
        CLASSE_NIVEL[item.nivel] ?? 'bg-black/5 text-cinza'
      }`}
    >
      {etiquetaDias(item.dias)}
    </span>
  );
}

function Contador({ titulo, valor, detalhe, destaque }) {
  return (
    <div className="rounded-2xl bg-fundo p-4">
      <p className="text-sm text-cinza">{titulo}</p>
      <p className={`mt-1 text-3xl font-bold ${destaque ? 'text-perigo' : ''}`}>{valor}</p>
      {detalhe && <p className="text-sm text-cinza">{detalhe}</p>}
    </div>
  );
}

function Progresso({ evento }) {
  const total = evento.total_tarefas ?? 0;
  const tratadas = evento.tarefas_tratadas ?? 0;
  const percentagem = total > 0 ? Math.min(100, Math.round((tratadas / total) * 100)) : 0;
  return (
    <div>
      <p className="text-sm font-semibold">{textoProgresso(evento)}</p>
      <div
        role="progressbar"
        aria-label={`Progresso da checklist de ${evento.nome}`}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={tratadas}
        className="mt-1 h-2 w-full overflow-hidden rounded-full bg-black/10"
      >
        <div className="h-full bg-verde" style={{ width: `${percentagem}%` }} />
      </div>
    </div>
  );
}

function intervalo(e) {
  const inicio = formatarData(e.inicio);
  return e.fim && e.fim !== e.inicio ? `${inicio} – ${formatarData(e.fim)}` : inicio;
}

function ListaPrazos({ titulo, id, itens, vazio }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-lg font-bold">
        {titulo}
      </h2>
      {itens.length === 0 ? (
        <p className="mt-2 text-sm text-cinza">{vazio}</p>
      ) : (
        <ul className="mt-2 divide-y divide-black/10 rounded-2xl border border-black/10">
          {itens.map((t) => (
            <li key={t.id}>
              <Link
                to={`/eventos/${t.evento.id}`}
                className={`flex items-center gap-3 p-3 hover:bg-black/5 ${FOCO}`}
              >
                <span className="w-14 shrink-0 text-sm font-bold">{formatarData(t.prazo, { comAno: false })}</span>
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-semibold">{t.tarefa}</span>
                  <span className="block break-words text-sm text-cinza">
                    {t.evento.nome}
                    {t.entidade ? ` · ${t.entidade}` : ''}
                  </span>
                </span>
                <Etiqueta item={t} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CartaoEvento({ evento, principal }) {
  return (
    <div className={`flex flex-col gap-3 rounded-2xl border border-black/10 ${principal ? 'p-5' : 'p-4'}`}>
      <h3 className={principal ? 'text-xl font-bold' : 'text-base font-bold'}>{evento.nome}</h3>
      <p className="text-sm text-cinza">
        {intervalo(evento)}
        {evento.local ? ` · ${evento.local}` : ''}
      </p>
      <Progresso evento={evento} />
      <div>
        <Link
          to={`/eventos/${evento.id}`}
          className={`inline-flex h-10 items-center rounded-full border border-black/15 px-4 text-sm font-semibold ${FOCO}`}
        >
          Abrir checklist
          <span className="sr-only"> de {evento.nome}</span>
        </Link>
      </div>
    </div>
  );
}

// Blocos de eventos dos painéis da Direção e do Colaborador (GET /api/painel/eventos).
export default function PainelEventos() {
  const [estado, setEstado] = useState({ fase: 'a_carregar', dados: null, erro: '' });
  const pedido = useRef(0);

  const carregar = useCallback(async () => {
    const numero = (pedido.current += 1);
    setEstado({ fase: 'a_carregar', dados: null, erro: '' });
    try {
      const resposta = await apiFetch('/api/painel/eventos');
      const dados = await resposta.json().catch(() => ({}));
      if (numero !== pedido.current) return;
      setEstado({ fase: 'ok', dados, erro: '' });
    } catch (erro) {
      if (numero !== pedido.current || erro instanceof NaoAutorizado) return;
      const mensagem = erro instanceof ErroApi ? erro.message : SERVICO_INDISPONIVEL;
      setEstado({ fase: 'erro', dados: null, erro: mensagem });
    }
  }, []);

  useEffect(() => {
    carregar();
    return () => {
      pedido.current += 1;
    };
  }, [carregar]);

  if (estado.fase === 'a_carregar') {
    return (
      <p role="status" className="mt-6 text-sm text-cinza">
        A carregar eventos…
      </p>
    );
  }
  if (estado.fase === 'erro') {
    return (
      <div className="mt-6">
        <p role="alert" className="rounded-2xl bg-perigo/10 px-4 py-3 text-sm text-perigo">
          {estado.erro}
        </p>
        <button
          type="button"
          onClick={carregar}
          className={`mt-3 h-11 rounded-full bg-texto px-6 text-sm font-semibold text-white ${FOCO}`}
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  const { proximos_eventos: eventos = [], tarefas_urgentes: urgentes = [], proximos_prazos: prazos = [], contadores = {} } =
    estado.dados;

  if (eventos.length === 0 && urgentes.length === 0 && prazos.length === 0) {
    return <p className="mt-6 rounded-2xl bg-fundo p-4 text-sm text-cinza">Sem eventos próximos.</p>;
  }

  const [proximo, ...outros] = eventos;
  return (
    <div className="mt-6 flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Contador
          titulo="Tarefas por tratar"
          valor={contadores.tarefas_por_tratar ?? 0}
          detalhe={`Em ${contadores.eventos_com_tarefas_por_tratar ?? 0} eventos`}
        />
        <Contador
          titulo="Prazos nos próximos 30 dias"
          valor={contadores.prazos_30_dias ?? 0}
          detalhe={`${contadores.prazos_menos_15_dias ?? 0} com menos de 15 dias`}
        />
        <Contador titulo="Atrasadas" valor={contadores.tarefas_atrasadas ?? 0} destaque={(contadores.tarefas_atrasadas ?? 0) > 0} />
      </div>

      {urgentes.length > 0 && (
        <ListaPrazos titulo="Tarefas urgentes" id="titulo-urgentes" itens={urgentes} vazio="" />
      )}
      <ListaPrazos titulo="Próximos prazos" id="titulo-prazos" itens={prazos} vazio="Sem prazos próximos." />

      <section aria-labelledby="titulo-eventos" className="flex flex-col gap-3">
        <h2 id="titulo-eventos" className="text-lg font-bold">
          {proximo ? 'Próximo evento' : 'Eventos'}
        </h2>
        {proximo ? (
          <CartaoEvento evento={proximo} principal />
        ) : (
          <p className="text-sm text-cinza">Sem eventos próximos.</p>
        )}
        {outros.length > 0 && (
          <ul aria-label="Outros eventos" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {outros.map((e) => (
              <li key={e.id}>
                <CartaoEvento evento={e} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
