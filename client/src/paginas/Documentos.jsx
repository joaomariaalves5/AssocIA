import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch, ErroApi, NaoAutorizado } from '../api.js';
import { SERVICO_INDISPONIVEL } from '../auth/mensagens.js';
import { usePainel } from '../auth/PainelContext.jsx';
import { BotaoPrimario, Campo, ErroGeral, Nota, Selecao } from '../componentes/formulario.jsx';
import { formatarData } from '../registo/datas.js';

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde';

const MSG_SEM_PERMISSAO = 'Não tem permissão para ver os documentos.';
const MSG_LEITURA_FALHOU = 'Não foi possível ler o documento.';

export function tamanhoLegivel(bytes) {
  const n = Number(bytes) || 0;
  const formatar = (v) => v.toFixed(1).replace('.', ',');
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${formatar(n / 1024)} KB`;
  return `${formatar(n / (1024 * 1024))} MB`;
}

function megabytes(bytes) {
  return (bytes / (1024 * 1024)).toFixed(1).replace('.', ',').replace(/,0$/, '');
}

function listaDeFormatos(limites) {
  const rotulos = limites.formatos.map((f) => f.rotulo);
  if (rotulos.length < 2) return rotulos.join('');
  return `${rotulos.slice(0, -1).join(', ')} ou ${rotulos[rotulos.length - 1]}`;
}

function dicaFicheiro(limites) {
  if (!limites) return undefined;
  return `${listaDeFormatos(limites)}, até ${megabytes(limites.tamanho_maximo_bytes)} MB`;
}

function validarFicheiro(ficheiro, limites) {
  if (!ficheiro || !limites) return '';
  const extensao = ficheiro.name.split('.').pop().toLowerCase();
  if (!limites.formatos.some((f) => f.extensao === extensao)) {
    return `O ficheiro tem de ser ${listaDeFormatos(limites)}.`;
  }
  if (ficheiro.size > limites.tamanho_maximo_bytes) {
    return `O ficheiro tem mais de ${megabytes(limites.tamanho_maximo_bytes)} MB.`;
  }
  return '';
}

function mensagemDeErro(erro) {
  if (erro instanceof ErroApi) {
    return erro.status === 403 ? MSG_SEM_PERMISSAO : erro.message;
  }
  return SERVICO_INDISPONIVEL;
}

function SemPermissao() {
  return (
    <section>
      <h1 className="text-2xl font-bold">Sem permissão</h1>
      <p role="alert" className="mt-2 text-cinza">
        {MSG_SEM_PERMISSAO}
      </p>
    </section>
  );
}

function podeLer(documento, perfis, utilizadorId) {
  if (documento.estado_leitura === 'lido') return false;
  if (perfis.includes('direcao')) return true;
  return perfis.includes('mesa_ag') && !!utilizadorId && documento.carregado_por === utilizadorId;
}

const MSG_DECISAO_FALHOU = 'Não foi possível concluir a ação. Tente novamente.';
const MSG_SEM_PERMISSAO_DECIDIR = 'Não tem permissão para decidir as propostas deste documento.';
const PADRAO_DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

function podeDecidir(documento, perfis, utilizadorId) {
  if (perfis.includes('direcao')) return true;
  return perfis.includes('mesa_ag') && !!utilizadorId && documento.carregado_por === utilizadorId;
}

function validarEdicao(descricao, data) {
  const campos = {};
  if (!descricao.trim()) campos.descricao = 'Indique a descrição do prazo.';
  if (!PADRAO_DATA_ISO.test(data) || !formatarData(data)) campos.data = 'Indique uma data válida.';
  return campos;
}

const BOTAO_BASE = `h-11 rounded-full px-5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${FOCO}`;

function Proposta({ proposta, permitirDecidir, onGuardar, onConfirmar, onRejeitar }) {
  const [aEditar, setAEditar] = useState(false);
  const [descricao, setDescricao] = useState(proposta.descricao);
  const [data, setData] = useState(proposta.data ?? '');
  const [campos, setCampos] = useState({});
  const [erro, setErro] = useState('');
  const [aDecidir, setADecidir] = useState(false);
  const botaoEditar = useRef(null);
  const veioDaEdicao = useRef(false);

  useEffect(() => {
    if (!aEditar && veioDaEdicao.current) {
      veioDaEdicao.current = false;
      botaoEditar.current?.focus();
    }
  }, [aEditar]);

  function abrirEdicao() {
    setDescricao(proposta.descricao);
    setData(proposta.data ?? '');
    setCampos({});
    setErro('');
    setAEditar(true);
  }

  function fecharEdicao() {
    veioDaEdicao.current = true;
    setAEditar(false);
  }

  async function executar(acao) {
    setADecidir(true);
    setErro('');
    try {
      return await acao();
    } finally {
      setADecidir(false);
    }
  }

  async function guardar(evento) {
    evento.preventDefault();
    if (aDecidir) return;
    const problemas = validarEdicao(descricao, data);
    setCampos(problemas);
    if (Object.keys(problemas).length) return;
    const resultado = await executar(() => onGuardar(proposta, { descricao: descricao.trim(), data }));
    if (resultado?.ok) {
      fecharEdicao();
    } else {
      setCampos(resultado?.campos ?? {});
      setErro(resultado?.campos ? '' : (resultado?.mensagem ?? ''));
    }
  }

  async function decidir(acao) {
    if (aDecidir) return;
    const resultado = await executar(() => acao(proposta));
    if (resultado && !resultado.ok) setErro(resultado.mensagem);
  }

  return (
    <li className="rounded-2xl border border-black/10 p-4">
      <p className="mb-2 inline-block rounded-full bg-verde-claro px-3 py-1 text-xs font-semibold text-verde">
        Proposta da IA
      </p>
      {aEditar ? (
        <form
          onSubmit={guardar}
          noValidate
          aria-label={`Editar proposta ${proposta.descricao}`}
          className="flex flex-col gap-3"
        >
          <Campo
            etiqueta="Descrição"
            value={descricao}
            autoFocus
            onChange={(e) => setDescricao(e.target.value)}
            erro={campos.descricao}
          />
          <Campo
            etiqueta="Data"
            type="date"
            value={data}
            onChange={(e) => setData(e.target.value)}
            erro={campos.data}
          />
          <ErroGeral mensagem={erro} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={aDecidir} className={`${BOTAO_BASE} bg-texto text-white`}>
              {aDecidir ? 'A guardar…' : 'Guardar'}
            </button>
            <button
              type="button"
              disabled={aDecidir}
              onClick={fecharEdicao}
              className={`${BOTAO_BASE} border border-black/15`}
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="font-semibold">{proposta.descricao}</p>
          <p className="text-sm text-cinza">
            {formatarData(proposta.data)}
            {proposta.inferida && (
              <span className="ml-2 rounded-full bg-perigo/10 px-2 py-0.5 text-xs font-semibold text-perigo">
                verifique
              </span>
            )}
          </p>
        </>
      )}
      <blockquote className="mt-3 border-l-4 border-verde bg-fundo px-4 py-3 text-base text-texto">
        <p className="mb-1 text-xs font-semibold text-cinza">Trecho de origem</p>
        {`“${proposta.trecho_origem}”`}
      </blockquote>
      {permitirDecidir && !aEditar && (
        <div className="mt-3">
          <ErroGeral mensagem={erro} />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={aDecidir}
              onClick={() => decidir(onConfirmar)}
              aria-label={`Confirmar ${proposta.descricao}`}
              className={`${BOTAO_BASE} bg-verde text-white`}
            >
              {aDecidir ? 'A guardar…' : 'Confirmar'}
            </button>
            <button
              type="button"
              ref={botaoEditar}
              disabled={aDecidir}
              onClick={abrirEdicao}
              aria-label={`Editar ${proposta.descricao}`}
              className={`${BOTAO_BASE} border border-black/15`}
            >
              Editar
            </button>
            <button
              type="button"
              disabled={aDecidir}
              onClick={() => decidir(onRejeitar)}
              aria-label={`Rejeitar ${proposta.descricao}`}
              className={`${BOTAO_BASE} border border-perigo/40 text-perigo`}
            >
              Rejeitar
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

function PropostasDoDocumento({ documento, leitura, propostas, aviso, permitirDecidir, acoes }) {
  const nome = documento.titulo || documento.nome_ficheiro;
  const falhou = leitura?.fase === 'erro' || (!leitura && documento.estado_leitura === 'falhou');
  const refAviso = useRef(null);
  useEffect(() => {
    if (aviso) refAviso.current?.focus();
  }, [aviso]);
  let corpo = null;
  if (falhou) {
    corpo = (
      <div role="alert" className="rounded-2xl bg-perigo/10 px-4 py-3 text-sm text-perigo">
        <p>{MSG_LEITURA_FALHOU}</p>
        {leitura?.mensagem && <p>{leitura.mensagem}</p>}
      </div>
    );
  } else if (propostas?.length) {
    corpo = (
      <ul className="flex flex-col gap-3">
        {propostas.map((p) => (
          <Proposta
            key={p.id}
            proposta={p}
            permitirDecidir={permitirDecidir}
            onGuardar={acoes.guardar}
            onConfirmar={acoes.confirmar}
            onRejeitar={acoes.rejeitar}
          />
        ))}
      </ul>
    );
  } else if (!aviso && documento.estado_leitura === 'lido' && propostas && propostas.length === 0) {
    corpo = <Nota>A IA não encontrou prazos neste documento.</Nota>;
  }
  if (!corpo && !aviso) return null;
  return (
    <div className="mb-5">
      <h3 className="mb-2 text-base font-bold">{nome}</h3>
      {aviso && (
        <p
          ref={refAviso}
          tabIndex={-1}
          role={aviso.tipo === 'erro' ? 'alert' : 'status'}
          className={`mb-3 rounded-2xl px-4 py-3 text-sm ${
            aviso.tipo === 'erro' ? 'bg-perigo/10 text-perigo' : 'bg-verde-claro text-verde'
          }`}
        >
          {aviso.texto}
        </p>
      )}
      {corpo}
    </div>
  );
}

function avisoDePrazos(total) {
  if (!total) return '';
  return total === 1
    ? '1 prazo confirmado a partir deste documento também é apagado e sai do calendário.'
    : `${total} prazos confirmados a partir deste documento também são apagados e saem do calendário.`;
}

function ConfirmarEliminacao({ documento, onConfirmar, onCancelar }) {
  const [aEliminar, setAEliminar] = useState(false);
  const [erro, setErro] = useState('');
  const nome = documento.titulo || documento.nome_ficheiro;
  const prazos = avisoDePrazos(documento.total_prazos);

  async function confirmar() {
    if (aEliminar) return;
    setAEliminar(true);
    setErro('');
    const resultado = await onConfirmar(documento);
    // Com sucesso a linha desaparece: não há estado para atualizar.
    if (resultado.ok) return;
    setErro(resultado.mensagem);
    setAEliminar(false);
  }

  return (
    <div role="group" aria-label={`Confirmar a eliminação de ${nome}`} className="w-full rounded-2xl bg-perigo/10 p-4">
      <p className="font-semibold text-perigo">{`Eliminar "${nome}"?`}</p>
      <p className="mt-1 text-sm">O ficheiro e as propostas da IA são apagados. Não é possível anular.</p>
      {prazos && <p className="mt-1 text-sm font-semibold">{prazos}</p>}
      <div className="mt-3">
        <ErroGeral mensagem={erro} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={aEliminar}
          onClick={confirmar}
          className={`${BOTAO_BASE} bg-perigo text-white`}
        >
          {aEliminar ? 'A eliminar…' : 'Eliminar definitivamente'}
        </button>
        <button
          type="button"
          autoFocus
          disabled={aEliminar}
          onClick={onCancelar}
          className={`${BOTAO_BASE} border border-black/15 bg-white`}
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}

function LinhaDocumento({ documento, aAbrir, onAbrir, mostrarLer, aLer, onLer, onEliminar }) {
  const [aConfirmar, setAConfirmar] = useState(false);
  const botaoEliminar = useRef(null);
  const cancelou = useRef(false);
  useEffect(() => {
    if (!aConfirmar && cancelou.current) {
      cancelou.current = false;
      botaoEliminar.current?.focus();
    }
  }, [aConfirmar]);
  const perfil = documento.carregado_perfil_rotulo;
  const quem = documento.carregado_por_nome
    ? `Carregado por ${documento.carregado_por_nome}`
    : 'Carregado por alguém que já não está na associação';
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 p-5">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-verde">{documento.tipo_rotulo}</p>
        <h3 className="text-lg font-bold">{documento.titulo || documento.nome_ficheiro}</h3>
        <p className="text-sm text-cinza">
          {documento.nome_ficheiro} · {String(documento.formato ?? '').toUpperCase()} ·{' '}
          {tamanhoLegivel(documento.tamanho_bytes)}
        </p>
        <p className="text-sm text-cinza">
          {quem}
          {perfil ? ` (${perfil})` : ''} · {formatarData(documento.carregado_em, { comAno: false })}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {mostrarLer && (
          <button
            type="button"
            disabled={aLer}
            onClick={() => onLer(documento)}
            aria-label={`${aLer ? 'A ler' : 'Ler com IA'} ${documento.titulo || documento.nome_ficheiro}`}
            className={`h-10 rounded-full bg-texto px-5 text-sm font-semibold text-white disabled:opacity-50 ${FOCO}`}
          >
            {aLer ? 'A ler…' : 'Ler com IA'}
          </button>
        )}
        <button
          type="button"
          disabled={aAbrir}
          onClick={() => onAbrir(documento)}
          aria-label={`Abrir ${documento.titulo || documento.nome_ficheiro}`}
          className={`h-10 rounded-full border border-black/15 px-5 text-sm font-semibold disabled:opacity-50 ${FOCO}`}
        >
          Abrir
        </button>
        {documento.pode_eliminar && (
          <button
            type="button"
            ref={botaoEliminar}
            disabled={aLer || aConfirmar}
            onClick={() => setAConfirmar(true)}
            aria-label={`Eliminar ${documento.titulo || documento.nome_ficheiro}`}
            className={`h-10 rounded-full border border-perigo/40 px-5 text-sm font-semibold text-perigo disabled:opacity-50 ${FOCO}`}
          >
            Eliminar
          </button>
        )}
      </div>
      {aConfirmar && (
        <ConfirmarEliminacao
          documento={documento}
          onConfirmar={onEliminar}
          onCancelar={() => {
            cancelou.current = true;
            setAConfirmar(false);
          }}
        />
      )}
    </li>
  );
}

// B5 Documentos.
export default function Documentos() {
  const { dados } = usePainel();
  const item = dados.menu.find((i) => i.chave === 'documentos');
  const [estado, setEstado] = useState({ fase: 'a_carregar', erro: '', documentos: [], tipos: [], limites: null });
  const pedido = useRef(0);

  const [tipo, setTipo] = useState('');
  const [titulo, setTitulo] = useState('');
  const [ficheiro, setFicheiro] = useState(null);
  const [chaveInput, setChaveInput] = useState(0);
  const [aEnviar, setAEnviar] = useState(false);
  const [erroEnvio, setErroEnvio] = useState('');
  const [erroFicheiro, setErroFicheiro] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [aAbrirId, setAAbrirId] = useState(null);
  const [eliminado, setEliminado] = useState('');
  const refEliminado = useRef(null);
  const [leituras, setLeituras] = useState({});
  const [propostas, setPropostas] = useState({});
  const [avisos, setAvisos] = useState({});
  const aLerRef = useRef(new Set());
  const pedidasRef = useRef(new Set());
  const perfis = dados.perfis ?? [];
  const veIA = perfis.includes('direcao') || perfis.includes('mesa_ag');
  const utilizadorId = dados.utilizador?.id;

  const carregar = useCallback(async () => {
    const numero = (pedido.current += 1);
    setEstado((e) => ({ ...e, fase: e.fase === 'ok' ? 'ok' : 'a_carregar', erro: '' }));
    try {
      const resposta = await apiFetch('/api/documentos');
      const corpo = await resposta.json().catch(() => ({}));
      if (numero !== pedido.current) return;
      setEstado({
        fase: 'ok',
        erro: '',
        documentos: corpo.documentos ?? [],
        tipos: corpo.tipos ?? [],
        limites: corpo.limites ?? null,
      });
    } catch (erro) {
      if (numero !== pedido.current || erro instanceof NaoAutorizado) return;
      setEstado((e) => ({
        ...e,
        fase: erro instanceof ErroApi && erro.status === 403 ? 'sem_permissao' : 'erro',
        erro: mensagemDeErro(erro),
      }));
    }
  }, []);

  useEffect(() => {
    if (!item) return undefined;
    carregar();
    return () => {
      pedido.current += 1;
    };
  }, [carregar, item]);

  // A linha eliminada desaparece: o foco passa para a mensagem de confirmação.
  useEffect(() => {
    if (eliminado) refEliminado.current?.focus();
  }, [eliminado]);

  async function enviar(evento) {
    evento.preventDefault();
    if (aEnviar || !tipo || !ficheiro) return;
    const problema = validarFicheiro(ficheiro, estado.limites);
    if (problema) {
      setErroFicheiro(problema);
      return;
    }
    setAEnviar(true);
    setErroEnvio('');
    setConfirmacao('');
    setEliminado('');
    try {
      const corpo = new FormData();
      corpo.append('tipo', tipo);
      if (titulo.trim()) corpo.append('titulo', titulo.trim());
      corpo.append('ficheiro', ficheiro);
      const resposta = await apiFetch('/api/documentos', { method: 'POST', body: corpo });
      const criado = (await resposta.json().catch(() => ({})))?.documento;
      setConfirmacao(`Documento "${criado?.titulo || criado?.nome_ficheiro || ficheiro.name}" carregado.`);
      setTipo('');
      setTitulo('');
      setFicheiro(null);
      setChaveInput((c) => c + 1);
      await carregar();
    } catch (erro) {
      if (erro instanceof NaoAutorizado) return;
      setErroEnvio(mensagemDeErro(erro));
    } finally {
      setAEnviar(false);
    }
  }

  useEffect(() => {
    if (!veIA || estado.fase !== 'ok') return;
    estado.documentos.forEach(async (d) => {
      if (d.estado_leitura !== 'lido' || !(d.total_propostas > 0) || pedidasRef.current.has(d.id)) return;
      pedidasRef.current.add(d.id);
      try {
        const resposta = await apiFetch(`/api/documentos/${encodeURIComponent(d.id)}/propostas`);
        const corpo = await resposta.json().catch(() => ({}));
        setPropostas((p) => ({ ...p, [d.id]: corpo.propostas ?? [] }));
      } catch {
        // 403 ou falha de rede: o ecrã continua sem as propostas deste documento.
      }
    });
  }, [estado.documentos, estado.fase, veIA]);

  // Quem decidiu vem sempre da resposta do servidor (nome e rótulo do perfil gravados).
  function quemDecidiu(nome, rotulo) {
    if (!nome) return '';
    return rotulo ? `${nome} (${rotulo})` : nome;
  }

  // Mantém o contador de pendentes do documento igual à lista mostrada.
  function definirTotal(documentoId, total) {
    setEstado((e) => ({
      ...e,
      documentos: (e.documentos ?? []).map((d) =>
        d.id === documentoId
          ? { ...d, total_propostas: typeof total === 'function' ? total(d.total_propostas ?? 0) : total }
          : d,
      ),
    }));
  }

  function avisar(documentoId, tipo, texto) {
    setAvisos((a) => ({ ...a, [documentoId]: { tipo, texto, id: Date.now() } }));
  }

  async function recarregarPropostas(documentoId) {
    try {
      const resposta = await apiFetch(`/api/documentos/${encodeURIComponent(documentoId)}/propostas`);
      const corpo = await resposta.json().catch(() => ({}));
      const lista = corpo.propostas ?? [];
      setPropostas((p) => ({ ...p, [documentoId]: lista }));
      definirTotal(documentoId, lista.length);
    } catch {
      // mantém a lista atual
    }
  }

  function removerProposta(documentoId, propostaId) {
    setPropostas((p) => ({ ...p, [documentoId]: (p[documentoId] ?? []).filter((x) => x.id !== propostaId) }));
    definirTotal(documentoId, (n) => Math.max(0, n - 1));
  }

  async function pedirDecisao(proposta, sufixo, metodo, corpo) {
    const base = `/api/documentos/${encodeURIComponent(proposta.documento_id)}/propostas/${encodeURIComponent(proposta.id)}`;
    const opcoes = { method: metodo };
    if (corpo) {
      opcoes.body = JSON.stringify(corpo);
      opcoes.headers = { 'Content-Type': 'application/json' };
    }
    const resposta = await apiFetch(`${base}${sufixo}`, opcoes);
    return resposta.json().catch(() => ({}));
  }

  // 403, 404 e 409: explica o que aconteceu e atualiza a lista de pendentes.
  function tratarErroDecisao(erro, proposta) {
    if (erro instanceof NaoAutorizado) return { ok: false, mensagem: '' };
    if (erro instanceof ErroApi && [403, 404, 409].includes(erro.status)) {
      const texto = erro.status === 403 ? MSG_SEM_PERMISSAO_DECIDIR : erro.message || MSG_DECISAO_FALHOU;
      avisar(proposta.documento_id, 'erro', texto);
      recarregarPropostas(proposta.documento_id);
      // O aviso do documento já mostra o texto; evita repeti-lo na proposta.
      return { ok: false, mensagem: '' };
    }
    return { ok: false, mensagem: mensagemDeErro(erro) || MSG_DECISAO_FALHOU };
  }

  const acoes = {
    async guardar(proposta, alteracoes) {
      try {
        const corpo = await pedirDecisao(proposta, '', 'PATCH', alteracoes);
        const nova = corpo.proposta ?? { ...alteracoes, inferida: false };
        setPropostas((p) => ({
          ...p,
          [proposta.documento_id]: (p[proposta.documento_id] ?? []).map((x) =>
            x.id === proposta.id ? { ...x, ...nova } : x,
          ),
        }));
        return { ok: true };
      } catch (erro) {
        if (erro instanceof ErroApi && erro.status === 400 && erro.corpo?.campos) {
          return { ok: false, campos: erro.corpo.campos, mensagem: erro.message };
        }
        return tratarErroDecisao(erro, proposta);
      }
    },
    async confirmar(proposta) {
      try {
        const corpo = await pedirDecisao(proposta, '/confirmar', 'POST');
        const prazo = corpo.prazo ?? {};
        const data = formatarData(prazo.data ?? proposta.data);
        const quem = quemDecidiu(prazo.confirmado_por_nome, prazo.confirmado_perfil_rotulo);
        removerProposta(proposta.documento_id, proposta.id);
        setEstado((e) => ({
          ...e,
          documentos: e.documentos.map((d) =>
            d.id === proposta.documento_id ? { ...d, total_prazos: (d.total_prazos ?? 0) + 1 } : d,
          ),
        }));
        avisar(
          proposta.documento_id,
          'ok',
          `Prazo "${prazo.descricao ?? proposta.descricao}"${data ? ` (${data})` : ''} confirmado${quem ? ` por ${quem}` : ''}.`,
        );
        return { ok: true };
      } catch (erro) {
        return tratarErroDecisao(erro, proposta);
      }
    },
    async rejeitar(proposta) {
      try {
        const corpo = await pedirDecisao(proposta, '/rejeitar', 'POST');
        const quem = quemDecidiu(corpo.proposta?.decidido_por_nome, corpo.proposta?.decidido_perfil_rotulo);
        removerProposta(proposta.documento_id, proposta.id);
        avisar(
          proposta.documento_id,
          'ok',
          `Proposta "${proposta.descricao}" rejeitada${quem ? ` por ${quem}` : ''}.`,
        );
        return { ok: true };
      } catch (erro) {
        return tratarErroDecisao(erro, proposta);
      }
    },
  };

  async function ler(documento) {
    if (aLerRef.current.has(documento.id)) return;
    aLerRef.current.add(documento.id);
    setLeituras((l) => ({ ...l, [documento.id]: { fase: 'a_ler' } }));
    try {
      const resposta = await apiFetch(`/api/documentos/${encodeURIComponent(documento.id)}/ler`, { method: 'POST' });
      const corpo = await resposta.json().catch(() => ({}));
      const novas = corpo.propostas ?? [];
      pedidasRef.current.add(documento.id);
      setPropostas((p) => ({ ...p, [documento.id]: novas }));
      setLeituras((l) => ({ ...l, [documento.id]: { fase: 'ok' } }));
      setEstado((e) => ({
        ...e,
        documentos: e.documentos.map((d) =>
          d.id === documento.id ? { ...d, estado_leitura: 'lido', total_propostas: novas.length } : d,
        ),
      }));
    } catch (erro) {
      if (erro instanceof NaoAutorizado) return;
      const mensagem = erro instanceof ErroApi && erro.corpo?.codigo === 'sem_texto' ? erro.message : '';
      setLeituras((l) => ({ ...l, [documento.id]: { fase: 'erro', mensagem } }));
      if (!(erro instanceof ErroApi && (erro.status === 409 || erro.status === 403))) {
        setEstado((e) => ({
          ...e,
          documentos: e.documentos.map((d) => (d.id === documento.id ? { ...d, estado_leitura: 'falhou' } : d)),
        }));
      }
    } finally {
      aLerRef.current.delete(documento.id);
    }
  }

  async function eliminar(documento) {
    try {
      await apiFetch(`/api/documentos/${encodeURIComponent(documento.id)}`, { method: 'DELETE' });
    } catch (erro) {
      if (erro instanceof NaoAutorizado) return { ok: false, mensagem: '' };
      // 404: já tinha sido eliminado, por isso sai da lista na mesma.
      if (!(erro instanceof ErroApi && erro.status === 404)) {
        return { ok: false, mensagem: erro instanceof ErroApi ? erro.message : SERVICO_INDISPONIVEL };
      }
    }
    setEstado((e) => ({ ...e, documentos: e.documentos.filter((d) => d.id !== documento.id) }));
    setConfirmacao('');
    setEliminado(`Documento "${documento.titulo || documento.nome_ficheiro}" eliminado.`);
    return { ok: true };
  }

  async function abrir(documento) {
    setAAbrirId(documento.id);
    setErroEnvio('');
    try {
      const resposta = await apiFetch(`/api/documentos/${encodeURIComponent(documento.id)}/ficheiro`);
      const { url } = await resposta.json();
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
    } catch (erro) {
      if (!(erro instanceof NaoAutorizado)) setErroEnvio(mensagemDeErro(erro));
    } finally {
      setAAbrirId(null);
    }
  }

  if (!item || estado.fase === 'sem_permissao') return <SemPermissao />;

  return (
    <section className="max-w-5xl">
      <h1 className="mb-6 text-2xl font-bold sm:text-3xl">{item.rotulo}</h1>

      {estado.fase === 'a_carregar' && (
        <p role="status" className="text-cinza">
          A carregar…
        </p>
      )}
      {estado.fase === 'erro' && (
        <div className="mb-6">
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

      {estado.fase === 'ok' && (
        <>
          <form
            onSubmit={enviar}
            className="mb-8 flex flex-col gap-4 rounded-2xl border border-black/10 p-5"
            noValidate
          >
            <h2 className="text-lg font-bold">Carregar documento</h2>
            <Selecao etiqueta="Tipo de documento" value={tipo} onChange={(e) => setTipo(e.target.value)}>
              <option value="">Escolha o tipo</option>
              {estado.tipos.map((t) => (
                <option key={t.valor} value={t.valor}>
                  {t.rotulo}
                </option>
              ))}
            </Selecao>
            <Campo
              etiqueta="Título (opcional)"
              value={titulo}
              maxLength={estado.limites?.titulo_maximo}
              onChange={(e) => setTitulo(e.target.value)}
            />
            <Campo
              key={chaveInput}
              etiqueta="Ficheiro"
              type="file"
              accept={estado.limites?.formatos.map((f) => `.${f.extensao}`).join(',')}
              dica={dicaFicheiro(estado.limites)}
              erro={erroFicheiro}
              onChange={(e) => {
                const escolhido = e.target.files?.[0] ?? null;
                setFicheiro(escolhido);
                setErroFicheiro(validarFicheiro(escolhido, estado.limites));
                setErroEnvio('');
                setConfirmacao('');
              }}
            />
            <ErroGeral mensagem={erroEnvio} />
            {confirmacao && (
              <p role="status" className="rounded-2xl bg-verde-claro px-4 py-3 text-sm text-verde">
                {confirmacao}
              </p>
            )}
            <div>
              <BotaoPrimario disabled={aEnviar || !tipo || !ficheiro || !!erroFicheiro} className="h-12 px-8 font-semibold rounded-full bg-texto text-white disabled:opacity-50">
                {aEnviar ? 'A enviar…' : 'Carregar'}
              </BotaoPrimario>
            </div>
          </form>

          {eliminado && (
            <p
              ref={refEliminado}
              tabIndex={-1}
              role="status"
              className="mb-3 rounded-2xl bg-verde-claro px-4 py-3 text-sm text-verde"
            >
              {eliminado}
            </p>
          )}

          {estado.documentos.length === 0 ? (
            <p className="text-cinza">Ainda não há documentos.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {estado.documentos.map((d) => (
                <LinhaDocumento
                  key={d.id}
                  documento={d}
                  aAbrir={aAbrirId === d.id}
                  onAbrir={abrir}
                  mostrarLer={veIA && podeLer(d, perfis, utilizadorId)}
                  aLer={leituras[d.id]?.fase === 'a_ler'}
                  onLer={ler}
                  onEliminar={eliminar}
                />
              ))}
            </ul>
          )}

          {veIA && (
            <section className="mt-8" aria-labelledby="propostas-ia">
              <h2 id="propostas-ia" className="mb-1 text-lg font-bold">
                Propostas da IA
              </h2>
              <p className="mb-4 text-sm text-cinza">Use apenas documentos fictícios ou sem dados pessoais.</p>
              <p role="status" aria-live="polite" className="mb-3 text-sm text-cinza">
                {Object.values(leituras).some((l) => l.fase === 'a_ler') ? 'A ler…' : ''}
              </p>
              {estado.documentos.map((d) => (
                <PropostasDoDocumento
                  key={d.id}
                  documento={d}
                  leitura={leituras[d.id]}
                  propostas={propostas[d.id]}
                  aviso={avisos[d.id]}
                  permitirDecidir={podeDecidir(d, perfis, utilizadorId)}
                  acoes={acoes}
                />
              ))}
            </section>
          )}
        </>
      )}
    </section>
  );
}
