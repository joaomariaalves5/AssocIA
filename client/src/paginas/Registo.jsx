import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch, ErroApi, NaoAutorizado } from '../api.js';
import { usePerfil } from '../auth/PerfilContext.jsx';
import { SERVICO_INDISPONIVEL } from '../auth/mensagens.js';
import {
  BotaoPrimario,
  BotaoSecundario,
  Campo,
  ErroGeral,
  Nota,
  Selecao,
} from '../componentes/formulario.jsx';
import LayoutRegisto from '../componentes/LayoutRegisto.jsx';
import { formatarData, somarAnos } from '../registo/datas.js';
import { formatarPreco, textoContas, textoPerfis } from '../registo/planos.js';
import {
  DATA_MAXIMA,
  DATA_MINIMA,
  ESCOLHER_CONCELHO,
  ESCOLHER_PLANO,
  limparNif,
  validarFim,
  validarInicio,
  validarNif,
  validarNome,
} from '../registo/validacao.js';

const PASSOS = ['Associação', 'Plano', 'Equipa'];
const DURACOES = [1, 2, 3, 4];
const CLASSE_PRINCIPAL = 'h-13 rounded-full bg-texto px-8 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50';

// Campo do servidor -> campo do formulário e passo onde aparece.
const CAMPOS_SERVIDOR = {
  nome: ['nome', 0],
  nif: ['nif', 0],
  concelho_id: ['concelho', 0],
  inicio_mandato: ['inicio', 0],
  fim_mandato: ['fim', 0],
  plano_id: ['plano', 1],
};

const INICIAL = { nome: '', nif: '', concelhoId: '', inicio: '', duracao: '2', planoId: '' };

const CLASSE_TITULO = 'text-3xl font-bold outline-none sm:text-4xl';

function iniciais(nome) {
  const palavras = String(nome ?? '').trim().split(/\s+/).filter(Boolean);
  if (palavras.length === 0) return '?';
  const primeira = palavras[0][0];
  const ultima = palavras.length > 1 ? palavras[palavras.length - 1][0] : '';
  return `${primeira}${ultima}`.toLocaleUpperCase('pt-PT');
}

function textoDuracao(anos) {
  return anos === 1 ? '1 ano' : `${anos} anos`;
}

function PassoAssociacao({ dados, alterar, concelhos, erros, erroGeral, aoContinuar }) {
  const fim = dados.inicio ? somarAnos(dados.inicio, dados.duracao) : '';
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        aoContinuar();
      }}
    >
      <h1 id="titulo-passo" tabIndex={-1} className={CLASSE_TITULO}>Fale-nos da sua associação</h1>
      <p className="mt-2 text-cinza">
        Com estes dados, a AssocIA prepara o calendário de obrigações e as regras do seu concelho.
      </p>
      <div className="mt-6 space-y-5 rounded-3xl bg-white p-5 sm:p-7">
        <div className="grid gap-5 sm:grid-cols-[1fr_14rem]">
          <Campo
            etiqueta="Nome da associação"
            type="text"
            autoComplete="organization"
            value={dados.nome}
            onChange={(e) => alterar('nome', e.target.value)}
            erro={erros.nome}
          />
          <Campo
            etiqueta="NIF (NIPC)"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={dados.nif}
            onChange={(e) => alterar('nif', e.target.value)}
            erro={erros.nif}
          />
        </div>
        <Selecao
          etiqueta="Concelho da sede"
          value={dados.concelhoId}
          onChange={(e) => alterar('concelhoId', e.target.value)}
          erro={erros.concelho}
        >
          <option value="">Escolha um concelho</option>
          {concelhos.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </Selecao>
        <div className="border-t border-black/10 pt-5">
          <h2 className="text-lg font-semibold">Mandato da direção atual</h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-3">
            <Campo
              etiqueta="Início do mandato"
              type="date"
              value={dados.inicio}
              min={DATA_MINIMA}
              max={DATA_MAXIMA}
              onChange={(e) => alterar('inicio', e.target.value)}
              erro={erros.inicio}
            />
            <Selecao
              etiqueta="Duração do mandato"
              value={dados.duracao}
              onChange={(e) => alterar('duracao', e.target.value)}
            >
              {DURACOES.map((anos) => (
                <option key={anos} value={String(anos)}>
                  {textoDuracao(anos)}
                </option>
              ))}
            </Selecao>
            <div>
              <p id="rotulo-fim" className="mb-2 text-sm font-semibold">
                Fim do mandato
              </p>
              <output
                aria-labelledby="rotulo-fim"
                aria-describedby={erros.fim ? 'erro-fim' : undefined}
                className="flex h-12 w-full items-center rounded-full bg-fundo px-5 text-base"
              >
                {fim ? formatarData(fim) : '—'}
              </output>
              {erros.fim && (
                <p id="erro-fim" role="alert" className="mt-1.5 text-sm text-perigo">
                  {erros.fim}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="mt-6 space-y-4">
        <ErroGeral mensagem={erroGeral} />
        <div className="flex justify-end">
          <BotaoPrimario className={`${CLASSE_PRINCIPAL} w-full sm:w-auto`}>Continuar</BotaoPrimario>
        </div>
      </div>
    </form>
  );
}

function CartaoPlano({ plano, escolhido, aEscolher, comErro }) {
  const ativo = escolhido === plano.id;
  return (
    <label
      className={`flex cursor-pointer flex-col rounded-3xl border-2 bg-white p-6 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-verde ${
        ativo ? 'border-verde' : 'border-transparent'
      }`}
    >
      <span className="flex items-start justify-between gap-3">
        <span className="text-lg font-semibold text-verde">{plano.nome}</span>
        <input
          type="radio"
          name="plano"
          value={plano.id}
          checked={ativo}
          aria-invalid={comErro ? 'true' : undefined}
          onChange={() => aEscolher(plano.id)}
          className="mt-1 h-5 w-5 accent-verde"
        />
      </span>
      <span className="mt-3">
        <span className="text-4xl font-bold">{formatarPreco(plano.preco_anual)}</span>{' '}
        <span className="text-sm text-cinza">por ano</span>
      </span>
      <ul className="mt-5 space-y-2 text-sm">
        <li>{textoPerfis(plano.perfis_permitidos)}</li>
        <li>{textoContas(plano.max_contas)}</li>
      </ul>
    </label>
  );
}

function PassoPlano({ dados, alterar, planos, erros, erroGeral, aoContinuar, aoVoltar }) {
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        aoContinuar();
      }}
    >
      <h1 id="titulo-passo" tabIndex={-1} className={CLASSE_TITULO}>Escolha o plano da sua associação</h1>
      <p className="mt-2 text-cinza">O período experimental começa hoje.</p>
      <fieldset className="mt-6" aria-describedby={erros.plano ? 'erro-plano' : undefined}>
        <legend className="sr-only">Plano</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {planos.map((p) => (
            <CartaoPlano
              key={p.id}
              plano={p}
              escolhido={dados.planoId}
              aEscolher={(id) => alterar('planoId', id)}
              comErro={Boolean(erros.plano)}
            />
          ))}
        </div>
        {erros.plano && (
          <p id="erro-plano" role="alert" className="mt-3 text-sm text-perigo">
            {erros.plano}
          </p>
        )}
      </fieldset>
      <div className="mt-6 space-y-4">
        <ErroGeral mensagem={erroGeral} />
        <div className="flex justify-end gap-3">
          <BotaoSecundario onClick={aoVoltar}>Voltar</BotaoSecundario>
          <BotaoPrimario className={CLASSE_PRINCIPAL}>Continuar</BotaoPrimario>
        </div>
      </div>
    </form>
  );
}

