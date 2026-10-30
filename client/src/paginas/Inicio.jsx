import { useEffect, useState } from 'react';
import { apiFetch, ErroApi, NaoAutorizado } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { SERVICO_INDISPONIVEL } from '../auth/mensagens.js';

const ESTILOS = {
  a_carregar: 'bg-slate-100 text-slate-700 border-slate-300',
  ok: 'bg-verde-claro text-verde border-verde/30',
  erro: 'bg-red-50 text-perigo border-perigo/30',
};

// Página provisória: o painel é de outra história.
export default function Inicio() {
  const { sair } = useAuth();
  const [estado, setEstado] = useState('a_carregar');
  const [mensagem, setMensagem] = useState('');
  const [nome, setNome] = useState('');
  const [erroUtilizador, setErroUtilizador] = useState('');

  useEffect(() => {
    const controlador = new AbortController();
    async function verificar() {
      try {
        const resposta = await fetch('/api/saude', { signal: controlador.signal });
        const dados = await resposta.json().catch(() => ({}));
        if (resposta.ok && dados.estado === 'ok') {
          setEstado('ok');
          setMensagem('');
        } else {
          setEstado('erro');
          setMensagem(dados.mensagem || '');
        }
      } catch (erro) {
        if (erro.name === 'AbortError') return;
        setEstado('erro');
        setMensagem('');
      }
    }
    async function carregarUtilizador() {
      try {
        const resposta = await apiFetch('/api/eu', { signal: controlador.signal });
        const dados = await resposta.json().catch(() => ({}));
        setNome(dados.nome || dados.email || '');
      } catch (erro) {
        // NaoAutorizado: a sessão já foi terminada e a rota redireciona para /entrar.
        if (erro instanceof NaoAutorizado || erro.name === 'AbortError') return;
        setErroUtilizador(erro instanceof ErroApi ? erro.message : SERVICO_INDISPONIVEL);
      }
    }
    verificar();
    carregarUtilizador();
    return () => controlador.abort();
  }, []);

  const titulo = {
    a_carregar: 'A verificar a ligação…',
    ok: 'API ligada',
    erro: 'Sem ligação à API',
  }[estado];

  return (
    <main className="flex min-h-screen items-center justify-center bg-white p-4">
      <section
        role="status"
        aria-live="polite"
        className={`w-full max-w-md rounded-lg border p-4 sm:p-6 ${ESTILOS[estado]}`}
      >
        <h1 className="text-xl font-semibold sm:text-2xl">AssocIA</h1>
        <p className="mt-2 text-base">{titulo}</p>
        {mensagem && <p className="mt-1 break-words text-sm">{mensagem}</p>}
        {erroUtilizador && (
          <p role="alert" className="mt-2 text-sm">
            {erroUtilizador}
          </p>
        )}
        {nome && <p className="mt-2 text-sm">Sessão iniciada como {nome}</p>}
        <button
          type="button"
          onClick={() => {
            sair().catch(() => {});
          }}
          className="mt-4 h-11 rounded-full bg-texto px-6 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-verde"
        >
          Sair
        </button>
      </section>
    </main>
  );
}
