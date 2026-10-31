import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiFetch, ErroApi, NaoAutorizado } from '../api.js';
import { SERVICO_INDISPONIVEL } from '../auth/mensagens.js';
import { usePainel } from '../auth/PainelContext.jsx';
import {
  BotaoPrimario,
  BotaoSecundario,
  Caixa,
  Campo,
  CLASSE_LIGACAO,
  ErroGeral,
  Selecao,
} from '../componentes/formulario.jsx';
import { hora, podeCriar, podeEditar, rotuloInclui } from '../navegacao/eventos.js';
import { SemAcesso } from './Eventos.jsx';

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde';
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

const VAZIO = {
  tipo: '',
  nome: '',
  local: '',
  concelho_id: '',
  inicio: '',
  fim: '',
  hora_inicio: '',
  hora_fim: '',
  lotacao: '',
  inclui: {},
};

export function validarEvento(v) {
  const e = {};
  if (!v.tipo) e.tipo = 'Escolha o tipo de evento.';
  if (!v.nome.trim()) e.nome = 'Preencha este campo.';
  else if (v.nome.trim().length > 150) e.nome = 'O nome pode ter no máximo 150 caracteres.';
  if (!v.local.trim()) e.local = 'Preencha este campo.';
  else if (v.local.trim().length > 200) e.local = 'O local pode ter no máximo 200 caracteres.';
  if (!v.concelho_id) e.concelho_id = 'Escolha o concelho.';
  if (!DATA.test(v.inicio)) e.inicio = 'Indique a data de início.';
  if (!DATA.test(v.fim)) e.fim = 'Indique a data de fim.';
  else if (DATA.test(v.inicio) && v.fim < v.inicio) e.fim = 'A data de fim não pode ser anterior à de início.';
  if (v.hora_inicio && !HORA.test(v.hora_inicio)) e.hora_inicio = 'Indique a hora no formato HH:MM.';
  if (v.hora_fim && !HORA.test(v.hora_fim)) e.hora_fim = 'Indique a hora no formato HH:MM.';
  else if (
    v.hora_inicio &&
    v.hora_fim &&
    HORA.test(v.hora_inicio) &&
    DATA.test(v.inicio) &&
    v.inicio === v.fim &&
    v.hora_fim <= v.hora_inicio
  ) {
    e.hora_fim = 'Se o evento acaba no mesmo dia, a hora de fim tem de ser depois da hora de início.';
  }
  if (!/^\d+$/.test(String(v.lotacao).trim()) || Number(v.lotacao) <= 0) {
    e.lotacao = 'Indique um número inteiro maior que zero.';
  }
  return e;
}

function paraFormulario(evento) {
  return {
    tipo: evento.tipo ?? '',
    nome: evento.nome ?? '',
    local: evento.local ?? '',
    concelho_id: evento.concelho?.id ?? evento.concelho_id ?? '',
    inicio: evento.inicio ?? '',
    fim: evento.fim ?? '',
    hora_inicio: hora(evento.hora_inicio),
    hora_fim: hora(evento.hora_fim),
    lotacao: evento.lotacao == null ? '' : String(evento.lotacao),
    inclui: { ...(evento.inclui ?? {}) },
  };
}

