import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, ErroApi, NaoAutorizado } from '../api.js';
import { SERVICO_INDISPONIVEL } from '../auth/mensagens.js';
import { usePainel } from '../auth/PainelContext.jsx';
import { Caixa, CLASSE_LIGACAO, Campo, ErroGeral } from '../componentes/formulario.jsx';
import { SemAcesso } from './Eventos.jsx';

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde';

export const MSG_SEM_PERMISSAO_SOCIOS = 'Não tem permissão para ver os sócios.';

export function mensagemDeErro(erro, semPermissao = MSG_SEM_PERMISSAO_SOCIOS) {
  if (erro instanceof ErroApi) return erro.status === 403 ? semPermissao : erro.message;
  return SERVICO_INDISPONIVEL;
}

export function Etiqueta({ children, tom = 'neutro' }) {
  const cores = {
    neutro: 'bg-black/5 text-cinza',
    bom: 'bg-verde-claro text-verde',
    mau: 'bg-perigo/10 text-perigo',
  };
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${cores[tom]}`}>{children}</span>
  );
}

function LinhaSocio({ socio }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 p-4">
      <div className="min-w-0">
        <p className="text-sm text-cinza">Sócio n.º {socio.numero}</p>
        <h2 className="text-lg font-bold">
          <Link to={`/socios/${encodeURIComponent(socio.id)}`} className={`hover:underline ${FOCO}`}>
            {socio.nome}
          </Link>
        </h2>
      </div>
      <div className="flex flex-wrap gap-2">
        <Etiqueta tom={socio.estado === 'ativo' ? 'bom' : 'neutro'}>
          {socio.estado === 'ativo' ? 'Ativo' : 'Inativo'}
        </Etiqueta>
        <Etiqueta tom={socio.quota_em_dia ? 'bom' : 'mau'}>
          {socio.quota_em_dia ? 'Quota em dia' : 'Quota em atraso'}
        </Etiqueta>
        {socio.com_voto && <Etiqueta tom="bom">Com direito a voto</Etiqueta>}
      </div>
    </li>
  );
}

// B9 Sócios: lista.
export default function Socios() {
  const { dados } = usePainel();
  const item = dados.menu.find((i) => i.chave === 'socios');
  const direcao = (dados.perfis ?? []).includes('direcao');
  const [pesquisa, setPesquisa] = useState('');
  const [comVoto, setComVoto] = useState(false);
  const [estado, setEstado] = useState({ fase: 'a_carregar', erro: '', socios: [] });
  const pedido = useRef(0);

  const carregar = useCallback(async () => {
    const numero = (pedido.current += 1);
    setEstado((e) => ({ ...e, fase: 'a_carregar', erro: '' }));
    const params = new URLSearchParams();
    if (pesquisa.trim()) params.set('pesquisa', pesquisa.trim());
    if (comVoto) params.set('com_voto', 'true');
    const consulta = params.toString();
    try {
      const resposta = await apiFetch(`/api/socios${consulta ? `?${consulta}` : ''}`);
      const corpo = await resposta.json().catch(() => ({}));
      if (numero !== pedido.current) return;
      setEstado({ fase: 'ok', erro: '', socios: corpo.socios ?? [] });
    } catch (erro) {
      if (numero !== pedido.current || erro instanceof NaoAutorizado) return;
      setEstado({ fase: 'erro', erro: mensagemDeErro(erro), socios: [] });
    }
  }, [pesquisa, comVoto]);

  useEffect(() => {
    if (!item) return undefined;
    carregar();
    return () => {
      pedido.current += 1;
    };
  }, [carregar, item]);

  if (!item) return <SemAcesso />;

  return (
    <section className="max-w-5xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold sm:text-3xl">{item.rotulo}</h1>
        {direcao && (
          <div className="flex flex-wrap gap-2">
            <Link
              to="/quotas"
              className={`inline-flex h-11 items-center rounded-full border border-black/15 px-6 text-sm font-semibold ${FOCO}`}
            >
              Quotas
            </Link>
            <Link
              to="/socios/novo"
              className={`inline-flex h-11 items-center rounded-full bg-texto px-6 text-sm font-semibold text-white ${FOCO}`}
            >
              Novo sócio
            </Link>
          </div>
        )}
      </div>

      <form
        role="search"
        onSubmit={(e) => e.preventDefault()}
        className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <Campo
            etiqueta="Pesquisar por nome ou número"
            type="search"
            value={pesquisa}
            onChange={(e) => setPesquisa(e.target.value)}
          />
        </div>
        <Caixa
          etiqueta="Com direito a voto"
          checked={comVoto}
          onChange={(e) => setComVoto(e.target.checked)}
        />
      </form>

      {estado.fase === 'a_carregar' && (
        <p role="status" className="text-cinza">
          A carregar…
        </p>
      )}
      {estado.fase === 'erro' && (
        <div>
          <ErroGeral mensagem={estado.erro} />
          <button
            type="button"
            onClick={carregar}
            className={`mt-4 h-11 rounded-full bg-texto px-6 text-sm font-semibold text-white ${FOCO}`}
          >
            Tentar novamente
          </button>
        </div>
      )}
      {estado.fase === 'ok' &&
        (estado.socios.length === 0 ? (
          <p className="text-cinza">Nenhum sócio encontrado.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {estado.socios.map((s) => (
              <LinhaSocio key={s.id} socio={s} />
            ))}
          </ul>
        ))}
      <p className="mt-6">
        <Link to="/" className={CLASSE_LIGACAO}>
          Voltar ao painel
        </Link>
      </p>
    </section>
  );
}
