import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, ErroApi, NaoAutorizado } from '../api.js';
import { usePainel } from '../auth/PainelContext.jsx';
import Breve from '../componentes/Breve.jsx';
import { BotaoPrimario, Campo, CLASSE_LIGACAO, ErroGeral, Nota } from '../componentes/formulario.jsx';
import SeparadoresSocios from '../componentes/SeparadoresSocios.jsx';
import { formatarData } from '../registo/datas.js';
import { formatarPreco } from '../registo/planos.js';
import { SemAcesso } from './Eventos.jsx';
import { mensagemDeErro } from './Socios.jsx';

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde';
const MSG_DADOS = 'Corrija os campos assinalados.';
const MSG_SEM_PERMISSAO = 'Não tem permissão para ver as quotas.';
const MSG_SEM_PERMISSAO_ESCRITA = 'Não tem permissão para registar quotas.';

// Data de hoje em "AAAA-MM-DD", na hora local.
export function hojeIso() {
  const d = new Date();
  const dois = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

function paraNumero(texto) {
  const limpo = String(texto).trim().replace(',', '.');
  if (limpo === '' || Number.isNaN(Number(limpo))) return null;
  return Number(limpo);
}

function FormularioMandato({ dados, onGuardado }) {
  const [v, setV] = useState({
    inicio: dados.mandato?.inicio ?? '',
    fim: dados.mandato?.fim ?? '',
    valor: dados.valor_quota == null ? '' : String(dados.valor_quota),
  });
  const [campos, setCampos] = useState({});
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [aGuardar, setAGuardar] = useState(false);
  const mudar = (nome) => (e) => setV((x) => ({ ...x, [nome]: e.target.value }));

  async function submeter(evento) {
    evento.preventDefault();
    if (aGuardar) return;
    const problemas = {};
    if (!v.inicio) problemas.inicio_mandato = 'Indique o início do mandato.';
    if (!v.fim) problemas.fim_mandato = 'Indique o fim do mandato.';
    const valor = paraNumero(v.valor);
    if (valor === null || valor < 0) problemas.valor_quota = 'Indique o valor da quota.';
    setCampos(problemas);
    setErro('');
    setAviso('');
    if (Object.keys(problemas).length) return;
    setAGuardar(true);
    try {
      await apiFetch('/api/quotas/mandato', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inicio_mandato: v.inicio, fim_mandato: v.fim, valor_quota: valor }),
      });
      setAviso('Mandato e valor da quota guardados.');
      await onGuardado();
    } catch (e) {
      if (e instanceof NaoAutorizado) return;
      if (e instanceof ErroApi && e.corpo?.campos) {
        setCampos(e.corpo.campos);
        setErro(MSG_DADOS);
      } else {
        setErro(mensagemDeErro(e, MSG_SEM_PERMISSAO_ESCRITA));
      }
    } finally {
      setAGuardar(false);
    }
  }

  return (
    <form
      onSubmit={submeter}
      noValidate
      aria-label="Mandato e valor da quota"
      className="flex flex-col gap-4 rounded-2xl border border-black/10 p-5"
    >
      <h2 className="text-lg font-bold">Mandato e valor da quota</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <Campo
          etiqueta="Início do mandato"
          type="date"
          value={v.inicio}
          onChange={mudar('inicio')}
          erro={campos.inicio_mandato}
        />
        <Campo
          etiqueta="Fim do mandato"
          type="date"
          value={v.fim}
          onChange={mudar('fim')}
          erro={campos.fim_mandato}
        />
        <Campo
          etiqueta="Valor da quota (€)"
          type="number"
          min="0.01"
          step="0.01"
          inputMode="decimal"
          value={v.valor}
          onChange={mudar('valor')}
          erro={campos.valor_quota}
        />
      </div>
      <ErroGeral mensagem={erro} />
      {aviso && (
        <p role="status" className="text-sm text-verde">
          {aviso}
        </p>
      )}
      <div>
        <BotaoPrimario disabled={aGuardar} className="h-12 rounded-full bg-texto px-8 font-semibold text-white disabled:opacity-50">
          {aGuardar ? 'A guardar…' : 'Guardar mandato'}
        </BotaoPrimario>
      </div>
    </form>
  );
}