function Formulario({ opcoes, inicial, idEvento, modo, aoGravar, aoCancelar }) {
  const [v, setV] = useState(inicial);
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [aSubmeter, setASubmeter] = useState(false);

  const mudar = (campo) => (e) => setV((a) => ({ ...a, [campo]: e.target.value }));

  async function submeter(evento) {
    evento.preventDefault();
    setErroGeral('');
    const novos = validarEvento(v);
    setErros(novos);
    if (Object.keys(novos).length) return;
    const inclui = {};
    for (const chave of opcoes.chaves_inclui) inclui[chave] = Boolean(v.inclui[chave]);
    const corpo = {
      tipo: v.tipo,
      nome: v.nome.trim(),
      local: v.local.trim(),
      concelho_id: v.concelho_id,
      inicio: v.inicio,
      fim: v.fim,
      hora_inicio: v.hora_inicio || null,
      hora_fim: v.hora_fim || null,
      lotacao: Number(v.lotacao),
      inclui,
    };
    const editar = modo === 'editar';
    setASubmeter(true);
    try {
      await apiFetch(editar ? `/api/eventos/${encodeURIComponent(idEvento)}` : '/api/eventos', {
        method: editar ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(corpo),
      });
      aoGravar(corpo);
    } catch (erro) {
      if (erro instanceof NaoAutorizado) return;
      const campos = erro instanceof ErroApi ? erro.corpo?.campos : null;
      if (campos && Object.keys(campos).length) {
        setErros(campos);
        setErroGeral('Corrija os campos assinalados.');
      } else if (erro instanceof ErroApi && erro.status === 403) {
        setErroGeral('Não tem permissão para esta ação.');
      } else {
        setErroGeral(erro instanceof ErroApi ? erro.message : SERVICO_INDISPONIVEL);
      }
    } finally {
      setASubmeter(false);
    }
  }

  return (
    <form onSubmit={submeter} noValidate className="space-y-5 rounded-2xl border border-black/10 p-5">
      <Campo etiqueta="Nome do evento" value={v.nome} onChange={mudar('nome')} maxLength={150} erro={erros.nome} />
      <Selecao etiqueta="Tipo de evento" value={v.tipo} onChange={mudar('tipo')} erro={erros.tipo}>
        <option value="">Escolha…</option>
        {opcoes.tipos.map((t) => (
          <option key={t.valor} value={t.valor}>
            {t.rotulo}
          </option>
        ))}
      </Selecao>
      <Campo etiqueta="Local" value={v.local} onChange={mudar('local')} maxLength={200} erro={erros.local} />
      <Selecao etiqueta="Concelho" value={v.concelho_id} onChange={mudar('concelho_id')} erro={erros.concelho_id}>
        <option value="">Escolha…</option>
        {opcoes.concelhos.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nome}
            {c.distrito ? ` (${c.distrito})` : ''}
          </option>
        ))}
      </Selecao>
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo etiqueta="Data de início" type="date" value={v.inicio} onChange={mudar('inicio')} erro={erros.inicio} />
        <Campo
          etiqueta="Hora de início"
          type="time"
          value={v.hora_inicio}
          onChange={mudar('hora_inicio')}
          erro={erros.hora_inicio}
        />
        <Campo etiqueta="Data de fim" type="date" value={v.fim} onChange={mudar('fim')} erro={erros.fim} />
        <Campo
          etiqueta="Hora de fim"
          type="time"
          value={v.hora_fim}
          onChange={mudar('hora_fim')}
          erro={erros.hora_fim}
          dica="Se o evento acaba no dia seguinte, escolha esse dia na data de fim."
        />
      </div>
      <Campo
        etiqueta="Lotação prevista"
        type="number"
        inputMode="numeric"
        min="1"
        step="1"
        value={v.lotacao}
        onChange={mudar('lotacao')}
        erro={erros.lotacao}
        dica="Número máximo de pessoas ao mesmo tempo."
      />
      <fieldset aria-describedby={erros.inclui ? 'erro-inclui' : undefined}>
        <legend className="mb-2 text-sm font-semibold">O evento inclui</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {opcoes.chaves_inclui.map((chave) => (
            <Caixa
              key={chave}
              etiqueta={rotuloInclui(chave)}
              checked={Boolean(v.inclui[chave])}
              onChange={(e) => setV((a) => ({ ...a, inclui: { ...a.inclui, [chave]: e.target.checked } }))}
            />
          ))}
        </div>
        {erros.inclui && (
          <p id="erro-inclui" role="alert" className="mt-1.5 text-sm text-perigo">
            {erros.inclui}
          </p>
        )}
      </fieldset>
      <ErroGeral mensagem={erroGeral} />
      <div className="flex flex-col gap-3 sm:flex-row-reverse">
        <div className="sm:w-72">
          <BotaoPrimario disabled={aSubmeter}>
            {aSubmeter ? 'A gravar…' : modo === 'editar' ? 'Guardar alterações' : 'Criar evento e gerar checklist'}
          </BotaoPrimario>
        </div>
        <BotaoSecundario onClick={aoCancelar}>Cancelar</BotaoSecundario>
      </div>
    </form>
  );
}

