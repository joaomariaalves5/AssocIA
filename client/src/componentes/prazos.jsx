import { useState } from 'react';
import { apiFetch, ErroApi, NaoAutorizado } from '../api.js';
import { SERVICO_INDISPONIVEL } from '../auth/mensagens.js';
import { rotuloArea } from '../navegacao/prazos.js';
import { formatarData } from '../registo/datas.js';
import { BotaoPrimario, BotaoSecundario, Campo, ErroGeral, Selecao } from './formulario.jsx';
import { Janela } from './janela.jsx';
import { EtiquetaUrgencia } from './urgencia.jsx';

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde';
const BOTAO = `h-11 rounded-full px-6 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${FOCO}`;

// Um pedido de escrita de cada vez. `inexistente` fica ativo se o servidor responder 404:
// quem fecha a janela deve então recarregar o calendário.
function useEscrita() {
  const [estado, setEstado] = useState({ aGravar: false, erro: '', campos: {}, inexistente: false });

  async function escrever(caminho, opcoes, aoSucesso) {
    if (estado.aGravar) return;
    setEstado((e) => ({ ...e, aGravar: true, erro: '', campos: {} }));
    let dados;
    try {
      const resposta = await apiFetch(caminho, opcoes);
      dados = await resposta.json().catch(() => ({}));
    } catch (erro) {
      if (erro instanceof NaoAutorizado) return;
      const deApi = erro instanceof ErroApi;
      setEstado((e) => ({
        aGravar: false,
        erro: deApi ? erro.message : SERVICO_INDISPONIVEL,
        campos: (deApi && erro.corpo?.campos) || {},
        inexistente: e.inexistente || (deApi && erro.status === 404),
      }));
      return;
    }
    aoSucesso(dados);
  }

  const limpar = () => setEstado((e) => ({ ...e, erro: '', campos: {} }));

  return { ...estado, escrever, limpar };
}

const emJson = (method, corpo) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(corpo),
});

// Descrição, data e área. A validação é a do servidor (`escrita.campos`).
function FormularioPrazo({ inicial, areas, escrita, rotuloGravar, aoSubmeter, aoCancelar }) {
  const [v, setV] = useState({
    descricao: inicial?.titulo ?? '',
    data: inicial?.data ?? '',
    // Com uma só área (Mesa da AG) já vem escolhida; com várias, a pessoa tem de escolher.
    area: inicial?.area ?? (areas.length === 1 ? areas[0].valor : ''),
  });
  const mudar = (campo) => (e) => setV((a) => ({ ...a, [campo]: e.target.value }));
  const { aGravar, erro, campos } = escrita;

  function submeter(evento) {
    evento.preventDefault();
    aoSubmeter({ descricao: v.descricao.trim(), data: v.data, area: v.area });
  }

  return (
    <form onSubmit={submeter} noValidate className="mt-4 flex flex-col gap-4">
      <Campo
        etiqueta="Descrição"
        value={v.descricao}
        onChange={mudar('descricao')}
        maxLength={200}
        erro={campos.descricao}
        data-foco-inicial
      />
      {/* min e max só limitam o seletor de datas; quem valida é o servidor. */}
      <Campo
        etiqueta="Data"
        type="date"
        min="2000-01-01"
        max="2100-12-31"
        value={v.data}
        onChange={mudar('data')}
        erro={campos.data}
      />
      <Selecao etiqueta="Área" value={v.area} onChange={mudar('area')} erro={campos.area}>
        {areas.length > 1 && <option value="">Escolha…</option>}
        {areas.map((a) => (
          <option key={a.valor} value={a.valor}>
            {a.rotulo}
          </option>
        ))}
      </Selecao>
      <ErroGeral mensagem={erro} />
      <div className="flex flex-col gap-3 sm:flex-row-reverse">
        <div className="sm:flex-1">
          <BotaoPrimario disabled={aGravar}>{aGravar ? 'A gravar…' : rotuloGravar}</BotaoPrimario>
        </div>
        <BotaoSecundario disabled={aGravar} onClick={aoCancelar}>
          Cancelar
        </BotaoSecundario>
      </div>
    </form>
  );
}