function CartaoPessoa({ eu }) {
  const nome = eu?.nome || eu?.email || '';
  return (
    <div className="rounded-3xl bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-4">
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-verde/25 text-sm font-semibold text-verde"
        >
          {iniciais(nome)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{nome} (você)</p>
          {eu?.email && <p className="truncate text-sm text-cinza">{eu.email}</p>}
        </div>
        <span className="rounded-full bg-fundo px-3 py-1 text-xs font-semibold text-cinza">
          Administrador da conta
        </span>
      </div>
      <p className="mt-4">
        <span className="inline-block rounded-full bg-verde px-4 py-1.5 text-sm font-semibold text-white">
          Direção
        </span>
      </p>
    </div>
  );
}

function PassoEquipa({ eu, aSubmeter, erroGeral, aoConcluir, aoVoltar }) {
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        aoConcluir();
      }}
    >
      <h1 id="titulo-passo" tabIndex={-1} className={CLASSE_TITULO}>Quem vai usar a AssocIA consigo?</h1>
      <div className="mt-6">
        <CartaoPessoa eu={eu} />
      </div>
      <div className="mt-4">
        <Nota>
          Os perfis Mesa da AG e Colaborador, quando o plano os permite, atribuem-se ao convidar a equipa.
          Os convites por email chegam em breve. Por agora, a conta fica só consigo e pode convidar a
          equipa mais tarde.
        </Nota>
      </div>
      <div className="mt-6 space-y-4">
        <ErroGeral mensagem={erroGeral} />
        <div className="flex justify-end gap-3">
          <BotaoSecundario onClick={aoVoltar} disabled={aSubmeter}>
            Voltar
          </BotaoSecundario>
          <BotaoPrimario disabled={aSubmeter} className={CLASSE_PRINCIPAL}>
            {aSubmeter ? 'A concluir…' : 'Convidar mais tarde e concluir'}
          </BotaoPrimario>
        </div>
      </div>
    </form>
  );
}

