import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch, ErroApi, NaoAutorizado } from '../api.js';
import { SERVICO_INDISPONIVEL } from '../auth/mensagens.js';
import { usePainel } from '../auth/PainelContext.jsx';
import { BotaoPrimario, Campo, ErroGeral, Nota, Selecao } from '../componentes/formulario.jsx';
import { formatarData } from '../registo/datas.js';

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde';

const MSG_SEM_PERMISSAO = 'Não tem permissão para ver os documentos.';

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

function LinhaDocumento({ documento, aAbrir, onAbrir }) {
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
      <button
        type="button"
        disabled={aAbrir}
        onClick={() => onAbrir(documento)}
        aria-label={`Abrir ${documento.titulo || documento.nome_ficheiro}`}
        className={`h-10 rounded-full border border-black/15 px-5 text-sm font-semibold disabled:opacity-50 ${FOCO}`}
      >
        Abrir
      </button>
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
                />
              ))}
            </ul>
          )}

          <div className="mt-8" aria-disabled="true">
            <h2 className="mb-2 text-lg font-bold text-cinza">Propostas da IA</h2>
            <Nota>As propostas da IA aparecem aqui quando carregar uma ata.</Nota>
          </div>
        </>
      )}
    </section>
  );
}
