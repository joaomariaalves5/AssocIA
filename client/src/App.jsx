import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext.jsx';
import { usePainel } from './auth/PainelContext.jsx';
import { PerfilProvider } from './auth/PerfilContext.jsx';
import {
  RotaComAssociacao,
  RotaPerfil,
  RotaProtegida,
  RotaPublica,
  RotaRecuperacao,
  RotaSemAssociacao,
} from './auth/Rotas.jsx';
import { EcraIndisponivel } from './componentes/EcraSimples.jsx';
import LayoutApp from './componentes/LayoutApp.jsx';
import Calendario from './paginas/Calendario.jsx';
import Convocatorias from './paginas/Convocatorias.jsx';
import CriarConta from './paginas/CriarConta.jsx';
import AceitarConvite from './paginas/AceitarConvite.jsx';
import Documentos from './paginas/Documentos.jsx';
import EventoChecklist from './paginas/EventoChecklist.jsx';
import EventoFormulario from './paginas/EventoFormulario.jsx';
import Eventos from './paginas/Eventos.jsx';
import Entrar from './paginas/Entrar.jsx';
import Inicio from './paginas/Inicio.jsx';
import Quotas from './paginas/Quotas.jsx';
import SocioFicha from './paginas/SocioFicha.jsx';
import Socios from './paginas/Socios.jsx';
import PaginaItem from './paginas/PaginaItem.jsx';
import NovaPassword from './paginas/NovaPassword.jsx';
import RecuperarPassword from './paginas/RecuperarPassword.jsx';
import Registo from './paginas/Registo.jsx';
import Utilizadores from './paginas/Utilizadores.jsx';

// Com o item "em_breve", Documentos não é montado (nem pede /api/documentos).
function RotaDocumentos() {
  const { dados } = usePainel();
  const item = dados.menu.find((i) => i.chave === 'documentos');
  if (item?.estado === 'em_breve') return <EcraIndisponivel titulo={item.rotulo} />;
  return <Documentos />;
}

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
        <Route path="/convite/:token" element={<AceitarConvite />} />
        <Route element={<RotaProtegida />}>
          <Route element={<RotaPerfil />}>
            <Route element={<RotaComAssociacao />}>
              <Route element={<LayoutApp />}>
                <Route path="/" element={<Inicio />} />
                <Route path="/utilizadores" element={<Utilizadores />} />
                <Route path="/documentos" element={<RotaDocumentos />} />
                <Route path="/eventos" element={<Eventos />} />
                <Route path="/eventos/novo" element={<EventoFormulario modo="novo" />} />
                <Route path="/eventos/:id" element={<EventoChecklist />} />
                <Route path="/eventos/:id/editar" element={<EventoFormulario modo="editar" />} />
                <Route path="/calendario" element={<Calendario />} />
                <Route path="/quotas" element={<Quotas />} />
                <Route path="/socios" element={<Socios />} />
                <Route path="/socios/novo" element={<SocioFicha modo="novo" />} />
                <Route path="/socios/convocatorias" element={<Convocatorias origem="socios" />} />
                <Route path="/socios/:id" element={<SocioFicha />} />
                <Route path="/ag" element={<Convocatorias origem="ag" />} />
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
