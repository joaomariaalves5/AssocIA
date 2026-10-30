import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext.jsx';
import { PerfilProvider } from './auth/PerfilContext.jsx';
import {
  RotaComAssociacao,
  RotaPerfil,
  RotaProtegida,
  RotaPublica,
  RotaRecuperacao,
  RotaSemAssociacao,
} from './auth/Rotas.jsx';
import LayoutApp from './componentes/LayoutApp.jsx';
import CriarConta from './paginas/CriarConta.jsx';
import Entrar from './paginas/Entrar.jsx';
import Inicio from './paginas/Inicio.jsx';
import PaginaItem from './paginas/PaginaItem.jsx';
import NovaPassword from './paginas/NovaPassword.jsx';
import RecuperarPassword from './paginas/RecuperarPassword.jsx';
import Registo from './paginas/Registo.jsx';

// O Router fica em main.jsx (e nos testes), para poder usar MemoryRouter.
export default function App() {
  return (
    <AuthProvider>
      <PerfilProvider>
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
          <Route element={<RotaPerfil />}>
            <Route element={<RotaComAssociacao />}>
              <Route element={<LayoutApp />}>
                <Route path="/" element={<Inicio />} />
                <Route path="/:chave" element={<PaginaItem />} />
              </Route>
            </Route>
            <Route element={<RotaSemAssociacao />}>
              <Route path="/registo" element={<Registo />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </PerfilProvider>
    </AuthProvider>
  );
}
