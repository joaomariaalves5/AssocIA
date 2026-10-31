import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch, ErroApi, NaoAutorizado } from '../api.js';
import { SERVICO_INDISPONIVEL } from '../auth/mensagens.js';
import { usePainel } from '../auth/PainelContext.jsx';
import { CLASSE_LIGACAO, ErroGeral } from '../componentes/formulario.jsx';
import { hora, podeEditar, rotuloInclui, textoProgresso } from '../navegacao/eventos.js';
import { urgencia } from '../navegacao/urgencia.js';
import { formatarData } from '../registo/datas.js';
import { NOMES_PERFIS } from '../registo/planos.js';
import { SemAcesso } from './Eventos.jsx';

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde';

const ROTULO_A_CONFIRMAR = 'Enquadramento a confirmar';

const ESTILOS = {
  atrasado: { cartao: 'border-red-700 bg-red-50', etiqueta: 'bg-red-700 text-white' },
  urgente: { cartao: 'border-red-300 bg-red-50/50', etiqueta: 'bg-red-100 text-red-800' },
  proximo: { cartao: 'border-amber-300 bg-amber-50/50', etiqueta: 'bg-amber-100 text-amber-900' },
  distante: { cartao: 'border-black/10', etiqueta: 'bg-verde-claro text-verde' },
  tratada: { cartao: 'border-black/10 bg-black/[0.03]', etiqueta: 'bg-black/10 text-cinza' },
  sem_prazo: { cartao: 'border-black/10', etiqueta: '' },
};

function agrupar(tarefas) {
  const grupos = [];
  const porEntidade = new Map();
  const ordenadas = [...tarefas].sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
  for (const t of ordenadas) {
    if (!porEntidade.has(t.entidade)) {
      const grupo = { entidade: t.entidade, tarefas: [] };
      porEntidade.set(t.entidade, grupo);
      grupos.push(grupo);
    }
    porEntidade.get(t.entidade).tarefas.push(t);
  }
  return grupos;
}

function intervalo(e) {
  const inicio = formatarData(e.inicio);
  const fim = e.fim && e.fim !== e.inicio ? ` a ${formatarData(e.fim)}` : '';
  const horas = e.hora_inicio ? ` · ${hora(e.hora_inicio)}${e.hora_fim ? ` – ${hora(e.hora_fim)}` : ''}` : '';
  return `${inicio}${fim}${horas}`;
}

function rastoTratada(tarefa) {
  const quem = tarefa.tratada_por_nome ?? 'Utilizador removido';
  const perfil = tarefa.tratada_perfil ? ` (${NOMES_PERFIS[tarefa.tratada_perfil] ?? tarefa.tratada_perfil})` : '';
  const data = tarefa.tratada_em ? formatarData(String(tarefa.tratada_em).slice(0, 10), { comAno: false }) : '';
  return `Tratada por ${quem}${perfil}${data ? ` · ${data}` : ''}`;
}

