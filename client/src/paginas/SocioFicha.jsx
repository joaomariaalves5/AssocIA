import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiFetch, ErroApi, NaoAutorizado } from '../api.js';
import { usePainel } from '../auth/PainelContext.jsx';
import { BotaoPrimario, Campo, CLASSE_LIGACAO, ErroGeral, Nota, Selecao } from '../componentes/formulario.jsx';
import { formatarData } from '../registo/datas.js';
import { formatarPreco } from '../registo/planos.js';
import { SemAcesso } from './Eventos.jsx';
import { Etiqueta, mensagemDeErro } from './Socios.jsx';

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde';
const MSG_DADOS = 'Corrija os campos assinalados.';
const MSG_SEM_PERMISSAO_GUARDAR = 'Não tem permissão para guardar sócios.';

function vazio() {
  return { numero: '', nome: '', email: '', telemovel: '', data_entrada: '', estado: 'ativo' };
}

function doSocio(s) {
  return {
    numero: String(s.numero ?? ''),
    nome: s.nome ?? '',
    email: s.email ?? '',
    telemovel: s.telemovel ?? '',
    data_entrada: s.data_entrada ?? '',
    estado: s.estado ?? 'ativo',
  };
}

function validar(v) {
  const campos = {};
  if (!/^\d+$/.test(v.numero.trim())) campos.numero = 'Indique o número de sócio.';
  if (!v.nome.trim()) campos.nome = 'Indique o nome.';
  if (!v.data_entrada) campos.data_entrada = 'Indique a data de entrada.';
  return campos;
}

