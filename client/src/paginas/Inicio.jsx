import { usePainel } from '../auth/PainelContext.jsx';
import PainelResumo from '../componentes/PainelResumo.jsx';
import { formatarData } from '../registo/datas.js';
import { perfisParaMostrar, tituloDoPainel } from '../navegacao/perfis.js';

const PERFIS_COM_RESUMO = ['direcao', 'mesa_ag', 'colaborador'];

// Painel (B1 a B3): identificação de quem entrou e resumo dos prazos de cada perfil.
export default function Inicio() {
  const { dados } = usePainel();
  const { associacao, utilizador, perfis = [] } = dados;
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
      {/* Sem nenhum destes perfis o servidor recusa o resumo: não se pede. */}
      {perfis.some((p) => PERFIS_COM_RESUMO.includes(p)) && <PainelResumo perfis={perfis} />}
    </section>
  );
}