function Tarefa({ tarefa, hoje, editavel, aGuardar, erro, aoAlternar }) {
  const u = urgencia(tarefa, hoje);
  const estilo = ESTILOS[u.nivel] ?? ESTILOS.sem_prazo;
  const ambigua = tarefa.estado_enquadramento === 'a_confirmar';
  return (
    <li className={`rounded-2xl border p-4 ${estilo.cartao}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="font-semibold">{tarefa.tarefa}</p>
        <div className="flex flex-wrap gap-2">
          {u.rotulo && (
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${estilo.etiqueta}`}>{u.rotulo}</span>
          )}
          {tarefa.a_verificar && (
            <span className="rounded-full bg-black/10 px-3 py-1 text-xs font-semibold">a verificar</span>
          )}
        </div>
      </div>
      {tarefa.prazo && (
        <p className="mt-1 text-sm font-semibold">até {formatarData(tarefa.prazo, { comAno: false })}</p>
      )}
      {tarefa.tratada && (
        <p className="mt-1 text-sm text-cinza">{rastoTratada(tarefa)}</p>
      )}
      {editavel && (
        <button
          type="button"
          disabled={aGuardar}
          aria-label={`${tarefa.tratada ? 'Desmarcar' : 'Marcar como tratada'}: ${tarefa.tarefa}`}
          onClick={() => aoAlternar(tarefa)}
          className={`mt-3 inline-flex h-11 items-center rounded-full border border-black/15 px-4 text-sm font-semibold disabled:opacity-50 ${FOCO}`}
        >
          {tarefa.tratada ? 'Desmarcar' : 'Marcar como tratada'}
        </button>
      )}
      {erro && (
        <p role="alert" className="mt-2 text-sm font-semibold text-red-800">
          {erro}
        </p>
      )}
      {ambigua && (
        <div className="mt-2 text-sm">
          <p className="font-semibold">{ROTULO_A_CONFIRMAR}</p>
          {tarefa.quem_perguntar && <p>Quem perguntar: {tarefa.quem_perguntar}</p>}
        </div>
      )}
      {tarefa.observacoes && <p className="mt-2 text-sm text-cinza">{tarefa.observacoes}</p>}
      <p className="mt-2 text-xs text-cinza">
        Fonte: {tarefa.fonte}
        {tarefa.data_verificacao ? ` · verificada a ${formatarData(tarefa.data_verificacao)}` : ''}
      </p>
    </li>
  );
}

