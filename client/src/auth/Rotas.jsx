import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import { lerDestino } from './destino.js';
import { usePerfil } from './PerfilContext.jsx';

function ACarregar() {
  return (
    <p role="status" className="p-6 text-cinza">
      A carregar…
    </p>
  );
}

export function RotaProtegida() {
  const { sessao, aCarregar, emRecuperacao } = useAuth();
  if (aCarregar) return <ACarregar />;
  if (emRecuperacao) return <Navigate to="/nova-password" replace />;
  if (!sessao) return <Navigate to="/entrar" replace />;
  return <Outlet />;
}

export function RotaPublica() {
  const { sessao, aCarregar, emRecuperacao } = useAuth();
  if (aCarregar) return <ACarregar />;
  if (emRecuperacao) return <Navigate to="/nova-password" replace />;
  if (sessao) return <Navigate to={lerDestino() || '/'} replace />;
  return <Outlet />;
}

// Só com sessão de recuperação (link do email) ou sessão normal.
export function RotaRecuperacao() {
  const { sessao, aCarregar, emRecuperacao } = useAuth();
  if (aCarregar) return <ACarregar />;
  if (!emRecuperacao && !sessao) return <Navigate to="/entrar" replace />;
  return <Outlet />;
}

// Carrega os dados de /api/eu. Falhas que não são 401 mostram a mensagem sem terminar a sessão.
export function RotaPerfil() {
  const { estado, erro, recarregar } = usePerfil();
  if (estado === 'a_carregar') return <ACarregar />;
  if (estado === 'erro') {
    return (
      <div className="p-6">
        <p role="alert" className="rounded-2xl bg-perigo/10 px-4 py-3 text-sm text-perigo">
          {erro}
        </p>
        <button
          type="button"
          onClick={recarregar}
          className="mt-4 h-11 rounded-full bg-texto px-6 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde"
        >
          Tentar novamente
        </button>
      </div>
    );
  }
  return <Outlet />;
}

// Quem ainda não registou a associação vai para o registo.
export function RotaComAssociacao() {
  const { eu } = usePerfil();
  if (!eu?.associacoes?.length) return <Navigate to="/registo" replace />;
  return <Outlet />;
}

// Quem já tem associação não volta ao registo.
export function RotaSemAssociacao() {
  const { eu } = usePerfil();
  if (eu?.associacoes?.length) return <Navigate to="/" replace />;
  return <Outlet />;
}