const MSG_SEM_PERMISSAO_LEMBRETE = 'Não tem permissão para enviar lembretes.';

// Lembrete por email: só com confirmação, um sócio de cada vez.
function Lembrete({ socio, emBreve, onEnviar }) {
  const [aConfirmar, setAConfirmar] = useState(false);
  const [aEnviar, setAEnviar] = useState(false);
  const [erro, setErro] = useState('');
  const [feito, setFeito] = useState('');
  const semEmail = socio.tem_email === false;
  const ultimo = socio.ultimo_lembrete ? formatarData(socio.ultimo_lembrete) : '';

  async function enviar() {
    if (aEnviar) return;
    setErro('');
    setFeito('');
    setAEnviar(true);
    const r = await onEnviar(socio);
    setAEnviar(false);
    setAConfirmar(false);
    if (r.ok) setFeito(`Lembrete enviado a ${socio.nome}.`);
    else setErro(r.mensagem);
  }

  if (emBreve) {
    return (
      <div className="flex flex-wrap items-center gap-2 border-t border-black/10 pt-3">
        <button
          type="button"
          disabled
          aria-label={`Enviar lembrete a ${socio.nome} (em breve)`}
          className="h-11 cursor-not-allowed rounded-full border border-texto px-6 text-sm font-semibold opacity-50"
        >
          Enviar lembrete
        </button>
        <span aria-hidden="true">
          <Breve />
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 border-t border-black/10 pt-3">
      <p className="text-sm text-cinza">{ultimo ? `Último lembrete: ${ultimo}` : 'Ainda sem lembrete'}</p>
      {semEmail && (
        <p className="text-sm">
          <span className="font-semibold text-perigo">Sem email na ficha.</span>{' '}
          <Link to={`/socios/${encodeURIComponent(socio.id)}`} className={CLASSE_LIGACAO}>
            Abrir a ficha de {socio.nome}
          </Link>
        </p>
      )}
      {!aConfirmar && (
        <div>
          <button
            type="button"
            onClick={() => {
              setFeito('');
              setErro('');
              setAConfirmar(true);
            }}
            disabled={semEmail}
            aria-label={`Enviar lembrete a ${socio.nome}`}
            className={`h-11 rounded-full border border-texto px-6 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${FOCO}`}
          >
            Enviar lembrete
          </button>
        </div>
      )}
      {aConfirmar && (
        <div role="group" aria-label={`Confirmar lembrete a ${socio.nome}`} className="flex flex-col gap-2 rounded-2xl bg-black/5 p-3">
          <p className="text-sm font-semibold">Enviar um lembrete por email a {socio.nome}?</p>
          {ultimo && <p className="text-sm text-cinza">Já foi enviado um lembrete em {ultimo}.</p>}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={enviar}
              disabled={aEnviar}
              className={`h-11 rounded-full bg-texto px-6 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${FOCO}`}
            >
              {aEnviar ? 'A enviar…' : 'Enviar o lembrete'}
            </button>
            <button
              type="button"
              onClick={() => setAConfirmar(false)}
              disabled={aEnviar}
              className={`h-11 rounded-full border border-black/15 px-6 text-sm font-semibold disabled:opacity-50 ${FOCO}`}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
      {erro && (
        <p role="alert" className="text-sm text-perigo">
          {erro}
        </p>
      )}
      {feito && (
        <p role="status" className="text-sm text-verde">
          {feito}
        </p>
      )}
    </div>
  );
}

function LinhaAtraso({ socio, editar, bloqueado, hoje, lembreteEmBreve, onRegistar, onEnviarLembrete }) {
  const [data, setData] = useState(hoje);
  const [erro, setErro] = useState('');
  const [aGuardar, setAGuardar] = useState(false);

  async function registar() {
    if (aGuardar) return;
    setErro('');
    setAGuardar(true);
    const r = await onRegistar(socio, data);
    if (r && !r.ok) {
      setErro(r.mensagem);
      setAGuardar(false);
    }
  }

  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-black/10 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm text-cinza">Sócio n.º {socio.numero}</p>
        <h3 className="text-lg font-bold">
          <Link to={`/socios/${encodeURIComponent(socio.id)}`} className={`hover:underline ${FOCO}`}>
            {socio.nome}
          </Link>
        </h3>
      </div>
      {editar && (
        <div className="flex flex-col gap-2 sm:items-end">
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <label htmlFor={`data-${socio.id}`} className="mb-1 block text-sm font-semibold">
                Data de pagamento de {socio.nome}
              </label>
              <input
                id={`data-${socio.id}`}
                type="date"
                max={hoje}
                value={data}
                onChange={(e) => setData(e.target.value)}
                aria-invalid={erro ? 'true' : undefined}
                className={`h-11 rounded-full border border-black/15 px-4 ${FOCO}`}
              />
            </div>
            <button
              type="button"
              onClick={registar}
              disabled={aGuardar || bloqueado}
              aria-label={`Registar pagamento de ${socio.nome}`}
              className={`h-11 rounded-full bg-texto px-6 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${FOCO}`}
            >
              {aGuardar ? 'A registar…' : 'Registar pagamento'}
            </button>
          </div>
          {erro && (
            <p role="alert" className="text-sm text-perigo">
              {erro}
            </p>
          )}
        </div>
      )}
      </div>
      {editar && <Lembrete socio={socio} emBreve={lembreteEmBreve} onEnviar={onEnviarLembrete} />}
    </li>
  );
}

// B11 Quotas: mandato atual, valor da quota e sócios em atraso.
export default function Quotas() {
  const { dados: painel } = usePainel();
  const item = painel.menu.find((i) => i.chave === 'socios');
  const direcao = (painel.perfis ?? []).includes('direcao');
  const [estado, setEstado] = useState({ fase: 'a_carregar', erro: '', dados: null });
  const [aviso, setAviso] = useState('');
  const pedido = useRef(0);
  const hoje = hojeIso();

  const carregar = useCallback(async () => {
    const numero = (pedido.current += 1);
    setEstado((e) => ({ ...e, fase: e.dados ? 'ok' : 'a_carregar', erro: '' }));
    try {
      const resposta = await apiFetch('/api/quotas');
      const corpo = await resposta.json().catch(() => ({}));
      if (numero !== pedido.current) return;
      setEstado({ fase: 'ok', erro: '', dados: corpo });
    } catch (erro) {
      if (numero !== pedido.current || erro instanceof NaoAutorizado) return;
      if (erro instanceof ErroApi && erro.status === 403) {
        setEstado({ fase: 'sem_acesso', erro: '', dados: null });
        return;
      }
      setEstado({ fase: 'erro', erro: mensagemDeErro(erro, MSG_SEM_PERMISSAO), dados: null });
    }
  }, []);

  useEffect(() => {
    if (!item || !direcao) return undefined;
    carregar();
    return () => {
      pedido.current += 1;
    };
  }, [carregar, item, direcao]);

  async function registar(socio, data) {
    setAviso('');
    try {
      await apiFetch('/api/quotas/pagamentos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ socio_id: socio.id, ...(data ? { data_pagamento: data } : {}) }),
      });
      setAviso(`Pagamento de ${socio.nome} registado.`);
      await carregar();
      return { ok: true };
    } catch (erro) {
      if (erro instanceof NaoAutorizado) return { ok: false, mensagem: '' };
      if (erro instanceof ErroApi && erro.corpo?.campos?.data_pagamento) {
        return { ok: false, mensagem: erro.corpo.campos.data_pagamento };
      }
      if (erro instanceof ErroApi && erro.corpo?.codigo === 'pagamento_duplicado') {
        await carregar();
      }
      return { ok: false, mensagem: mensagemDeErro(erro, MSG_SEM_PERMISSAO_ESCRITA) };
    }
  }

  async function enviarLembrete(socio) {
    setAviso('');
    try {
      await apiFetch('/api/quotas/lembretes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ socio_id: socio.id }),
      });
      await carregar();
      return { ok: true };
    } catch (erro) {
      if (erro instanceof NaoAutorizado) return { ok: false, mensagem: '' };
      if (erro instanceof ErroApi && erro.corpo?.codigo === 'quota_em_dia') await carregar();
      return { ok: false, mensagem: mensagemDeErro(erro, MSG_SEM_PERMISSAO_LEMBRETE) };
    }
  }

  if (!item || !direcao || estado.fase === 'sem_acesso') return <SemAcesso />;

  const d = estado.dados;
  const editar = Boolean(d?.pode_editar);
  const semMandato = d && !d.mandato_definido;
  const semValor = d && d.mandato_definido && d.valor_quota == null;
  const bloqueado = semMandato || semValor;
  const emAtraso = d?.socios_em_atraso ?? [];

  return (
    <section className="max-w-5xl">
      <p className="mb-2">
        <Link to="/socios" className={CLASSE_LIGACAO}>
          Voltar à lista de sócios
        </Link>
      </p>
      <h1 className="mb-6 text-2xl font-bold sm:text-3xl">Quotas</h1>
      <SeparadoresSocios />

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

      {estado.fase === 'ok' && d && (
        <div className="flex flex-col gap-6">
          {d.mandato_definido ? (
            <div className="rounded-2xl border border-black/10 p-5">
              <h2 className="text-lg font-bold">Mandato atual</h2>
              <p className="text-sm text-cinza">
                {formatarData(d.mandato.inicio)} a {formatarData(d.mandato.fim)}
              </p>
              <p className="mt-3 font-semibold">
                {d.valor_quota == null ? 'Valor da quota por definir' : `Quota de ${formatarPreco(d.valor_quota)}`}
              </p>
            </div>
          ) : (
            <Nota titulo="Mandato por definir">
              {editar
                ? 'Preencha as datas do mandato e o valor da quota para poder registar pagamentos.'
                : 'A associação ainda não tem as datas do mandato. Peça a quem tem acesso às finanças que as preencha.'}
            </Nota>
          )}
          {semValor && (
            <Nota titulo="Valor da quota por definir">
              {editar
                ? 'Indique o valor da quota para poder registar pagamentos.'
                : 'Peça a quem tem acesso às finanças que indique o valor da quota.'}
            </Nota>
          )}

          {editar ? (
            <FormularioMandato
              key={`${d.mandato?.inicio ?? ''}|${d.mandato?.fim ?? ''}|${d.valor_quota ?? ''}`}
              dados={d}
              onGuardado={carregar}
            />
          ) : (
            <Nota titulo="Só leitura">
              Não tem acesso às finanças da associação: pode ver os sócios em atraso, mas não registar pagamentos
              nem alterar o mandato.
            </Nota>
          )}

          <div>
            <h2 className="mb-1 text-lg font-bold">Sócios com a quota em atraso</h2>
            {aviso && (
              <p role="status" className="mb-3 text-sm text-verde">
                {aviso}
              </p>
            )}
            {semMandato ? (
              <p className="text-cinza">Sem as datas do mandato não é possível apurar quem tem a quota em atraso.</p>
            ) : emAtraso.length === 0 ? (
              <p className="text-cinza">Todos os sócios têm a quota em dia</p>
            ) : (
              <>
                <p className="mb-3 text-sm text-cinza">
                  {d.total_em_atraso ?? emAtraso.length} em atraso
                </p>
                <ul className="flex flex-col gap-3">
                  {emAtraso.map((s) => (
                    <LinhaAtraso
                      key={s.id}
                      socio={s}
                      editar={editar}
                      bloqueado={bloqueado}
                      hoje={hoje}
                      onRegistar={registar}
                      lembreteEmBreve={Boolean(d.lembrete_em_breve)}
                      onEnviarLembrete={enviarLembrete}
                    />
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
