import { usePainel } from '../auth/PainelContext.jsx';
import PainelEventos from '../componentes/PainelEventos.jsx';
import { formatarData } from '../registo/datas.js';
import { perfisParaMostrar, tituloDoPainel } from '../navegacao/perfis.js';

// Estrutura do painel (B1 a B3). O conteúdo de cada painel chega com as funcionalidades.
export default function Inicio() {
  const { dados } = usePainel();
  const { associacao, utilizador } = dados;
  const titulo = tituloDoPainel(dados);

  return (
    <section aria-labelledby="titulo-painel">
      <h1 id="titulo-painel" className="text-2xl font-bold sm:text-3xl">
        {titulo}
      </h1>
      <p className="mt-1 text-base text-cinza">Associação: {associacao?.nome}</p>
      {associacao?.estado === 'experimental' && associacao.fim_experimental && (
        <p className="mt-1 text-sm text-cinza">
          Período experimental até {formatarData(associacao.fim_experimental)}
        </p>
      )}
      <div className="mt-6 max-w-md rounded-2xl bg-fundo p-4">
        <p className="font-semibold">{utilizador?.nome}</p>
        <p className="break-all text-sm text-cinza">{utilizador?.email}</p>
        <ul aria-label="Perfis" className="mt-3 flex flex-wrap gap-2">
          {perfisParaMostrar(dados).map((p) => (
            <li key={p.chave} className="rounded-full bg-verde-claro px-3 py-1 text-sm font-semibold text-verde">
              {p.rotulo}
            </li>
          ))}
        </ul>
      </div>
      {(dados.painel === 'direcao' || dados.painel === 'colaborador') && <PainelEventos />}
    </section>
  );
}
