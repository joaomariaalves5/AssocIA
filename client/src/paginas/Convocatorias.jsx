import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { apiFetch, ErroApi, NaoAutorizado } from '../api.js';
import { usePainel } from '../auth/PainelContext.jsx';
import { Campo, ErroGeral } from '../componentes/formulario.jsx';
import SeparadoresSocios from '../componentes/SeparadoresSocios.jsx';
import { formatarData, formatarDataExtenso, subtrairDias } from '../registo/datas.js';
import { SemAcesso } from './Eventos.jsx';
import { hojeIso } from './Quotas.jsx';
import { Etiqueta, mensagemDeErro } from './Socios.jsx';

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde';
const BOTAO_ESCURO = `h-11 rounded-full bg-texto px-6 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${FOCO}`;
const BOTAO_CLARO = `h-11 rounded-full border border-black/15 bg-white px-6 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${FOCO}`;

const MSG_SEM_PERMISSAO = 'Não tem permissão para ver as convocatórias.';
const MSG_SEM_PERMISSAO_ESCRITA = 'Não tem permissão para guardar convocatórias.';

// Limites iguais aos do servidor.
const MAX_LOCAL = 200;
const MAX_PONTOS = 30;
const MAX_PONTO = 300;

const ROTULO_ESTADO = { rascunho: 'Rascunho' };

const horaCurta = (hora) => String(hora ?? '').replace(':', 'h');
const contar = (n, singular, plural) => `${n} ${n === 1 ? singular : plural}`;

let proximaChave = 0;
const novoPonto = (texto = '') => ({ chave: (proximaChave += 1), texto });

function formularioDe(c) {
  return {
    id: c?.id ?? null,
    data: c?.data ?? '',
    hora: c?.hora ?? '',
    local: c?.local ?? '',
    pontos: c?.ordem_trabalhos?.length ? c.ordem_trabalhos.map((p) => novoPonto(p)) : [novoPonto()],
  };
}

// Mesma ordem da API: data, hora e criação, da mais recente para a mais antiga.
function comConvocatoria(lista, c) {
  const ordem = (x) => `${x.data} ${x.hora} ${x.criado_em ?? ''}`;
  return [...lista.filter((x) => x.id !== c.id), c].sort((a, b) => ordem(b).localeCompare(ordem(a)));
}

const semPontuacaoFinal = (texto) => texto.trim().replace(/[\s.,;:]+$/, '');

function PorPreencher({ children }) {
  return <span className="rounded bg-black/5 px-1 text-cinza">[{children}]</span>;
}

function PreVisualizacao({ valores, associacao }) {
  const id = useId();
  const data = formatarDataExtenso(valores.data);
  const local = semPontuacaoFinal(valores.local);
  const pontos = valores.pontos
    .map((p) => ({ chave: p.chave, texto: semPontuacaoFinal(p.texto) }))
    .filter((p) => p.texto);
  const hoje = formatarDataExtenso(hojeIso());

  return (
    <section aria-labelledby={id} className="min-w-0">
      <h2 id={id} className="mb-3 text-xs font-bold uppercase tracking-wide text-cinza">
        Pré-visualização
      </h2>
      <div className="rounded-3xl bg-verde-claro p-3 sm:p-5">
        <article className="break-words rounded-md bg-white px-5 py-7 text-sm leading-7 sm:px-10 sm:py-9">
          <p className="mb-1 text-center font-bold uppercase">{associacao.nome}</p>
          <p className="mb-5 text-center font-bold">CONVOCATÓRIA</p>
          <p>
            Nos termos dos estatutos, convoco os sócios da {associacao.nome} para a Assembleia Geral, a realizar no
            dia {data || <PorPreencher>data</PorPreencher>}, pelas{' '}
            {valores.hora ? horaCurta(valores.hora) : <PorPreencher>hora</PorPreencher>}, no seguinte local:{' '}
            {local || <PorPreencher>local</PorPreencher>}, com a seguinte ordem de trabalhos:
          </p>
          {pontos.length === 0 ? (
            <p className="my-5">
              <PorPreencher>ordem de trabalhos</PorPreencher>
            </p>
          ) : (
            <ol className="my-5 list-inside list-decimal">
              {pontos.map((p, i) => (
                <li key={p.chave}>
                  {p.texto}
                  {i === pontos.length - 1 ? '.' : ';'}
                </li>
              ))}
            </ol>
          )}
          <p>{associacao.concelho ? `${associacao.concelho}, ${hoje}` : hoje}</p>
          <p className="mt-5">O Presidente da Mesa da Assembleia Geral</p>
          <div aria-hidden="true" className="mt-10 w-56 max-w-full border-b border-texto" />
        </article>
      </div>
    </section>
  );
}

