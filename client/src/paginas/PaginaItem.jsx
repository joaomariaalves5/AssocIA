import { Navigate, useParams } from 'react-router-dom';
import { usePainel } from '../auth/PainelContext.jsx';
import EcraSimples, { EcraIndisponivel } from '../componentes/EcraSimples.jsx';
import { CHAVES_DE_MENU } from '../navegacao/perfis.js';

// Página provisória de cada item do menu; as funcionalidades chegam noutras histórias.
export default function PaginaItem() {
  const { chave } = useParams();
  const { dados } = usePainel();
  if (!CHAVES_DE_MENU.includes(chave) || chave === 'painel') return <Navigate to="/" replace />;

  const item = dados.menu.find((i) => i.chave === chave);
  if (!item) {
    return (
      <section>
        <h1 className="text-2xl font-bold">Sem acesso</h1>
        <p className="mt-2 text-cinza">Não tem acesso a este ecrã.</p>
      </section>
    );
  }
  if (item.estado === 'em_breve') return <EcraIndisponivel titulo={item.rotulo} />;
  return <EcraSimples titulo={item.rotulo} texto="Este ecrã chega numa próxima história." />;
}
