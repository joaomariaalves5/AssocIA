import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabase.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { SERVICO_INDISPONIVEL, mensagemDeErro, validarEmail } from '../auth/mensagens.js';
import LayoutAuth from '../componentes/LayoutAuth.jsx';
import { BotaoPrimario, CLASSE_LIGACAO, Campo, ErroGeral } from '../componentes/formulario.jsx';

// Erros que interrompem o pedido. Qualquer outro (por exemplo, conta
// inexistente) mostra o estado "enviado" para não revelar contas.
function interrompe(erro) {
  return (
    erro.status === 429 ||
    erro.status === 0 ||
    erro.name === 'AuthRetryableFetchError' ||
    String(erro.code || '').startsWith('over_')
  );
}

export default function RecuperarPassword() {
  const { disponivel } = useAuth();
  const [email, setEmail] = useState('');
  const [erro, setErro] = useState('');
  const [erroGeral, setErroGeral] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [aSubmeter, setASubmeter] = useState(false);

  async function enviar() {
    setErroGeral('');
    if (!supabase) {
      setErroGeral(SERVICO_INDISPONIVEL);
      return;
    }
    setASubmeter(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/nova-password`,
      });
      if (error && interrompe(error)) setErroGeral(mensagemDeErro(error));
      else setEnviado(true);
    } catch (e) {
      setErroGeral(mensagemDeErro(e));
    } finally {
      setASubmeter(false);
    }
  }

  function submeter(evento) {
    evento.preventDefault();
    const mensagem = validarEmail(email);
    setErro(mensagem);
    if (!mensagem) enviar();
  }

  if (enviado) {
    return (
      <LayoutAuth>
        <div
          aria-hidden="true"
          className="mb-6 flex h-18 w-18 items-center justify-center rounded-full bg-verde-claro text-verde"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8">
            <rect x="3" y="5" width="18" height="14" rx="2.5" />
            <path d="m4 7 8 6 8-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h1 className="text-4xl font-bold text-verde">Link enviado</h1>
        <p role="status" className="mt-4 text-sm text-cinza">
          Se existir uma conta com o email <strong className="text-texto">{email.trim()}</strong>,
          enviámos-lhe um link para definir uma nova password. O link tem validade limitada.
        </p>
        <div className="mt-5 space-y-4">
          <ErroGeral mensagem={erroGeral} />
          <button
            type="button"
            onClick={enviar}
            disabled={aSubmeter}
            className="h-13 w-full rounded-full border border-black/15 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde disabled:cursor-not-allowed disabled:opacity-50"
          >
            Reenviar link
          </button>
          <Link to="/entrar" className={`inline-block text-sm ${CLASSE_LIGACAO}`}>
            ‹ Voltar a entrar
          </Link>
        </div>
      </LayoutAuth>
    );
  }

  return (
    <LayoutAuth>
      <h1 className="text-4xl font-bold text-verde">Recuperar password</h1>
      <p className="mt-3 text-sm text-cinza">
        Indique o email da sua conta. Enviamos um link para definir uma nova password.
      </p>
      <form onSubmit={submeter} noValidate className="mt-8 space-y-5">
        {!disponivel && <ErroGeral mensagem={SERVICO_INDISPONIVEL} />}
        <Campo
          etiqueta="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          erro={erro}
        />
        <ErroGeral mensagem={erroGeral} />
        <BotaoPrimario disabled={aSubmeter}>{aSubmeter ? 'A enviar…' : 'Enviar link'}</BotaoPrimario>
        <Link to="/entrar" className={`inline-block text-sm ${CLASSE_LIGACAO}`}>
          ‹ Voltar a entrar
        </Link>
      </form>
    </LayoutAuth>
  );
}