function Antecedencia({ dias, data, onGuardada }) {
  const [aEditar, setAEditar] = useState(false);
  const [valor, setValor] = useState('');
  const [erroCampo, setErroCampo] = useState('');
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [aGuardar, setAGuardar] = useState(false);
  const enviarAte = formatarData(subtrairDias(data, dias), { comAno: false });

  function abrir() {
    setValor(String(dias));
    setErro('');
    setErroCampo('');
    setAviso('');
    setAEditar(true);
  }

  async function submeter(evento) {
    evento.preventDefault();
    if (aGuardar) return;
    setErro('');
    setErroCampo('');
    setAGuardar(true);
    try {
      const resposta = await apiFetch('/api/convocatorias/antecedencia', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dias: Number(valor) }),
      });
      const corpo = await resposta.json();
      onGuardada(corpo.antecedencia_dias);
      setAEditar(false);
      setAviso('Antecedência guardada.');
    } catch (e) {
      if (e instanceof NaoAutorizado) return;
      if (e instanceof ErroApi && e.corpo?.campos?.dias) setErroCampo(e.corpo.campos.dias);
      else setErro(mensagemDeErro(e, MSG_SEM_PERMISSAO_ESCRITA));
    } finally {
      setAGuardar(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-verde px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 text-sm font-semibold">
          Os estatutos exigem {contar(dias, 'dia', 'dias')} de antecedência ·{' '}
          {enviarAte ? `enviar até ${enviarAte}` : 'indique a data para saber até quando enviar'}
        </p>
        {!aEditar && (
          <button type="button" onClick={abrir} aria-label="Alterar a antecedência" className={BOTAO_CLARO}>
            Alterar
          </button>
        )}
      </div>
      {aEditar && (
        <form onSubmit={submeter} noValidate aria-label="Antecedência da convocatória" className="flex flex-col gap-3">
          <Campo
            etiqueta="Dias de antecedência"
            type="number"
            min="1"
            max="60"
            step="1"
            inputMode="numeric"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            erro={erroCampo}
          />
          <ErroGeral mensagem={erro} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={aGuardar} className={BOTAO_ESCURO}>
              {aGuardar ? 'A guardar…' : 'Guardar antecedência'}
            </button>
            <button type="button" disabled={aGuardar} onClick={() => setAEditar(false)} className={BOTAO_CLARO}>
              Cancelar
            </button>
          </div>
        </form>
      )}
      {aviso && (
        <p role="status" className="text-sm text-verde">
          {aviso}
        </p>
      )}
    </div>
  );
}

function OrdemTrabalhos({ pontos, erro, onMudar }) {
  const idErro = useId();
  const mudar = (chave, texto) => onMudar(pontos.map((p) => (p.chave === chave ? { ...p, texto } : p)));
  return (
    <fieldset aria-describedby={erro ? idErro : undefined} className="min-w-0">
      <legend className="mb-2 text-sm font-semibold">Ordem de trabalhos</legend>
      <ol className="flex flex-col gap-2">
        {pontos.map((p, i) => (
          <li key={p.chave} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-verde-claro text-xs font-semibold text-verde"
            >
              {i + 1}
            </span>
            <input
              type="text"
              aria-label={`Ponto ${i + 1}`}
              aria-invalid={erro ? 'true' : undefined}
              maxLength={MAX_PONTO}
              value={p.texto}
              onChange={(e) => mudar(p.chave, e.target.value)}
              className={`h-11 min-w-0 flex-1 rounded-full border px-4 text-base ${
                erro ? 'border-perigo' : 'border-black/15'
              } ${FOCO}`}
            />
            {pontos.length > 1 && (
              <button
                type="button"
                aria-label={`Retirar o ponto ${i + 1}`}
                onClick={() => onMudar(pontos.filter((x) => x.chave !== p.chave))}
                className={`h-11 shrink-0 rounded-full px-3 text-sm font-semibold text-cinza hover:text-perigo ${FOCO}`}
              >
                Retirar
              </button>
            )}
          </li>
        ))}
      </ol>
      {erro && (
        <p id={idErro} role="alert" className="mt-1.5 text-sm text-perigo">
          {erro}
        </p>
      )}
      <button
        type="button"
        disabled={pontos.length >= MAX_PONTOS}
        onClick={() => onMudar([...pontos, novoPonto()])}
        className={`mt-2 min-h-11 text-sm font-semibold text-verde disabled:cursor-not-allowed disabled:opacity-50 ${FOCO}`}
      >
        Adicionar ponto
      </button>
    </fieldset>
  );
}

