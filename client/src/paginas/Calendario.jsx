import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { apiFetch, ErroApi, NaoAutorizado } from '../api.js';
import { SERVICO_INDISPONIVEL } from '../auth/mensagens.js';
import { usePainel } from '../auth/PainelContext.jsx';
import { Janela } from '../componentes/janela.jsx';
import { NovoPrazo, PrazoManual } from '../componentes/prazos.jsx';
import { EtiquetaUrgencia } from '../componentes/urgencia.jsx';
import { areasDePrazo, podeCriarPrazo, rotuloArea } from '../navegacao/prazos.js';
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

// Lê ?data=AAAA-MM-DD&prazo=ID (ligações do painel). Sem uma data válida, ignora tudo.
function lerEndereco(parametros) {
  const data = parametros.get('data') ?? '';
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data);
  if (!partes) return null;
  const [ano, mes, dia] = [Number(partes[1]), Number(partes[2]) - 1, Number(partes[3])];
  const d = new Date(Date.UTC(ano, mes, dia));
  if (ano < 2000 || ano > 2100 || iso(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) !== data) return null;
  return { data, ano, mes, prazo: parametros.get('prazo') };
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
  return (
    <Janela titulo={item.titulo} aoFechar={aoFechar}>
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
        type="button"
        onClick={aoFechar}
        className={`mt-5 h-11 rounded-full bg-texto px-6 text-sm font-semibold text-white ${FOCO}`}
      >
        Fechar
      </button>
    </Janela>
  );
}

function origemDoPrazo(item) {
  if (item.tipo === 'evento') return `Evento: ${item.evento_nome}`;
  if (item.tipo === 'manual') return `Inserido à mão · Área: ${rotuloArea(item.area)}`;
  return `Documento: ${item.documento_titulo}`;
}

function LinhaPrazo({ item, aoAbrir }) {
  const a = APRESENTACAO_URGENCIA[item.urgencia];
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
          <span className="block break-words text-sm text-cinza">{origemDoPrazo(item)}</span>
        </span>
        <EtiquetaUrgencia item={item} />
      </button>
    </li>
  );
}

// B4 Calendário: prazos confirmados dos documentos, das tarefas dos eventos e inseridos à mão
// (GET /api/calendario). Os prazos à mão criam-se, editam-se e apagam-se aqui.
export default function Calendario() {
  const navigate = useNavigate();
  const { dados: painel } = usePainel();
  const areas = areasDePrazo(painel?.perfis);
  const podeCriar = podeCriarPrazo(painel?.perfis);
  const [parametros, setParametros] = useSearchParams();
  // Pedido vindo do endereço: lido uma vez, ao abrir o ecrã.
  const [doEndereco] = useState(() => lerEndereco(parametros));
  const [{ ano, mes }, setMes] = useState(() => (doEndereco ? { ano: doEndereco.ano, mes: doEndereco.mes } : mesInicial()));
  const [estado, setEstado] = useState({ fase: 'a_carregar', hoje: null, itens: [], erro: '' });
  const [diaSelecionado, setDiaSelecionado] = useState(doEndereco?.data ?? null);
  // Janela aberta: null, { tipo: 'novo' }, { tipo: 'documento', item } ou { tipo: 'manual', item }.
  const [janela, setJanela] = useState(null);
  // Muda depois de cada escrita, para voltar a pedir os prazos mesmo sem mudar de mês.
  const [versao, setVersao] = useState(0);
  const pedido = useRef(0);
  const botaoNovo = useRef(null);
  // Para onde vai o foco quando a janela fecha e o prazo que a abriu vai ser redesenhado.
  const destinoFoco = useRef(null);
  // Prazo à mão a abrir quando os dados chegarem; deixa de valer se a pessoa fizer outra coisa antes.
  const prazoPorAbrir = useRef(doEndereco?.prazo ?? null);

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
  }, [carregar, versao]);

  // Com os dados carregados, abre o prazo pedido no endereço (se existir) e limpa o endereço.
  useEffect(() => {
    if (estado.fase !== 'ok' || (!parametros.has('data') && !parametros.has('prazo'))) return;
    const id = prazoPorAbrir.current;
    prazoPorAbrir.current = null;
    const item = id ? estado.itens.find((i) => i.tipo === 'manual' && String(i.id) === id) : null;
    if (item) {
      destinoFoco.current = botaoNovo.current;
      setJanela({ tipo: 'manual', item });
    }
    const limpos = new URLSearchParams(parametros);
    limpos.delete('data');
    limpos.delete('prazo');
    setParametros(limpos, { replace: true });
  }, [estado, parametros, setParametros]);

  const escolherDia = (data) => {
    prazoPorAbrir.current = null;
    setDiaSelecionado(data);
  };
  const mudarMes = (delta) => {
    escolherDia(null);
    setMes(({ ano: a, mes: m }) => {
      const d = new Date(Date.UTC(a, m + delta, 1));
      return { ano: d.getUTCFullYear(), mes: d.getUTCMonth() };
    });
  };
  const irParaHoje = () => {
    escolherDia(null);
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

  const abrirJanela = (nova) => {
    prazoPorAbrir.current = null;
    destinoFoco.current = null;
    setJanela(nova);
  };
  const abrir = (item) => {
    if (item.tipo === 'evento') navigate(`/eventos/${item.evento_id}`);
    else abrirJanela({ tipo: item.tipo, item });
  };
  const fechar = () => setJanela(null);

  const fecharERecarregar = () => {
    destinoFoco.current = botaoNovo.current;
    setJanela(null);
    setVersao((v) => v + 1);
  };
  // Depois de criar ou editar: mostra o mês e o dia do prazo. A urgência vem do novo pedido.
  const aoGravar = (prazo) => {
    setMes({ ano: Number(prazo.data.slice(0, 4)), mes: Number(prazo.data.slice(5, 7)) - 1 });
    setDiaSelecionado(prazo.data);
    fecharERecarregar();
  };

  const nomeMes = `${MESES[mes].charAt(0).toUpperCase()}${MESES[mes].slice(1)} de ${ano}`;
  const botaoNav = `h-11 rounded-full border border-black/15 px-4 text-sm font-semibold ${FOCO}`;

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold sm:text-3xl">Calendário</h1>
        {podeCriar && (
          <button
            ref={botaoNovo}
            type="button"
            onClick={() => abrirJanela({ tipo: 'novo' })}
            className={`h-11 rounded-full bg-texto px-6 text-sm font-semibold text-white ${FOCO}`}
          >
            Novo prazo
          </button>
        )}
      </div>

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
                  onClick={() => escolherDia(selecionado ? null : celula.data)}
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
                  onClick={() => escolherDia(null)}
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
              <p className="mt-2 rounded-2xl bg-fundo p-4 text-sm text-cinza">
                {diaSelecionado ? 'Sem prazos neste dia.' : 'Sem prazos neste mês.'}
              </p>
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

      {janela?.tipo === 'documento' && <DetalheDocumento item={janela.item} aoFechar={fechar} />}
      {janela?.tipo === 'novo' && (
        <NovoPrazo areas={areas} aoGravado={aoGravar} aoFechar={fechar} destinoFoco={destinoFoco} />
      )}
      {janela?.tipo === 'manual' && (
        <PrazoManual
          item={janela.item}
          areas={areas}
          aoGravado={aoGravar}
          aoApagado={fecharERecarregar}
          aoFechar={({ recarregar }) => (recarregar ? fecharERecarregar() : fechar())}
          destinoFoco={destinoFoco}
        />
      )}
    </section>
  );
}