// B8 Evento e checklist de licenças. `hoje` é injetável para testes.
export default function EventoChecklist({ hoje }) {
  const { id } = useParams();
  const { dados } = usePainel();
  const item = dados.menu.find((i) => i.chave === 'eventos');
  const [estado, setEstado] = useState({ fase: 'a_carregar', erro: '', evento: null, tarefas: [], tipos: [] });
  const [aGuardar, setAGuardar] = useState({});
  const [errosTarefa, setErrosTarefa] = useState({});
  const pedido = useRef(0);

  const alternar = useCallback(
    async (tarefa) => {
      setAGuardar((s) => ({ ...s, [tarefa.id]: true }));
      setErrosTarefa((s) => ({ ...s, [tarefa.id]: '' }));
      try {
        const resposta = await apiFetch(
          `/api/eventos/${encodeURIComponent(id)}/tarefas/${encodeURIComponent(tarefa.id)}/tratada`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tratada: !tarefa.tratada }),
          },
        );
        const corpo = await resposta.json().catch(() => ({}));
        if (corpo.tarefa) {
          setEstado((e) => ({ ...e, tarefas: e.tarefas.map((t) => (t.id === tarefa.id ? { ...t, ...corpo.tarefa } : t)) }));
        }
      } catch (erro) {
        if (erro instanceof NaoAutorizado) return;
        const mensagem = erro instanceof ErroApi ? erro.message : SERVICO_INDISPONIVEL;
        setErrosTarefa((s) => ({ ...s, [tarefa.id]: mensagem }));
      } finally {
        setAGuardar((s) => ({ ...s, [tarefa.id]: false }));
      }
    },
    [id],
  );

  const carregar = useCallback(async () => {
    const numero = (pedido.current += 1);
    setEstado((e) => ({ ...e, fase: 'a_carregar', erro: '' }));
    try {
      const [resposta, respostaOpcoes] = await Promise.all([
        apiFetch(`/api/eventos/${encodeURIComponent(id)}`),
        apiFetch('/api/eventos/opcoes').catch(() => null),
      ]);
      const corpo = await resposta.json().catch(() => ({}));
      const opcoes = respostaOpcoes ? await respostaOpcoes.json().catch(() => ({})) : {};
      if (numero !== pedido.current) return;
      setEstado({
        fase: 'ok',
        erro: '',
        evento: corpo.evento ?? null,
        tarefas: corpo.tarefas ?? [],
        tipos: opcoes.tipos ?? [],
      });
    } catch (erro) {
      if (numero !== pedido.current || erro instanceof NaoAutorizado) return;
      let mensagem = SERVICO_INDISPONIVEL;
      let fase = 'erro';
      if (erro instanceof ErroApi) {
        if (erro.status === 403) mensagem = 'Não tem permissão para ver este evento.';
        else if (erro.status === 404) {
          mensagem = 'Este evento não existe ou já não está disponível.';
          fase = 'nao_encontrado';
        } else mensagem = erro.message;
      }
      setEstado((e) => ({ ...e, fase, erro: mensagem }));
    }
  }, [id]);

  useEffect(() => {
    if (!item) return undefined;
    carregar();
    return () => {
      pedido.current += 1;
    };
  }, [carregar, item]);

  if (!item) return <SemAcesso />;
  const { fase, evento, tarefas, tipos } = estado;
  const referencia = hoje ?? new Date();
  const total = tarefas.length;
  const tratadas = tarefas.filter((t) => t.tratada).length;
  const percentagem = total > 0 ? Math.round((tratadas / total) * 100) : 0;
  const tipo = evento ? (tipos.find((t) => t.valor === evento.tipo)?.rotulo ?? evento.tipo) : '';
  const incluidos = evento ? Object.entries(evento.inclui ?? {}).filter(([, v]) => v).map(([k]) => rotuloInclui(k)) : [];

  return (
    <section className="max-w-3xl">
      <p className="mb-3 text-sm">
        <Link to="/eventos" className={CLASSE_LIGACAO}>
          Voltar a Eventos
        </Link>
      </p>
      {fase === 'a_carregar' && (
        <p role="status" className="text-cinza">
          A carregar…
        </p>
      )}
      {fase === 'nao_encontrado' && (
        <div role="alert">
          <h1 className="text-2xl font-bold">Evento não encontrado</h1>
          <p className="mt-2 text-cinza">{estado.erro}</p>
        </div>
      )}
      {fase === 'erro' && (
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
      {fase === 'ok' && evento && (
        <>
          <header className="mb-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-bold sm:text-3xl">{evento.nome}</h1>
              {podeEditar(dados.perfis) && (
                <Link
                  to={`/eventos/${encodeURIComponent(evento.id)}/editar`}
                  className={`inline-flex h-10 items-center rounded-full border border-black/15 px-4 text-sm font-semibold ${FOCO}`}
                >
                  Editar
                </Link>
              )}
            </div>
            <dl className="mt-3 grid gap-1 text-sm text-cinza sm:grid-cols-2">
              <div><dt className="inline font-semibold">Tipo: </dt><dd className="inline">{tipo}</dd></div>
              <div>
                <dt className="inline font-semibold">Local: </dt>
                <dd className="inline">
                  {evento.local}
                  {evento.concelho?.nome ? `, ${evento.concelho.nome}` : ''}
                </dd>
              </div>
              <div><dt className="inline font-semibold">Data e horário: </dt><dd className="inline">{intervalo(evento)}</dd></div>
              <div><dt className="inline font-semibold">Lotação: </dt><dd className="inline">{evento.lotacao} pessoas</dd></div>
              {incluidos.length > 0 && (
                <div className="sm:col-span-2">
                  <dt className="inline font-semibold">Inclui: </dt>
                  <dd className="inline">{incluidos.join(', ')}</dd>
                </div>
              )}
            </dl>
            <div className="mt-4">
              <p className="text-right text-sm font-semibold">
                {textoProgresso({ total_tarefas: total, tarefas_tratadas: tratadas })}
              </p>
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
          </header>
          {total === 0 ? (
            <p className="text-cinza">Este evento ainda não tem tarefas na checklist.</p>
          ) : (
            agrupar(tarefas).map((g) => (
              <section key={g.entidade} aria-label={g.entidade} className="mb-6">
                <h2 className="mb-2 text-lg font-bold">{g.entidade}</h2>
                <ul className="flex flex-col gap-3">
                  {g.tarefas.map((t) => (
                    <Tarefa
                      key={t.id}
                      tarefa={t}
                      hoje={referencia}
                      editavel={podeEditar(dados.perfis)}
                      aGuardar={!!aGuardar[t.id]}
                      erro={errosTarefa[t.id]}
                      aoAlternar={alternar}
                    />
                  ))}
                </ul>
              </section>
            ))
          )}
        </>
      )}
    </section>
  );
}