function LinhaConvocatoria({ convocatoria: c, aberta, bloqueada, onAbrir }) {
  const data = formatarData(c.data);
  const autor = [c.criado_por_nome, c.criado_perfil_rotulo && `(${c.criado_perfil_rotulo})`]
    .filter(Boolean)
    .join(' ');
  return (
    <li
      aria-current={aberta ? 'true' : undefined}
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${
        aberta ? 'border-verde' : 'border-black/10'
      }`}
    >
      <div className="min-w-0 break-words">
        <h3 className="font-bold">AG de {data}</h3>
        <p className="text-sm text-cinza">
          {horaCurta(c.hora)} · {c.local}
        </p>
        {autor && <p className="text-sm text-cinza">Criada por {autor}</p>}
      </div>
      <div className="flex items-center gap-3">
        {ROTULO_ESTADO[c.estado] && <Etiqueta>{ROTULO_ESTADO[c.estado]}</Etiqueta>}
        <button
          type="button"
          disabled={bloqueada}
          onClick={() => onAbrir(c)}
          aria-label={`Abrir a convocatória da AG de ${data}, ${horaCurta(c.hora)}, ${c.local}`}
          className={BOTAO_CLARO}
        >
          Abrir
        </button>
      </div>
    </li>
  );
}

function Editor({ dados, setDados }) {
  const idForm = useId();
  const [valores, setValores] = useState(() => formularioDe(null));
  const [campos, setCampos] = useState({});
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [aGuardar, setAGuardar] = useState(false);
  const emCurso = useRef(false);
  const titulo = useRef(null);

  const mudar = (nome, valor) => {
    setAviso('');
    setValores((v) => ({ ...v, [nome]: valor }));
  };

  function carregarNoFormulario(c) {
    setValores(formularioDe(c));
    setCampos({});
    setErro('');
    setAviso('');
    titulo.current?.focus();
  }

  async function guardar(evento) {
    evento.preventDefault();
    if (emCurso.current) return;
    emCurso.current = true;
    setCampos({});
    setErro('');
    setAviso('');
    setAGuardar(true);
    const { id, data, hora, local, pontos } = valores;
    try {
      const resposta = await apiFetch(id ? `/api/convocatorias/${encodeURIComponent(id)}` : '/api/convocatorias', {
        method: id ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data, hora, local, ordem_trabalhos: pontos.map((p) => p.texto) }),
      });
      const corpo = await resposta.json();
      setValores(formularioDe(corpo.convocatoria));
      setDados((d) => ({
        ...d,
        antecedencia_dias: corpo.antecedencia_dias,
        socios_com_voto: corpo.socios_com_voto,
        convocatorias: comConvocatoria(d.convocatorias, corpo.convocatoria),
      }));
      setAviso('Rascunho guardado.');
    } catch (e) {
      if (e instanceof NaoAutorizado) return;
      if (e instanceof ErroApi && e.corpo?.campos) setCampos(e.corpo.campos);
      setErro(mensagemDeErro(e, MSG_SEM_PERMISSAO_ESCRITA));
    } finally {
      emCurso.current = false;
      setAGuardar(false);
    }
  }

  const antecedenciaGuardada = (dias) =>
    setDados((d) => ({
      ...d,
      antecedencia_dias: dias,
      convocatorias: d.convocatorias.map((c) => ({ ...c, enviar_ate: subtrairDias(c.data, dias) })),
    }));

  return (
    <div className="flex flex-col gap-6">
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4 rounded-3xl border border-black/10 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 ref={titulo} tabIndex={-1} className={`text-xl font-bold ${FOCO}`}>
              {valores.id ? 'Editar convocatória' : 'Nova convocatória'}
            </h2>
            <button
              type="button"
              disabled={aGuardar}
              onClick={() => carregarNoFormulario(null)}
              className={BOTAO_CLARO}
            >
              Nova convocatória
            </button>
          </div>

          <form id={idForm} onSubmit={guardar} noValidate aria-label="Convocatória">
            <fieldset disabled={aGuardar} className="flex min-w-0 flex-col gap-4">
              <Campo etiqueta="Órgão" value="Assembleia Geral" readOnly erro={campos.orgao} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo
                  etiqueta="Data"
                  type="date"
                  value={valores.data}
                  onChange={(e) => mudar('data', e.target.value)}
                  erro={campos.data}
                />
                <Campo
                  etiqueta="Hora"
                  type="time"
                  value={valores.hora}
                  onChange={(e) => mudar('hora', e.target.value)}
                  erro={campos.hora}
                />
              </div>
              <Campo
                etiqueta="Local"
                type="text"
                maxLength={MAX_LOCAL}
                value={valores.local}
                onChange={(e) => mudar('local', e.target.value)}
                erro={campos.local}
              />
              <OrdemTrabalhos
                pontos={valores.pontos}
                erro={campos.ordem_trabalhos}
                onMudar={(pontos) => mudar('pontos', pontos)}
              />
            </fieldset>
          </form>

          <div className="rounded-2xl bg-verde-claro px-5 py-4 text-verde">
            <p className="text-sm font-semibold">
              {contar(dados.socios_com_voto, 'sócio', 'sócios')} com direito a voto
            </p>
            <p className="text-sm">Calculado automaticamente: sócios com a quota em dia.</p>
          </div>

          <Antecedencia dias={dados.antecedencia_dias} data={valores.data} onGuardada={antecedenciaGuardada} />

          <div className="flex flex-col gap-3 border-t border-black/10 pt-4">
            <ErroGeral mensagem={erro} />
            {aviso && (
              <p role="status" className="text-sm text-verde">
                {aviso}
              </p>
            )}
            <div className="flex justify-end">
              <button type="submit" form={idForm} disabled={aGuardar} className={BOTAO_ESCURO}>
                {aGuardar ? 'A guardar…' : 'Guardar rascunho'}
              </button>
            </div>
          </div>
        </div>

        <PreVisualizacao valores={valores} associacao={dados.associacao} />
      </div>

      <section aria-labelledby={`${idForm}-guardadas`} className="rounded-3xl border border-black/10 p-4 sm:p-6">
        <h2 id={`${idForm}-guardadas`} className="mb-3 text-lg font-bold">
          Convocatórias guardadas
        </h2>
        {dados.convocatorias.length === 0 ? (
          <p className="text-cinza">Ainda não há convocatórias guardadas.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {dados.convocatorias.map((c) => (
              <LinhaConvocatoria
                key={c.id}
                convocatoria={c}
                aberta={c.id === valores.id}
                bloqueada={aGuardar}
                onAbrir={carregarNoFormulario}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Ecra({ titulo, separadores }) {
  const [estado, setEstado] = useState({ fase: 'a_carregar', erro: '', dados: null });
  const pedido = useRef(0);

  const carregar = useCallback(async () => {
    const numero = (pedido.current += 1);
    setEstado({ fase: 'a_carregar', erro: '', dados: null });
    try {
      const resposta = await apiFetch('/api/convocatorias');
      const corpo = await resposta.json();
      if (numero !== pedido.current) return;
      setEstado({ fase: 'ok', erro: '', dados: { ...corpo, convocatorias: corpo.convocatorias ?? [] } });
    } catch (erro) {
      if (numero !== pedido.current || erro instanceof NaoAutorizado) return;
      if (erro instanceof ErroApi && erro.status === 403) {
        setEstado({ fase: 'sem_acesso', erro: '', dados: null });
        return;
      }
      setEstado({ fase: 'erro', erro: mensagemDeErro(erro, MSG_SEM_PERMISSAO), dados: null });
    }
  }, []);

  useEffect(() => {
    carregar();
    return () => {
      pedido.current += 1;
    };
  }, [carregar]);

  const setDados = useCallback((mudanca) => setEstado((e) => ({ ...e, dados: mudanca(e.dados) })), []);

  if (estado.fase === 'sem_acesso') return <SemAcesso />;

  return (
    <section className="max-w-6xl">
      <h1 className="mb-6 text-2xl font-bold sm:text-3xl">{titulo}</h1>
      {separadores && <SeparadoresSocios />}
      {estado.fase === 'a_carregar' && (
        <p role="status" className="text-cinza">
          A carregar…
        </p>
      )}
      {estado.fase === 'erro' && (
        <div>
          <ErroGeral mensagem={estado.erro} />
          <button type="button" onClick={carregar} className={`mt-4 ${BOTAO_ESCURO}`}>
            Tentar novamente
          </button>
        </div>
      )}
      {estado.fase === 'ok' && <Editor dados={estado.dados} setDados={setDados} />}
    </section>
  );
}

// B12 AG e convocatórias. origem: "ag" (Mesa da AG, em /ag) ou "socios" (Direção, separador).
// Sem acesso, o ecrã não é montado e nada é pedido à API.
export default function Convocatorias({ origem }) {
  const { dados } = usePainel();
  const item = dados.menu.find((i) => i.chave === origem);
  const perfis = dados.perfis ?? [];
  const direcao = perfis.includes('direcao');
  const permitido = direcao || (origem === 'ag' && perfis.includes('mesa_ag'));
  if (!item || !permitido) return <SemAcesso />;
  return <Ecra key={origem} titulo={item.rotulo} separadores={origem === 'socios'} />;
}
