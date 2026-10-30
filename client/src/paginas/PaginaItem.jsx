import { Navigate, useParams } from 'react-router-dom';
import { usePainel } from '../auth/PainelContext.jsx';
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
  const indisponivel = item.estado === 'em_breve';
  return (
    <section>
      <h1 className="text-2xl font-bold sm:text-3xl">{item.rotulo}</h1>
      <p className="mt-2 text-cinza">
        {indisponivel ? 'Este ecrã ainda não está disponível.' : 'Este ecrã chega numa próxima história.'}
      </p>
    </section>
  );
}
