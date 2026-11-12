import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch, ErroApi, NaoAutorizado } from '../api.js';
import { SERVICO_INDISPONIVEL } from '../auth/mensagens.js';
import { APRESENTACAO_URGENCIA, NIVEIS_URGENCIA } from '../navegacao/urgencia.js';
import { formatarData } from '../registo/datas.js';

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde';
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const DIAS_SEMANA = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];

const dois = (n) => String(n).padStart(2, '0');
const iso = (ano, mes, dia) => `${ano}-${dois(mes + 1)}-${dois(dia)}`;

// Dias da grelha (semana a começar à segunda), com margem do mês anterior e seguinte.
function construirGrelha(ano, mes) {
  const primeiro = new Date(Date.UTC(ano, mes, 1));
  const recuo = (primeiro.getUTCDay() + 6) % 7;
  const diasDoMes = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  const semanas = Math.ceil((recuo + diasDoMes) / 7);
  const dias = [];
  for (let i = 0; i < semanas * 7; i += 1) {
    const d = new Date(Date.UTC(ano, mes, 1 - recuo + i));
    dias.push({
      data: iso(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
      dia: d.getUTCDate(),
      doMes: d.getUTCMonth() === mes,
    });
  }
  return dias;
}

function mesInicial() {
  const agora = new Date();
  return { ano: agora.getFullYear(), mes: agora.getMonth() };
}

function descricaoDias(item) {
  const n = Math.abs(item.dias);
  const unidade = n === 1 ? 'dia' : 'dias';
  if (item.dias < 0) return `há ${n} ${unidade}`;
  if (item.dias === 0) return 'hoje';
  return `em ${n} ${unidade}`;
}

function EtiquetaUrgencia({ item }) {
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

function Legenda() {
  return (
    <ul aria-label="Legenda de urgência" className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-cinza">
      {NIVEIS_URGENCIA.map((nivel) => (
        <li key={nivel} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`h-3 w-3 rounded-full ${APRESENTACAO_URGENCIA[nivel].ponto}`} />
          {APRESENTACAO_URGENCIA[nivel].rotulo}
        </li>
      ))}
    </ul>
  );
}

function DetalheDocumento({ item, aoFechar }) {
  const botao = useRef(null);
  useEffect(() => {
    botao.current?.focus();
    const aoTecla = (e) => {
      if (e.key === 'Escape') aoFechar();
    };
    document.addEventListener('keydown', aoTecla);
    return () => document.removeEventListener('keydown', aoTecla);
  }, [aoFechar]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-prazo-documento"
        className="max-h-full w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 sm:rounded-2xl"
      >
        <h2 id="titulo-prazo-documento" className="break-words text-xl font-bold">
          {item.titulo}
        </h2>
        <p className="mt-1 text-sm font-semibold">{formatarData(item.data)}</p>
        <div className="mt-2">
          <EtiquetaUrgencia item={item} />
        </div>
        <dl className="mt-4 flex flex-col gap-3 text-sm">
          <div>
            <dt className="text-cinza">Documento de origem</dt>
            <dd className="break-words font-semibold">{item.documento_titulo}</dd>
          </div>
          <div>
            <dt className="text-cinza">Trecho de origem</dt>
            <dd>
              <blockquote className="mt-1 break-words rounded-xl border-l-4 border-verde bg-fundo p-3 italic">
                {item.trecho_origem}
              </blockquote>
            </dd>
          </div>
          <div>
            <dt className="sr-only">Confirmação</dt>
            <dd>
              Confirmado por {item.confirmado_por_nome ?? 'Utilizador removido'}
              {item.confirmado_perfil_rotulo ? ` (${item.confirmado_perfil_rotulo})` : ''}
            </dd>
          </div>
        </dl>
        <button
          ref={botao}
          type="button"
          onClick={aoFechar}
          className={`mt-5 h-11 rounded-full bg-texto px-6 text-sm font-semibold text-white ${FOCO}`}
        >
          Fechar
        </button>
      </div>
    </div>
  );
}

function LinhaPrazo({ item, aoAbrir }) {
  const a = APRESENTACAO_URGENCIA[item.urgencia];
  const origem = item.tipo === 'evento' ? item.evento_nome : item.documento_titulo;
  return (
    <li>
      <button
        type="button"
        onClick={() => aoAbrir(item)}
        className={`flex w-full items-center gap-3 border-l-4 p-3 text-left hover:bg-black/5 ${a?.borda ?? 'border-cinza'} ${FOCO}`}
      >
        <span className="w-14 shrink-0 text-sm font-bold">{formatarData(item.data, { comAno: false })}</span>
        <span className="min-w-0 flex-1">
          <span className="block break-words font-semibold">{item.titulo}</span>
          <span className="block break-words text-sm text-cinza">
            {item.tipo === 'evento' ? 'Evento' : 'Documento'}: {origem}
          </span>
        </span>
        <EtiquetaUrgencia item={item} />
      </button>
    </li>
  );
}

// B4 Calendário: prazos confirmados dos documentos e prazos das tarefas dos eventos (GET /api/calendario).
export default function Calendario() {
  const navigate = useNavigate();
  const [{ ano, mes }, setMes] = useState(mesInicial);
  const [estado, setEstado] = useState({ fase: 'a_carregar', hoje: null, itens: [], erro: '' });
  const [diaSelecionado, setDiaSelecionado] = useState(null);
  const [documento, setDocumento] = useState(null);
  const pedido = useRef(0);

  const grelha = useMemo(() => construirGrelha(ano, mes), [ano, mes]);
  const de = grelha[0].data;
  const ate = grelha[grelha.length - 1].data;

  const carregar = useCallback(async () => {
    const numero = (pedido.current += 1);
    setEstado((e) => ({ ...e, fase: 'a_carregar', erro: '' }));
    try {
      const resposta = await apiFetch(`/api/calendario?de=${de}&ate=${ate}`);
      const dados = await resposta.json().catch(() => ({}));
      if (numero !== pedido.current) return;
      setEstado({ fase: 'ok', hoje: dados.hoje ?? null, itens: dados.itens ?? [], erro: '' });
    } catch (erro) {
      if (numero !== pedido.current || erro instanceof NaoAutorizado) return;
      const mensagem = erro instanceof ErroApi ? erro.message : SERVICO_INDISPONIVEL;
      setEstado({ fase: 'erro', hoje: null, itens: [], erro: mensagem });
    }
  }, [de, ate]);

  useEffect(() => {
    carregar();
    return () => {
      pedido.current += 1;
    };
  }, [carregar]);

  const mudarMes = (delta) => {
    setDiaSelecionado(null);
    setMes(({ ano: a, mes: m }) => {
      const d = new Date(Date.UTC(a, m + delta, 1));
      return { ano: d.getUTCFullYear(), mes: d.getUTCMonth() };
    });
  };
  const irParaHoje = () => {
    setDiaSelecionado(null);
    setMes(estado.hoje ? { ano: Number(estado.hoje.slice(0, 4)), mes: Number(estado.hoje.slice(5, 7)) - 1 } : mesInicial());
  };

  const porDia = useMemo(() => {
    const mapa = new Map();
    for (const item of estado.itens) {
      if (!mapa.has(item.data)) mapa.set(item.data, []);
      mapa.get(item.data).push(item);
    }
    return mapa;
  }, [estado.itens]);

  const prefixoMes = `${ano}-${dois(mes + 1)}-`;
  const itensDoMes = estado.itens.filter((i) => i.data.startsWith(prefixoMes));
  const itensLista = diaSelecionado ? porDia.get(diaSelecionado) ?? [] : itensDoMes;

  const abrir = (item) => {
    if (item.tipo === 'evento') navigate(`/eventos/${item.evento_id}`);
    else setDocumento(item);
  };
  const fechar = useCallback(() => setDocumento(null), []);

  const nomeMes = `${MESES[mes].charAt(0).toUpperCase()}${MESES[mes].slice(1)} de ${ano}`;
  const botaoNav = `h-11 rounded-full border border-black/15 px-4 text-sm font-semibold ${FOCO}`;

  return (
    <section>
      <h1 className="text-2xl font-bold sm:text-3xl">Calendário</h1>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => mudarMes(-1)} className={botaoNav} aria-label="Mês anterior">
          ‹
        </button>
        <h2 aria-live="polite" className="min-w-0 flex-1 text-center text-lg font-bold sm:flex-none sm:px-4">
          {nomeMes}
        </h2>
        <button type="button" onClick={() => mudarMes(1)} className={botaoNav} aria-label="Mês seguinte">
          ›
        </button>
        <button type="button" onClick={irParaHoje} className={botaoNav}>
          Hoje
        </button>
      </div>

      <div className="mt-3">
        <Legenda />
      </div>

      {estado.fase === 'erro' && (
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
      )}

      {estado.fase !== 'erro' && (
        <>
          <div role="grid" aria-label={`Prazos de ${nomeMes}`} className="mt-4 grid grid-cols-7 gap-px overflow-hidden rounded-2xl border border-black/10 bg-black/10">
            {DIAS_SEMANA.map((d) => (
              <div key={d} role="columnheader" className="bg-fundo py-1 text-center text-xs font-semibold uppercase text-cinza">
                {d}
              </div>
            ))}
            {grelha.map((celula) => {
              const itens = porDia.get(celula.data) ?? [];
              const eHoje = celula.data === estado.hoje;
              const selecionado = celula.data === diaSelecionado;
              const rotulo = `${formatarData(celula.data, { comAno: false })}${eHoje ? ' (hoje)' : ''}: ${
                itens.length === 0 ? 'sem prazos' : itens.length === 1 ? '1 prazo' : `${itens.length} prazos`
              }`;
              return (
                <button
                  key={celula.data}
                  type="button"
                  role="gridcell"
                  disabled={itens.length === 0}
                  aria-label={rotulo}
                  aria-pressed={itens.length > 0 ? selecionado : undefined}
                  onClick={() => setDiaSelecionado(selecionado ? null : celula.data)}
                  className={`flex min-h-14 flex-col items-center gap-1 p-1 text-sm sm:min-h-20 sm:items-start sm:p-2 ${
                    celula.doMes ? 'bg-white' : 'bg-fundo/60 text-cinza'
                  } ${selecionado ? 'ring-2 ring-inset ring-verde' : ''} ${itens.length > 0 ? 'hover:bg-verde-claro' : ''} ${FOCO}`}
                >
                  <span
                    className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-semibold ${
                      eHoje ? 'bg-texto text-white' : ''
                    }`}
                  >
                    {celula.dia}
                  </span>
                  <span aria-hidden="true" className="flex flex-wrap justify-center gap-1 sm:justify-start">
                    {itens.slice(0, 6).map((i) => (
                      <span
                        key={`${i.tipo}-${i.id}`}
                        className={`h-2.5 w-2.5 rounded-full ${APRESENTACAO_URGENCIA[i.urgencia]?.ponto ?? 'bg-cinza'}`}
                      />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>

          <section aria-labelledby="titulo-prazos-mes" className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="titulo-prazos-mes" className="text-lg font-bold">
                {diaSelecionado ? `Prazos de ${formatarData(diaSelecionado, { comAno: false })}` : 'Prazos do mês'}
              </h2>
              {diaSelecionado && (
                <button
                  type="button"
                  onClick={() => setDiaSelecionado(null)}
                  className={`h-11 rounded-full border border-black/15 px-4 text-sm font-semibold ${FOCO}`}
                >
                  Ver todo o mês
                </button>
              )}
            </div>
            {estado.fase === 'a_carregar' ? (
              <p role="status" className="mt-2 text-sm text-cinza">
                A carregar prazos…
              </p>
            ) : itensLista.length === 0 ? (
              <p className="mt-2 rounded-2xl bg-fundo p-4 text-sm text-cinza">Sem prazos neste mês.</p>
            ) : (
              <ul className="mt-2 divide-y divide-black/10 overflow-hidden rounded-2xl border border-black/10">
                {itensLista.map((item) => (
                  <LinhaPrazo key={`${item.tipo}-${item.id}`} item={item} aoAbrir={abrir} />
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {documento && <DetalheDocumento item={documento} aoFechar={fechar} />}
    </section>
  );
}
