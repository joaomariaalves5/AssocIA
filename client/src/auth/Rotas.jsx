import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';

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
  if (sessao) return <Navigate to="/" replace />;
  return <Outlet />;
}

// Só com sessão de recuperação (link do email) ou sessão normal.
export function RotaRecuperacao() {
  const { sessao, aCarregar, emRecuperacao } = useAuth();
  if (aCarregar) return <ACarregar />;
  if (!emRecuperacao && !sessao) return <Navigate to="/entrar" replace />;
  return <Outlet />;
}
