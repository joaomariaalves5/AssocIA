import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext.jsx';
import { RotaProtegida, RotaPublica, RotaRecuperacao } from './auth/Rotas.jsx';
import CriarConta from './paginas/CriarConta.jsx';
import Entrar from './paginas/Entrar.jsx';
import Inicio from './paginas/Inicio.jsx';
import NovaPassword from './paginas/NovaPassword.jsx';
import RecuperarPassword from './paginas/RecuperarPassword.jsx';

// O Router fica em main.jsx (e nos testes), para poder usar MemoryRouter.
export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<RotaPublica />}>
          <Route path="/entrar" element={<Entrar />} />
          <Route path="/criar-conta" element={<CriarConta />} />
          <Route path="/recuperar-password" element={<RecuperarPassword />} />
        </Route>
        <Route element={<RotaRecuperacao />}>
          <Route path="/nova-password" element={<NovaPassword />} />
        </Route>
        <Route element={<RotaProtegida />}>
          <Route path="/" element={<Inicio />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
