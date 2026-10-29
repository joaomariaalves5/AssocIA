import { useEffect, useState } from 'react';

const ESTILOS = {
  a_carregar: 'bg-slate-100 text-slate-700 border-slate-300',
  ok: 'bg-green-50 text-green-800 border-green-300',
  erro: 'bg-red-50 text-red-800 border-red-300',
};

export default function App() {
  const [estado, setEstado] = useState('a_carregar');
  const [mensagem, setMensagem] = useState('');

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
    verificar();
    return () => controlador.abort();
  }, []);

  const titulo = {
    a_carregar: 'A verificar a ligação…',
    ok: 'API ligada',
    erro: 'Sem ligação à API',
  }[estado];

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-white">
      <section
        role="status"
        aria-live="polite"
        className={`w-full max-w-md rounded-lg border p-4 sm:p-6 ${ESTILOS[estado]}`}
      >
        <h1 className="text-xl sm:text-2xl font-semibold">AssocIA</h1>
        <p className="mt-2 text-base">{titulo}</p>
        {mensagem && <p className="mt-1 text-sm break-words">{mensagem}</p>}
      </section>
    </main>
  );
}
