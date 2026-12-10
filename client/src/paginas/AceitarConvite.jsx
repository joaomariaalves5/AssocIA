import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiFetch, definirAssociacaoAtiva, ErroApi, NaoAutorizado } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { guardarDestino, limparDestino } from '../auth/destino.js';
import {
  SERVICO_INDISPONIVEL,
  TAMANHO_MINIMO_PASSWORD,
  TERMOS_POR_ACEITAR,
  mensagemDeErro,
  validarObrigatorio,
  validarPassword,
} from '../auth/mensagens.js';
import { supabase } from '../supabase.js';
import { usePerfil } from '../auth/PerfilContext.jsx';
import LayoutAuth from '../componentes/LayoutAuth.jsx';
import { BotaoPrimario, BotaoSecundario, CLASSE_LIGACAO, Campo, ErroGeral, Nota } from '../componentes/formulario.jsx';
import { rotuloDoPerfil } from '../navegacao/convites.js';
import { formatarData } from '../registo/datas.js';

const AVISO_ESTADO = {
  expirado: 'Este convite expirou. Peça à Direção da associação que envie um novo convite.',
  aceite: 'Este convite já foi usado.',
  cancelado: 'Este convite foi cancelado. Peça à Direção da associação que envie um novo convite.',
};

// A9 Aceitar convite. Público: funciona com e sem sessão.
export default function AceitarConvite() {
  const { token } = useParams();
  const navegar = useNavigate();
  const { sessao, aCarregar, sair } = useAuth();
  const { atualizar } = usePerfil();
  const [convite, setConvite] = useState(null);
  const [estado, setEstado] = useState('a_carregar');
  const [erro, setErro] = useState('');
  const [erroEmail, setErroEmail] = useState(false);
  const [aAceitar, setAAceitar] = useState(false);
  const [nome, setNome] = useState('');
  const [password, setPassword] = useState('');
  const [aceitaTermos, setAceitaTermos] = useState(false);
  const [errosConta, setErrosConta] = useState({});
  const [erroConta, setErroConta] = useState('');
  const [aCriarConta, setACriarConta] = useState(false);
  const [porConfirmar, setPorConfirmar] = useState(false);
  // Depois de criar a conta, aceita o convite sozinho assim que a sessão aparecer.
  const aceitarAoEntrar = useRef(false);
  const aceitarRef = useRef(null);

  const carregar = useCallback(async () => {
    setEstado('a_carregar');
    try {
      const resposta = await apiFetch(`/api/convites/${encodeURIComponent(token)}`);
      const corpo = await resposta.json().catch(() => ({}));
      if (corpo.convite) {
        setConvite(corpo.convite);
        setEstado('ok');
      } else {
        setErro(SERVICO_INDISPONIVEL);
        setEstado('erro');
      }
    } catch (e) {
      if (e instanceof NaoAutorizado) return;
      if (e instanceof ErroApi && e.status === 404) {
        setEstado('inexistente');
      } else {
        setErro(e instanceof ErroApi ? e.message : SERVICO_INDISPONIVEL);
        setEstado('erro');
      }
    }
  }, [token]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  // Guarda o link para regressar aqui depois de entrar ou criar conta.
  function guardar() {
    guardarDestino(`/convite/${token}`);
  }

  async function aceitar() {
    setErro('');
    setErroEmail(false);
    setAAceitar(true);
    try {
      const resposta = await apiFetch(`/api/convites/${encodeURIComponent(token)}/aceitar`, {
        method: 'POST',
      });
      const corpo = await resposta.json().catch(() => ({}));
      limparDestino();
      await atualizar();
      if (corpo.associacao?.id) definirAssociacaoAtiva(corpo.associacao.id);
      navegar('/', { replace: true });
    } catch (e) {
      if (e instanceof NaoAutorizado) return;
      if (e instanceof ErroApi) {
        setErroEmail(e.status === 403 && e.corpo?.codigo === 'email_diferente');
        setErro(e.message);
        if (e.status === 410 || e.status === 409) carregar();
      } else {
        setErro(SERVICO_INDISPONIVEL);
      }
    } finally {
      setAAceitar(false);
    }
  }

  aceitarRef.current = aceitar;
  useEffect(() => {
    if (aceitarAoEntrar.current && sessao && convite?.estado === 'pendente') {
      aceitarAoEntrar.current = false;
      aceitarRef.current?.();
    }
  }, [sessao, convite]);

  // Cria a conta de quem foi convidado, com o email do convite, sem passar pelo registo de associação.
  async function criarConta(evento) {
    evento.preventDefault();
    setErroConta('');
    const novos = {
      nome: validarObrigatorio(nome),
      password: validarPassword(password),
      termos: aceitaTermos ? '' : TERMOS_POR_ACEITAR,
    };
    setErrosConta(novos);
    if (Object.values(novos).some(Boolean)) return;
    if (!supabase) {
      setErroConta(SERVICO_INDISPONIVEL);
      return;
    }
    setACriarConta(true);
    aceitarAoEntrar.current = true;
    try {
      const { data, error } = await supabase.auth.signUp({
        email: convite.email,
        password,
        options: { data: { nome: nome.trim(), aceitou_termos_em: new Date().toISOString() } },
      });
      if (error) {
        aceitarAoEntrar.current = false;
        setErroConta(mensagemDeErro(error));
      } else if (data && !data.session) {
        aceitarAoEntrar.current = false;
        setPorConfirmar(true);
      }
    } catch (e) {
      aceitarAoEntrar.current = false;
      setErroConta(mensagemDeErro(e));
    } finally {
      setACriarConta(false);
    }
  }

  const emailConvite = convite?.email ? `?email=${encodeURIComponent(convite.email)}` : '';

  function corpo() {
    if (estado === 'a_carregar' || aCarregar) {
      return (
        <p role="status" className="mt-6 text-cinza">
          A carregar…
        </p>
      );
    }
    if (estado === 'inexistente') {
      return (
        <>
          <h1 className="text-3xl font-bold text-verde">Convite não encontrado</h1>
          <p className="mt-4 text-cinza">
            Este link não corresponde a nenhum convite. Confirme o link do email ou peça um novo convite.
          </p>
        </>
      );
    }
    if (estado === 'erro') {
      return (
        <>
          <ErroGeral mensagem={erro} />
          <div className="mt-4">
            <BotaoSecundario onClick={carregar}>Tentar novamente</BotaoSecundario>
          </div>
        </>
      );
    }
    const utilizavel = convite.estado === 'pendente';
    return (
      <>
        <h1 className="text-3xl font-bold text-verde">Foi convidado para {convite.associacao_nome}</h1>
        <p className="mt-3 text-cinza">{convite.convidado_por_nome} convidou-o a juntar-se à associação.</p>
        <dl className="mt-6 space-y-3 rounded-2xl bg-fundo px-5 py-4 text-sm">
          <div>
            <dt className="text-cinza">Email do convite</dt>
            <dd className="font-semibold">{convite.email}</dd>
          </div>
          <div>
            <dt className="text-cinza">Perfis atribuídos</dt>
            <dd className="mt-1 flex flex-wrap gap-2">
              {(convite.perfis ?? []).map((p) => (
                <span key={p} className="rounded-full bg-verde px-3 py-1 text-xs font-semibold text-white">
                  {rotuloDoPerfil(p)}
                </span>
              ))}
            </dd>
          </div>
          {convite.expira_em && (
            <div>
              <dt className="text-cinza">Válido até</dt>
              <dd className="font-semibold">{formatarData(convite.expira_em)}</dd>
            </div>
          )}
        </dl>
        <div className="mt-6 space-y-4">
          {!utilizavel && (
            <ErroGeral mensagem={AVISO_ESTADO[convite.estado] ?? 'Este convite já não está disponível.'} />
          )}
          <ErroGeral mensagem={erro} />
          {utilizavel && sessao && (
            <>
              <BotaoPrimario type="button" onClick={aceitar} disabled={aAceitar}>
                {aAceitar ? 'A aceitar…' : 'Aceitar convite'}
              </BotaoPrimario>
              {erroEmail && (
                <div className="rounded-2xl bg-fundo px-5 py-4 text-sm">
                  <p>
                    Tem a sessão iniciada com {sessao.user?.email}. Para aceitar este convite, entre com o
                    email do convite ({convite.email}).
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      guardar();
                      sair().catch(() => {});
                    }}
                    className={`mt-3 ${CLASSE_LIGACAO}`}
                  >
                    Terminar sessão
                  </button>
                </div>
              )}
            </>
          )}
          {utilizavel && !sessao && porConfirmar && (
            <Nota titulo="Confirme o seu email">
              Enviámos uma mensagem para {convite.email}. Depois de confirmar, volte a abrir o link do
              convite e carregue em Entrar.
            </Nota>
          )}
          {utilizavel && !sessao && !porConfirmar && (
            <>
              <form onSubmit={criarConta} noValidate className="space-y-5">
                <p className="text-sm font-semibold">Crie a sua conta para aceitar o convite</p>
                <Campo
                  etiqueta="O seu nome"
                  type="text"
                  autoComplete="name"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  erro={errosConta.nome}
                />
                <Campo
                  etiqueta="Email"
                  type="email"
                  value={convite.email}
                  readOnly
                  dica="É o email para onde foi enviado o convite."
                />
                <Campo
                  etiqueta="Password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  erro={errosConta.password}
                  dica={`Pelo menos ${TAMANHO_MINIMO_PASSWORD} caracteres`}
                />
                <div>
                  <div className="flex items-start gap-3 text-sm">
                    <input
                      id="aceita-termos-convite"
                      type="checkbox"
                      checked={aceitaTermos}
                      onChange={(e) => setAceitaTermos(e.target.checked)}
                      aria-invalid={errosConta.termos ? 'true' : undefined}
                      aria-describedby={errosConta.termos ? 'erro-termos-convite' : undefined}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-verde"
                    />
                    <label htmlFor="aceita-termos-convite">
                      Aceito os <strong>Termos de utilização</strong> e a{' '}
                      <strong>Política de privacidade</strong>
                    </label>
                  </div>
                  {errosConta.termos && (
                    <p id="erro-termos-convite" role="alert" className="mt-1.5 text-sm text-perigo">
                      {errosConta.termos}
                    </p>
                  )}
                </div>
                <ErroGeral mensagem={erroConta} />
                <BotaoPrimario disabled={aCriarConta}>
                  {aCriarConta ? 'A criar conta…' : 'Criar conta e aceitar convite'}
                </BotaoPrimario>
              </form>
              <p className="text-center text-sm text-cinza">
                Já tem conta?{' '}
                <Link to={`/entrar${emailConvite}`} onClick={guardar} className={CLASSE_LIGACAO}>
                  Entrar
                </Link>
              </p>
            </>
          )}
          {sessao && !utilizavel && (
            <Link to="/" className={CLASSE_LIGACAO}>
              Ir para o painel
            </Link>
          )}
        </div>
      </>
    );
  }

  return <LayoutAuth>{corpo()}</LayoutAuth>;
}