// B7 Novo evento e edição de evento.
export default function EventoFormulario({ modo = 'novo' }) {
  const { dados } = usePainel();
  const { id } = useParams();
  const navegar = useNavigate();
  const item = dados.menu.find((i) => i.chave === 'eventos');
  const permitido = Boolean(item) && (modo === 'editar' ? podeEditar(dados.perfis) : podeCriar(dados.perfis));
  const [estado, setEstado] = useState({ fase: 'a_carregar', erro: '', opcoes: null, evento: null });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!permitido) return undefined;
    let ativo = true;
    setEstado({ fase: 'a_carregar', erro: '', opcoes: null, evento: null });
    (async () => {
      try {
        const [ro, re] = await Promise.all([
          apiFetch('/api/eventos/opcoes'),
          modo === 'editar' ? apiFetch(`/api/eventos/${encodeURIComponent(id)}`) : Promise.resolve(null),
        ]);
        const opcoes = await ro.json().catch(() => ({}));
        const corpo = re ? await re.json().catch(() => ({})) : null;
        if (!ativo) return;
        setEstado({
          fase: 'ok',
          erro: '',
          opcoes: {
            tipos: opcoes.tipos ?? [],
            chaves_inclui: opcoes.chaves_inclui ?? [],
            concelhos: opcoes.concelhos ?? [],
          },
          evento: corpo?.evento ?? null,
        });
      } catch (erro) {
        if (!ativo || erro instanceof NaoAutorizado) return;
        let mensagem = SERVICO_INDISPONIVEL;
        if (erro instanceof ErroApi) {
          if (erro.status === 404) mensagem = 'Evento não encontrado.';
          else if (erro.status === 403) mensagem = 'Não tem permissão para esta ação.';
          else mensagem = erro.message;
        }
        setEstado({ fase: 'erro', erro: mensagem, opcoes: null, evento: null });
      }
    })();
    return () => {
      ativo = false;
    };
  }, [permitido, modo, id, tentativa]);

  if (!permitido) return <SemAcesso />;

  const aoGravar = (corpo) =>
    navegar('/eventos', {
      state: {
        aviso:
          modo === 'editar'
            ? `Evento "${corpo.nome}" atualizado.`
            : `Evento "${corpo.nome}" criado. A checklist de licenças foi gerada.`,
      },
    });

  return (
    <section className="max-w-3xl">
      <Link to="/eventos" className={`mb-3 inline-block text-sm ${CLASSE_LIGACAO}`}>
        Todos os eventos
      </Link>
      <h1 className="mb-2 text-2xl font-bold sm:text-3xl">{modo === 'editar' ? 'Editar evento' : 'Novo evento'}</h1>
      {modo === 'novo' && (
        <p className="mb-6 text-cinza">
          Diga-nos como vai ser o evento. A checklist de licenças é gerada a partir destes dados.
        </p>
      )}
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
            onClick={() => setTentativa((n) => n + 1)}
            className={`mt-4 h-11 rounded-full bg-texto px-6 text-sm font-semibold text-white ${FOCO}`}
          >
            Tentar novamente
          </button>
        </div>
      )}
      {estado.fase === 'ok' && (
        <Formulario
          opcoes={estado.opcoes}
          inicial={estado.evento ? paraFormulario(estado.evento) : VAZIO}
          idEvento={estado.evento?.id}
          modo={modo}
          aoGravar={aoGravar}
          aoCancelar={() => navegar('/eventos')}
        />
      )}
    </section>
  );
}
