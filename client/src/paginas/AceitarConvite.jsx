import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiFetch, definirAssociacaoAtiva, ErroApi, NaoAutorizado } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { guardarDestino, limparDestino } from '../auth/destino.js';
import { SERVICO_INDISPONIVEL } from '../auth/mensagens.js';
import { usePerfil } from '../auth/PerfilContext.jsx';
import LayoutAuth from '../componentes/LayoutAuth.jsx';
import { BotaoPrimario, BotaoSecundario, CLASSE_LIGACAO, ErroGeral } from '../componentes/formulario.jsx';
import { rotuloDoPerfil } from '../navegacao/convites.js';
import { formatarData } from '../registo/datas.js';

const BOTAO_LIGACAO =
  'flex h-13 w-full items-center justify-center rounded-full font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde';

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
          {utilizavel && !sessao && (
            <>
              <Link
                to={`/criar-conta${emailConvite}`}
                onClick={guardar}
                className={`${BOTAO_LIGACAO} bg-texto text-white`}
              >
                Criar conta
              </Link>
              <Link
                to={`/entrar${emailConvite}`}
                onClick={guardar}
                className={`${BOTAO_LIGACAO} border border-black/15 bg-white`}
              >
                Entrar
              </Link>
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
