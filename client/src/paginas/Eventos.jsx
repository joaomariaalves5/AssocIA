import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { apiFetch, ErroApi, NaoAutorizado } from '../api.js';
import { SERVICO_INDISPONIVEL } from '../auth/mensagens.js';
import { usePainel } from '../auth/PainelContext.jsx';
import { CLASSE_LIGACAO, ErroGeral } from '../componentes/formulario.jsx';
import { hora, podeCriar, podeEditar, textoProgresso } from '../navegacao/eventos.js';
import { formatarData } from '../registo/datas.js';

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde';

export function SemAcesso() {
  return (
    <section>
      <h1 className="text-2xl font-bold">Sem acesso</h1>
      <p className="mt-2 text-cinza">Não tem acesso a este ecrã.</p>
    </section>
  );
}

function intervalo(e) {
  const inicio = `${formatarData(e.inicio)}${e.hora_inicio ? ` · ${hora(e.hora_inicio)}` : ''}`;
  if (e.fim === e.inicio && !e.hora_fim) return inicio;
  const fim = `${e.fim !== e.inicio ? formatarData(e.fim) : ''}${e.hora_fim ? ` ${hora(e.hora_fim)}` : ''}`.trim();
  return fim ? `${inicio} – ${fim}` : inicio;
}

function CartaoEvento({ evento, editavel }) {
  const total = evento.total_tarefas ?? 0;
  const tratadas = evento.tarefas_tratadas ?? 0;
  const percentagem = total > 0 ? Math.round((tratadas / total) * 100) : 0;
  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-black/10 p-5">
      <h2 className="text-lg font-bold">
        <Link
          to={`/eventos/${encodeURIComponent(evento.id)}`}
          className={`hover:underline ${FOCO}`}
        >
          {evento.nome}
        </Link>
      </h2>
      <p className="text-sm text-cinza">{intervalo(evento)}</p>
      <p className="text-sm text-cinza">
        {evento.local}
        {evento.concelho?.nome ? `, ${evento.concelho.nome}` : ''}
      </p>
      <p className="text-sm text-cinza">Lotação: {evento.lotacao} pessoas</p>
      <div>
        <p className="text-right text-sm font-semibold">{textoProgresso(evento)}</p>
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
      {editavel && (
        <div>
          <Link
            to={`/eventos/${encodeURIComponent(evento.id)}/editar`}
            aria-label={`Editar ${evento.nome}`}
            className={`inline-flex h-10 items-center rounded-full border border-black/15 px-4 text-sm font-semibold ${FOCO}`}
          >
            Editar
          </Link>
        </div>
      )}
    </li>
  );
}

// B6 Eventos.
export default function Eventos() {
  const { dados } = usePainel();
  const location = useLocation();
  const item = dados.menu.find((i) => i.chave === 'eventos');
  const [estado, setEstado] = useState({ fase: 'a_carregar', erro: '', eventos: [] });
  const pedido = useRef(0);

  const carregar = useCallback(async () => {
    const numero = (pedido.current += 1);
    setEstado((e) => ({ ...e, fase: 'a_carregar', erro: '' }));
    try {
      const resposta = await apiFetch('/api/eventos');
      const corpo = await resposta.json().catch(() => ({}));
      if (numero !== pedido.current) return;
      setEstado({ fase: 'ok', erro: '', eventos: corpo.eventos ?? [] });
    } catch (erro) {
      if (numero !== pedido.current || erro instanceof NaoAutorizado) return;
      const mensagem =
        erro instanceof ErroApi
          ? erro.status === 403
            ? 'Não tem permissão para ver os eventos.'
            : erro.message
          : SERVICO_INDISPONIVEL;
      setEstado((e) => ({ ...e, fase: 'erro', erro: mensagem }));
    }
  }, []);

  useEffect(() => {
    if (!item) return undefined;
    carregar();
    return () => {
      pedido.current += 1;
    };
  }, [carregar, item]);

  if (!item) return <SemAcesso />;
  const aviso = location.state?.aviso;
  const criar = podeCriar(dados.perfis);
  const editar = podeEditar(dados.perfis);

  return (
    <section className="max-w-5xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold sm:text-3xl">{item.rotulo}</h1>
        {criar && (
          <Link
            to="/eventos/novo"
            className={`inline-flex h-12 items-center rounded-full bg-texto px-6 font-semibold text-white ${FOCO}`}
          >
            Novo evento
          </Link>
        )}
      </div>
      {aviso && (
        <p role="status" className="mb-4 rounded-2xl bg-verde-claro px-4 py-3 text-sm text-verde">
          {aviso}
        </p>
      )}
      {estado.fase === 'a_carregar' && (
        <p role="status" className="text-cinza">
          A carregar…
        </p>
      )}
      {estado.fase === 'erro' && (
        <div>
          <ErroGeral mensagem={estado.erro} />
          <button
            type="button"
            onClick={carregar}
            className={`mt-4 h-11 rounded-full bg-texto px-6 text-sm font-semibold text-white ${FOCO}`}
          >
            Tentar novamente
          </button>
        </div>
      )}
      {estado.fase === 'ok' &&
        (estado.eventos.length === 0 ? (
          <p className="text-cinza">
            Ainda não há eventos.
            {criar && (
              <>
                {' '}
                <Link to="/eventos/novo" className={CLASSE_LIGACAO}>
                  Criar o primeiro evento
                </Link>
              </>
            )}
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {estado.eventos.map((e) => (
              <CartaoEvento key={e.id} evento={e} editavel={editar} />
            ))}
          </ul>
        ))}
    </section>
  );
}