export default function Registo() {
  const navegar = useNavigate();
  const { atualizar, eu } = usePerfil();
  const [passo, setPasso] = useState(0);
  const [dados, setDados] = useState(INICIAL);
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [aSubmeter, setASubmeter] = useState(false);
  const [listas, setListas] = useState({ estado: 'a_carregar', concelhos: [], planos: [], erro: '' });

  const carregarListas = useCallback(async () => {
    setListas((antes) => ({ ...antes, estado: 'a_carregar', erro: '' }));
    try {
      const [rConcelhos, rPlanos] = await Promise.all([apiFetch('/api/concelhos'), apiFetch('/api/planos')]);
      const [corpoConcelhos, corpoPlanos] = await Promise.all([rConcelhos.json(), rPlanos.json()]);
      setListas({
        estado: 'ok',
        concelhos: corpoConcelhos.concelhos ?? [],
        planos: corpoPlanos.planos ?? [],
        erro: '',
      });
    } catch (erro) {
      if (erro instanceof NaoAutorizado) return;
      setListas((antes) => ({
        ...antes,
        estado: 'erro',
        erro: erro instanceof ErroApi ? erro.message : SERVICO_INDISPONIVEL,
      }));
    }
  }, []);

  const passoAnterior = useRef(0);
  useEffect(() => {
    if (passoAnterior.current === passo) return;
    passoAnterior.current = passo;
    document.getElementById('titulo-passo')?.focus();
  }, [passo]);

  useEffect(() => {
    carregarListas();
  }, [carregarListas]);

  function alterar(campo, valor) {
    setDados((antes) => ({ ...antes, [campo]: valor }));
    const chaveErro = { concelhoId: 'concelho', planoId: 'plano' }[campo] ?? campo;
    setErros((antes) => ({
      ...antes,
      [chaveErro]: '',
      ...(campo === 'inicio' || campo === 'duracao' ? { fim: '' } : {}),
    }));
  }

  function continuarDoPasso1() {
    setErroGeral('');
    const erroInicio = validarInicio(dados.inicio);
    const novos = {
      nome: validarNome(dados.nome),
      nif: validarNif(dados.nif),
      concelho: dados.concelhoId ? '' : ESCOLHER_CONCELHO,
      inicio: erroInicio,
      fim: erroInicio ? '' : validarFim(somarAnos(dados.inicio, dados.duracao)),
    };
    setErros(novos);
    if (!Object.values(novos).some(Boolean)) setPasso(1);
  }

  function continuarDoPasso2() {
    setErroGeral('');
    if (!dados.planoId) {
      setErros({ plano: ESCOLHER_PLANO });
      return;
    }
    setErros({});
    setPasso(2);
  }

  function irParaPasso(destino) {
    setErros({});
    setErroGeral('');
    setPasso(destino);
  }

  async function concluir() {
    setErroGeral('');
    setErros({});
    setASubmeter(true);
    try {
      await apiFetch('/api/associacoes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: dados.nome.trim(),
          nif: limparNif(dados.nif),
          concelho_id: dados.concelhoId,
          plano_id: dados.planoId,
          inicio_mandato: dados.inicio,
          fim_mandato: somarAnos(dados.inicio, dados.duracao),
        }),
      });
      await atualizar();
      navegar('/', { replace: true });
    } catch (erro) {
      if (erro instanceof NaoAutorizado) return;
      if (!(erro instanceof ErroApi)) {
        setErroGeral(SERVICO_INDISPONIVEL);
        return;
      }
      if (erro.status === 409 && erro.corpo?.codigo === 'ja_tem_associacao') {
        await atualizar();
        navegar('/', { replace: true });
        return;
      }
      const novos = {};
      let primeiroPasso = null;
      for (const [campoServidor, texto] of Object.entries(erro.corpo?.campos ?? {})) {
        const destino = CAMPOS_SERVIDOR[campoServidor];
        if (!destino || !texto) continue;
        novos[destino[0]] = texto;
        primeiroPasso = primeiroPasso === null ? destino[1] : Math.min(primeiroPasso, destino[1]);
      }
      setErros(novos);
      setErroGeral(erro.message);
      if (primeiroPasso !== null) setPasso(primeiroPasso);
    } finally {
      setASubmeter(false);
    }
  }

  let conteudo;
  if (listas.estado === 'a_carregar') {
    conteudo = (
      <p role="status" className="text-cinza">
        A carregar…
      </p>
    );
  } else if (listas.estado === 'erro') {
    conteudo = (
      <div className="space-y-4">
        <ErroGeral mensagem={listas.erro} />
        <BotaoSecundario onClick={carregarListas}>Tentar novamente</BotaoSecundario>
      </div>
    );
  } else if (passo === 0) {
    conteudo = (
      <PassoAssociacao
        dados={dados}
        alterar={alterar}
        concelhos={listas.concelhos}
        erros={erros}
        erroGeral={erroGeral}
        aoContinuar={continuarDoPasso1}
      />
    );
  } else if (passo === 1) {
    conteudo = (
      <PassoPlano
        dados={dados}
        alterar={alterar}
        planos={listas.planos}
        erros={erros}
        erroGeral={erroGeral}
        aoContinuar={continuarDoPasso2}
        aoVoltar={() => irParaPasso(0)}
      />
    );
  } else {
    conteudo = (
      <PassoEquipa
        eu={eu}
        aSubmeter={aSubmeter}
        erroGeral={erroGeral}
        aoConcluir={concluir}
        aoVoltar={() => irParaPasso(1)}
      />
    );
  }

  return (
    <LayoutRegisto passos={PASSOS} atual={passo}>
      {conteudo}
    </LayoutRegisto>
  );
}
