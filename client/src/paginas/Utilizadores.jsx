import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch, ErroApi, NaoAutorizado } from '../api.js';
import { SERVICO_INDISPONIVEL, validarEmail } from '../auth/mensagens.js';
import { usePainel } from '../auth/PainelContext.jsx';
import { BotaoPrimario, Campo, ErroGeral } from '../componentes/formulario.jsx';
import { ESTADOS_CONVITE, PERFIS_CONVITE, rotuloDoPerfil } from '../navegacao/convites.js';
import { formatarData } from '../registo/datas.js';

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde';
const SEM_PERMISSAO = 'Só quem administra a conta (e tem o perfil Direção) pode gerir utilizadores e convites.';

function mensagemDe(erro) {
  if (erro instanceof ErroApi) {
    if (erro.status === 403 && (!erro.corpo?.codigo || erro.corpo.codigo === 'sem_permissao')) {
      return SEM_PERMISSAO;
    }
    return erro.message;
  }
  return SERVICO_INDISPONIVEL;
}

function Etiqueta({ children, classe = 'bg-verde-claro text-verde' }) {
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${classe}`}>
      {children}
    </span>
  );
}

function ResumoPlano({ plano }) {
  if (!plano) return null;
  const limite = plano.max_contas == null ? 'sem limite' : plano.max_contas;
  const usadas = plano.contas_membros + plano.convites_pendentes;
  return (
    <div className="rounded-2xl bg-fundo px-5 py-4 text-sm">
      <p className="font-semibold">Plano {plano.nome}</p>
      <p className="mt-1 text-cinza">
        Contas usadas: {usadas} de {limite} ({plano.contas_membros} membros e {plano.convites_pendentes}{' '}
        convites pendentes)
      </p>
      <p className="text-cinza">
        {plano.vagas_disponiveis == null
          ? 'Vagas disponíveis: sem limite'
          : `Vagas disponíveis: ${plano.vagas_disponiveis}`}
      </p>
    </div>
  );
}

function ListaMembros({ membros }) {
  if (membros.length === 0) return <p className="text-cinza">Ainda não há membros.</p>;
  return (
    <ul className="divide-y divide-black/10 rounded-2xl border border-black/10">
      {membros.map((m) => (
        <li
          key={m.utilizador_id}
          className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <p className="truncate font-semibold">{m.nome}</p>
            <p className="truncate text-sm text-cinza">{m.email}</p>
            {m.cargo && <p className="text-xs text-cinza">{m.cargo}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {m.admin_conta && <Etiqueta classe="bg-texto text-white">Administradora da conta</Etiqueta>}
            {(m.perfis ?? []).map((p) => (
              <Etiqueta key={p}>{rotuloDoPerfil(p)}</Etiqueta>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

function ListaConvites({ convites, aCancelar, aoCancelar }) {
  if (convites.length === 0) return <p className="text-cinza">Ainda não foram enviados convites.</p>;
  return (
    <ul className="divide-y divide-black/10 rounded-2xl border border-black/10">
      {convites.map((c) => {
        const estado = ESTADOS_CONVITE[c.estado] ?? { rotulo: c.estado, classe: 'bg-black/10 text-cinza' };
        return (
          <li
            key={c.id}
            className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="truncate font-semibold">{c.email}</p>
              <p className="text-sm text-cinza">
                {(c.perfis ?? []).map(rotuloDoPerfil).join(', ')}
                {c.expira_em && ` · válido até ${formatarData(c.expira_em)}`}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Etiqueta classe={estado.classe}>{estado.rotulo}</Etiqueta>
              {c.estado === 'pendente' && (
                <button
                  type="button"
                  disabled={aCancelar === c.id}
                  onClick={() => aoCancelar(c)}
                  aria-label={`Cancelar convite de ${c.email}`}
                  className={`h-10 rounded-full border border-black/15 px-4 text-sm font-semibold disabled:opacity-50 ${FOCO}`}
                >
                  {aCancelar === c.id ? 'A cancelar…' : 'Cancelar'}
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function FormularioConvite({ plano, aoConvidar }) {
  const [email, setEmail] = useState('');
  const [perfis, setPerfis] = useState([]);
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [aSubmeter, setASubmeter] = useState(false);

  const permitido = (chave) => !plano || (plano.perfis_permitidos ?? []).includes(chave);

  function alternar(chave) {
    setPerfis((atuais) => (atuais.includes(chave) ? atuais.filter((p) => p !== chave) : [...atuais, chave]));
  }

  async function submeter(evento) {
    evento.preventDefault();
    setErroGeral('');
    setSucesso('');
    const novos = {
      email: validarEmail(email),
      perfis: perfis.length ? '' : 'Escolha pelo menos um perfil.',
    };
    setErros(novos);
    if (novos.email || novos.perfis) return;
    setASubmeter(true);
    try {
      await apiFetch('/api/convites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), perfis }),
      });
      setSucesso(`Convite enviado para ${email.trim()}.`);
      setEmail('');
      setPerfis([]);
      setErros({});
      await aoConvidar();
    } catch (erro) {
      if (erro instanceof NaoAutorizado) return;
      const campos = erro instanceof ErroApi ? erro.corpo?.campos : null;
      if (campos && (campos.email || campos.perfis)) {
        setErros({ email: campos.email ?? '', perfis: campos.perfis ?? '' });
      } else {
        setErroGeral(mensagemDe(erro));
      }
    } finally {
      setASubmeter(false);
    }
  }

  return (
    <form onSubmit={submeter} noValidate className="space-y-5 rounded-2xl border border-black/10 p-5">
      <Campo
        etiqueta="Email da pessoa a convidar"
        type="email"
        autoComplete="off"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        erro={erros.email}
      />
      <fieldset aria-describedby={erros.perfis ? 'erro-perfis' : undefined}>
        <legend className="mb-2 text-sm font-semibold">Perfis</legend>
        <div className="space-y-2">
          {PERFIS_CONVITE.map((p) => {
            const livre = permitido(p.chave);
            return (
              <label
                key={p.chave}
                className={`flex items-start gap-3 rounded-2xl border border-black/10 px-4 py-3 text-sm ${
                  livre ? 'cursor-pointer' : 'cursor-not-allowed bg-fundo text-cinza'
                }`}
              >
                <input
                  type="checkbox"
                  className="mt-0.5 h-5 w-5 accent-verde"
                  checked={perfis.includes(p.chave)}
                  disabled={!livre}
                  onChange={() => alternar(p.chave)}
                />
                <span>
                  <span className="block font-semibold">{p.rotulo}</span>
                  {!livre && (
                    <span className="block text-xs">
                      Não está incluído no plano{plano?.nome ? ` ${plano.nome}` : ''}.
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
        {erros.perfis && (
          <p id="erro-perfis" role="alert" className="mt-1.5 text-sm text-perigo">
            {erros.perfis}
          </p>
        )}
      </fieldset>
      <ErroGeral mensagem={erroGeral} />
      {sucesso && (
        <p role="status" className="rounded-2xl bg-verde-claro px-4 py-3 text-sm text-verde">
          {sucesso}
        </p>
      )}
      <BotaoPrimario disabled={aSubmeter}>{aSubmeter ? 'A enviar…' : 'Enviar convite'}</BotaoPrimario>
    </form>
  );
}

function Conteudo() {
  const [dados, setDados] = useState({ estado: 'a_carregar', erro: '', membros: [], convites: [], plano: null });
  const [aCancelar, setACancelar] = useState(null);
  const [erroAcao, setErroAcao] = useState('');
  const pedido = useRef(0);

  const carregar = useCallback(async ({ silencioso = false } = {}) => {
    const numero = (pedido.current += 1);
    if (!silencioso) setDados((d) => ({ ...d, estado: 'a_carregar', erro: '' }));
    try {
      const [rm, rc] = await Promise.all([apiFetch('/api/membros'), apiFetch('/api/convites')]);
      const [m, c] = await Promise.all([rm.json().catch(() => ({})), rc.json().catch(() => ({}))]);
      if (numero !== pedido.current) return;
      setDados({
        estado: 'ok',
        erro: '',
        membros: m.membros ?? [],
        convites: c.convites ?? [],
        plano: c.plano ?? null,
      });
    } catch (erro) {
      if (numero !== pedido.current || erro instanceof NaoAutorizado) return;
      setDados((d) => ({ ...d, estado: 'erro', erro: mensagemDe(erro) }));
    }
  }, []);

  useEffect(() => {
    carregar();
    return () => {
      pedido.current += 1;
    };
  }, [carregar]);

  async function cancelar(convite) {
    setErroAcao('');
    setACancelar(convite.id);
    try {
      await apiFetch(`/api/convites/${encodeURIComponent(convite.id)}`, { method: 'DELETE' });
      await carregar({ silencioso: true });
    } catch (erro) {
      if (erro instanceof NaoAutorizado) return;
      setErroAcao(mensagemDe(erro));
      if (erro instanceof ErroApi && erro.status === 409) await carregar({ silencioso: true });
    } finally {
      setACancelar(null);
    }
  }

  if (dados.estado === 'a_carregar') {
    return (
      <p role="status" className="text-cinza">
        A carregar…
      </p>
    );
  }
  if (dados.estado === 'erro') {
    return (
      <div>
        <ErroGeral mensagem={dados.erro} />
        <button
          type="button"
          onClick={() => carregar()}
          className={`mt-4 h-11 rounded-full bg-texto px-6 text-sm font-semibold text-white ${FOCO}`}
        >
          Tentar novamente
        </button>
      </div>
    );
  }
  return (
    <div className="space-y-8">
      <ResumoPlano plano={dados.plano} />
      <section aria-labelledby="titulo-convidar" className="space-y-3">
        <h2 id="titulo-convidar" className="text-lg font-bold">
          Convidar
        </h2>
        <FormularioConvite plano={dados.plano} aoConvidar={() => carregar({ silencioso: true })} />
      </section>
      <section aria-labelledby="titulo-membros" className="space-y-3">
        <h2 id="titulo-membros" className="text-lg font-bold">
          Membros
        </h2>
        <ListaMembros membros={dados.membros} />
      </section>
      <section aria-labelledby="titulo-convites" className="space-y-3">
        <h2 id="titulo-convites" className="text-lg font-bold">
          Convites
        </h2>
        <ErroGeral mensagem={erroAcao} />
        <ListaConvites convites={dados.convites} aCancelar={aCancelar} aoCancelar={cancelar} />
      </section>
    </div>
  );
}

// B14 Utilizadores e perfis.
export default function Utilizadores() {
  const { dados } = usePainel();
  const item = dados.menu.find((i) => i.chave === 'utilizadores');
  if (!item) {
    return (
      <section>
        <h1 className="text-2xl font-bold">Sem acesso</h1>
        <p className="mt-2 text-cinza">Não tem acesso a este ecrã.</p>
      </section>
    );
  }
  return (
    <section className="max-w-3xl">
      <h1 className="mb-6 text-2xl font-bold sm:text-3xl">{item.rotulo}</h1>
      <Conteudo />
    </section>
  );
}