// Janela "Novo prazo". aoGravado(prazo) recebe o prazo criado; aoFechar() fecha sem gravar.
export function NovoPrazo({ areas, aoGravado, aoFechar, destinoFoco }) {
  const escrita = useEscrita();
  const fechar = () => {
    if (!escrita.aGravar) aoFechar();
  };

  return (
    <Janela titulo="Novo prazo" aoFechar={fechar} destinoFoco={destinoFoco}>
      <FormularioPrazo
        areas={areas}
        escrita={escrita}
        rotuloGravar="Criar prazo"
        aoSubmeter={(corpo) =>
          escrita.escrever('/api/prazos', emJson('POST', corpo), (dados) => aoGravado(dados.prazo ?? corpo))
        }
        aoCancelar={fechar}
      />
    </Janela>
  );
}

// Detalhe de um prazo inserido à mão, com edição e eliminação para quem tem permissão (`item.pode_editar`).
// aoFechar({ recarregar }) pede para recarregar se o prazo já não existir no servidor.
export function PrazoManual({ item, areas, aoGravado, aoApagado, aoFechar, destinoFoco }) {
  const [vista, setVista] = useState('detalhe');
  // Ação de onde se voltou ao detalhe, para repor o foco no botão certo.
  const [voltouDe, setVoltouDe] = useState('');
  const escrita = useEscrita();
  const caminho = `/api/prazos/${encodeURIComponent(item.id)}`;

  const fechar = () => {
    if (!escrita.aGravar) aoFechar({ recarregar: escrita.inexistente });
  };
  const abrir = (nova) => {
    escrita.limpar();
    setVista(nova);
  };
  const voltar = () => {
    if (escrita.inexistente) {
      fechar();
      return;
    }
    setVoltouDe(vista);
    abrir('detalhe');
  };

  const titulos = { detalhe: item.titulo, editar: 'Editar prazo', apagar: 'Apagar prazo' };

  return (
    <Janela titulo={titulos[vista]} vista={vista} aoFechar={fechar} destinoFoco={destinoFoco}>
      {vista === 'detalhe' && (
        <>
          <p className="mt-1 text-sm font-semibold">{formatarData(item.data)}</p>
          <div className="mt-2">
            <EtiquetaUrgencia item={item} />
          </div>
          <dl className="mt-4 flex flex-col gap-3 text-sm">
            <div>
              <dt className="text-cinza">Área</dt>
              <dd className="font-semibold">{rotuloArea(item.area)}</dd>
            </div>
            <div>
              <dt className="sr-only">Autoria</dt>
              <dd className="break-words">
                Criado por {item.criado_por_nome ?? 'Utilizador removido'}
                {item.criado_perfil_rotulo ? ` (${item.criado_perfil_rotulo})` : ''}
              </dd>
            </div>
          </dl>
          <div className="mt-5 flex flex-wrap gap-2">
            {item.pode_editar === true && (
              <>
                <button
                  type="button"
                  onClick={() => abrir('editar')}
                  data-foco-inicial={voltouDe === 'editar' || undefined}
                  className={`${BOTAO} bg-verde text-white`}
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => abrir('apagar')}
                  data-foco-inicial={voltouDe === 'apagar' || undefined}
                  className={`${BOTAO} border border-perigo/40 text-perigo`}
                >
                  Apagar
                </button>
              </>
            )}
            <button
              type="button"
              onClick={fechar}
              data-foco-inicial={!voltouDe || undefined}
              className={`${BOTAO} bg-texto text-white`}
            >
              Fechar
            </button>
          </div>
        </>
      )}

      {vista === 'editar' && (
        <FormularioPrazo
          inicial={item}
          areas={areas}
          escrita={escrita}
          rotuloGravar="Guardar alterações"
          aoSubmeter={(corpo) =>
            escrita.escrever(caminho, emJson('PATCH', corpo), (dados) => aoGravado(dados.prazo ?? corpo))
          }
          aoCancelar={voltar}
        />
      )}

      {vista === 'apagar' && (
        <div className="mt-4">
          <div className="rounded-2xl bg-perigo/10 p-4">
            <p className="break-words font-semibold text-perigo">{`Apagar "${item.titulo}"?`}</p>
            <p className="mt-1 text-sm">O prazo de {formatarData(item.data)} sai do calendário. Não é possível anular.</p>
          </div>
          <div className="mt-3">
            <ErroGeral mensagem={escrita.erro} />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={escrita.aGravar}
              onClick={() => escrita.escrever(caminho, { method: 'DELETE' }, aoApagado)}
              className={`${BOTAO} bg-perigo text-white`}
            >
              {escrita.aGravar ? 'A apagar…' : 'Apagar definitivamente'}
            </button>
            <button
              type="button"
              disabled={escrita.aGravar}
              onClick={voltar}
              data-foco-inicial
              className={`${BOTAO} border border-black/15`}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </Janela>
  );
}