function FormularioSocio({ inicial, novo, onGuardar, onCancelar }) {
  const [v, setV] = useState(inicial);
  const [campos, setCampos] = useState({});
  const [erro, setErro] = useState('');
  const [aGuardar, setAGuardar] = useState(false);
  const mudar = (nome) => (e) => setV((x) => ({ ...x, [nome]: e.target.value }));

  async function submeter(evento) {
    evento.preventDefault();
    if (aGuardar) return;
    const problemas = validar(v);
    setCampos(problemas);
    setErro('');
    if (Object.keys(problemas).length) return;
    setAGuardar(true);
    const corpo = {
      numero: Number(v.numero),
      nome: v.nome.trim(),
      email: v.email.trim() || null,
      telemovel: v.telemovel.trim() || null,
      data_entrada: v.data_entrada,
      estado: v.estado,
    };
    const resultado = await onGuardar(corpo);
    if (resultado && !resultado.ok) {
      setCampos(resultado.campos ?? {});
      setErro(resultado.campos ? MSG_DADOS : resultado.mensagem);
      setAGuardar(false);
    }
  }

  return (
    <form
      onSubmit={submeter}
      noValidate
      aria-label={novo ? 'Novo sócio' : 'Editar sócio'}
      className="flex flex-col gap-4 rounded-2xl border border-black/10 p-5"
    >
      <Campo etiqueta="Número de sócio" type="number" min="1" value={v.numero} onChange={mudar('numero')} erro={campos.numero} />
      <Campo etiqueta="Nome" value={v.nome} onChange={mudar('nome')} erro={campos.nome} />
      <Campo etiqueta="Email" type="email" value={v.email} onChange={mudar('email')} erro={campos.email} />
      <Campo etiqueta="Telemóvel" type="tel" value={v.telemovel} onChange={mudar('telemovel')} erro={campos.telemovel} />
      <Campo
        etiqueta="Data de entrada"
        type="date"
        value={v.data_entrada}
        onChange={mudar('data_entrada')}
        erro={campos.data_entrada}
      />
      <Selecao etiqueta="Estado" value={v.estado} onChange={mudar('estado')} erro={campos.estado}>
        <option value="ativo">Ativo</option>
        <option value="inativo">Inativo</option>
      </Selecao>
      <ErroGeral mensagem={erro} />
      <div className="flex flex-wrap gap-2">
        <div>
          <BotaoPrimario disabled={aGuardar} className="h-12 rounded-full bg-texto px-8 font-semibold text-white disabled:opacity-50">
            {aGuardar ? 'A guardar…' : 'Guardar'}
          </BotaoPrimario>
        </div>
        <button
          type="button"
          onClick={onCancelar}
          disabled={aGuardar}
          className={`h-12 rounded-full border border-black/15 px-8 font-semibold disabled:opacity-50 ${FOCO}`}
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}

function BlocoQuota({ quota, direcao }) {
  if (!quota) return null;
  if (!quota.mandato) {
    return (
      <Nota titulo="Quota do mandato atual">
        A associação ainda não tem as datas do mandato. Sem elas não é possível mostrar a quota.
      </Nota>
    );
  }
  const { inicio, fim } = quota.mandato;
  return (
    <div className="rounded-2xl border border-black/10 p-5">
      <h2 className="text-lg font-bold">Quota do mandato atual</h2>
      <p className="text-sm text-cinza">
        Mandato de {formatarData(inicio)} a {formatarData(fim)}
      </p>
      <p className="mt-3">
        {quota.paga ? (
          <>
            <Etiqueta tom="bom">Quota paga</Etiqueta>{' '}
            <span className="text-sm">
              {typeof quota.valor === 'number' ? formatarPreco(quota.valor) : ''}
              {quota.data_pagamento ? ` em ${formatarData(quota.data_pagamento)}` : ''}
            </span>
          </>
        ) : (
          <Etiqueta tom="mau">Em atraso</Etiqueta>
        )}
      </p>
      {!quota.paga && direcao && (
        <p className="mt-3">
          <Link to="/quotas" className={CLASSE_LIGACAO}>
            Registar pagamento em Quotas
          </Link>
        </p>
      )}
    </div>
  );
}

function Linha({ rotulo, valor }) {
  return (
    <div>
      <dt className="text-sm text-cinza">{rotulo}</dt>
      <dd className="font-semibold">{valor || 'Sem registo'}</dd>
    </div>
  );
}

// B10 Sócios: ficha (leitura, edição e criação).
export default function SocioFicha({ modo = 'ver' }) {
  const { id } = useParams();
  const navegar = useNavigate();
  const { dados } = usePainel();
  const item = dados.menu.find((i) => i.chave === 'socios');
  const direcao = (dados.perfis ?? []).includes('direcao');
  const novo = modo === 'novo';
  const [estado, setEstado] = useState({ fase: novo ? 'ok' : 'a_carregar', erro: '', socio: null, quota: null });
  const [aEditar, setAEditar] = useState(false);
  const pedido = useRef(0);

  const carregar = useCallback(async () => {
    const numero = (pedido.current += 1);
    setEstado((e) => ({ ...e, fase: 'a_carregar', erro: '' }));
    try {
      const resposta = await apiFetch(`/api/socios/${encodeURIComponent(id)}`);
      const corpo = await resposta.json().catch(() => ({}));
      if (numero !== pedido.current) return;
      setEstado({ fase: 'ok', erro: '', socio: corpo.socio ?? null, quota: corpo.quota ?? null });
    } catch (erro) {
      if (numero !== pedido.current || erro instanceof NaoAutorizado) return;
      setEstado({ fase: 'erro', erro: mensagemDeErro(erro), socio: null, quota: null });
    }
  }, [id]);

  useEffect(() => {
    if (!item || novo) return undefined;
    carregar();
    return () => {
      pedido.current += 1;
    };
  }, [carregar, item, novo]);

  async function guardar(corpo) {
    try {
      const resposta = await apiFetch(novo ? '/api/socios' : `/api/socios/${encodeURIComponent(id)}`, {
        method: novo ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(corpo),
      });
      const criado = (await resposta.json().catch(() => ({}))).socio;
      if (novo) {
        navegar(criado?.id ? `/socios/${encodeURIComponent(criado.id)}` : '/socios', { replace: true });
      } else {
        setAEditar(false);
        await carregar();
      }
      return { ok: true };
    } catch (erro) {
      if (erro instanceof NaoAutorizado) return { ok: false, mensagem: '' };
      if (erro instanceof ErroApi && erro.corpo?.campos) {
        return { ok: false, campos: erro.corpo.campos, mensagem: erro.message };
      }
      if (erro instanceof ErroApi && erro.corpo?.codigo === 'numero_repetido') {
        return { ok: false, campos: { numero: erro.message }, mensagem: erro.message };
      }
      return { ok: false, mensagem: mensagemDeErro(erro, MSG_SEM_PERMISSAO_GUARDAR) };
    }
  }

  if (!item) return <SemAcesso />;
  if (novo && !direcao) {
    return (
      <section>
        <h1 className="text-2xl font-bold">Sem permissão</h1>
        <p role="alert" className="mt-2 text-cinza">{MSG_SEM_PERMISSAO_GUARDAR}</p>
      </section>
    );
  }

  const { socio, quota } = estado;
  const titulo = novo ? 'Novo sócio' : (socio?.nome ?? item.rotulo);

  return (
    <section className="max-w-3xl">
      <p className="mb-2">
        <Link to="/socios" className={CLASSE_LIGACAO}>
          Voltar à lista de sócios
        </Link>
      </p>
      <h1 className="mb-6 text-2xl font-bold sm:text-3xl">{titulo}</h1>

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

      {novo && (
        <FormularioSocio inicial={vazio()} novo onGuardar={guardar} onCancelar={() => navegar('/socios')} />
      )}

      {!novo && estado.fase === 'ok' && socio && (
        <div className="flex flex-col gap-5">
          {aEditar ? (
            <FormularioSocio inicial={doSocio(socio)} onGuardar={guardar} onCancelar={() => setAEditar(false)} />
          ) : (
            <div className="rounded-2xl border border-black/10 p-5">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <Etiqueta tom={socio.estado === 'ativo' ? 'bom' : 'neutro'}>
                  {socio.estado === 'ativo' ? 'Ativo' : 'Inativo'}
                </Etiqueta>
                {socio.com_voto && <Etiqueta tom="bom">Com direito a voto</Etiqueta>}
              </div>
              <dl className="grid gap-4 sm:grid-cols-2">
                <Linha rotulo="Número de sócio" valor={String(socio.numero)} />
                <Linha rotulo="Nome" valor={socio.nome} />
                <Linha rotulo="Email" valor={socio.email} />
                <Linha rotulo="Telemóvel" valor={socio.telemovel} />
                <Linha rotulo="Data de entrada" valor={formatarData(socio.data_entrada)} />
              </dl>
              {direcao && (
                <button
                  type="button"
                  onClick={() => setAEditar(true)}
                  className={`mt-5 h-11 rounded-full border border-black/15 px-6 text-sm font-semibold ${FOCO}`}
                >
                  Editar
                </button>
              )}
            </div>
          )}
          <BlocoQuota quota={quota} direcao={direcao} />
        </div>
      )}
    </section>
  );
}
