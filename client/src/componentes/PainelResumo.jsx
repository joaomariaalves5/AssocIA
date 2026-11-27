import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, ErroApi, NaoAutorizado } from '../api.js';
import { SERVICO_INDISPONIVEL } from '../auth/mensagens.js';
import { textoProgresso } from '../navegacao/eventos.js';
import { formatarData } from '../registo/datas.js';
import ListaPrazos from './ListaPrazos.jsx';

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde';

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

// Painéis B1 (Direção), B2 (Mesa da AG) e B3 (Colaborador), com um só pedido (GET /api/painel/resumo).
// Os blocos de eventos só aparecem à Direção e ao Colaborador; vários perfis somam o que veem.
export default function PainelResumo({ perfis }) {
  const verEventos = perfis.includes('direcao') || perfis.includes('colaborador');
  const [estado, setEstado] = useState({ fase: 'a_carregar', dados: null, erro: '' });
  const pedido = useRef(0);

  const carregar = useCallback(async () => {
    const numero = (pedido.current += 1);
    setEstado({ fase: 'a_carregar', dados: null, erro: '' });
    try {
      const resposta = await apiFetch('/api/painel/resumo');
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
        A carregar o painel…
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

  const prazos30 = contadores.prazos_30_dias ?? 0;
  const menos15 = contadores.prazos_menos_15_dias ?? 0;
  const atrasadas = contadores.tarefas_atrasadas ?? 0;

  const lista = (
    <ListaPrazos
      titulo={verEventos ? 'Próximos prazos' : 'Próximos prazos da AG'}
      id="titulo-prazos"
      itens={prazos}
      vazio="Sem prazos próximos."
      acao={
        <Link to="/calendario" className={`inline-flex h-10 items-center text-sm font-semibold text-verde underline ${FOCO}`}>
          Ver calendário
        </Link>
      }
    />
  );

  if (!verEventos) {
    return (
      <div className="mt-6 flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Contador titulo="Prazos nos próximos 30 dias" valor={prazos30} />
          <Contador titulo="Com menos de 15 dias" valor={menos15} destaque={menos15 > 0} />
        </div>
        {lista}
      </div>
    );
  }

  const porTratar = contadores.tarefas_por_tratar ?? 0;
  const eventosPorTratar = contadores.eventos_com_tarefas_por_tratar ?? 0;

  // Tarefas sem prazo, ou de eventos já passados, contam mesmo sem nada nas listas.
  if (eventos.length === 0 && urgentes.length === 0 && prazos.length === 0 && porTratar === 0) {
    return <p className="mt-6 rounded-2xl bg-fundo p-4 text-sm text-cinza">Sem eventos próximos.</p>;
  }

  const [proximo, ...outros] = eventos;
  return (
    <div className="mt-6 flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Contador
          titulo="Tarefas por tratar"
          valor={porTratar}
          detalhe={`Em ${eventosPorTratar} ${eventosPorTratar === 1 ? 'evento' : 'eventos'}`}
        />
        <Contador titulo="Prazos nos próximos 30 dias" valor={prazos30} detalhe={`${menos15} com menos de 15 dias`} />
        <Contador titulo="Atrasadas" valor={atrasadas} destaque={atrasadas > 0} />
      </div>

      {urgentes.length > 0 && (
        <ListaPrazos titulo="Tarefas urgentes" id="titulo-urgentes" itens={urgentes} vazio="" />
      )}
      {lista}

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
