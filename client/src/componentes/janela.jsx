import { useEffect, useId, useRef } from 'react';

const FOCAVEIS = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])';

// Lido só no momento de fechar: quem abre a janela pode mudar o destino enquanto ela está aberta.
const lerDestino = (ref) => ref?.current;

// Janela modal (folha inferior no telemóvel). Foca o elemento com `data-foco-inicial` ao abrir e sempre
// que `vista` muda, prende o Tab e fecha com Escape. Ao fechar devolve o foco a `destinoFoco` (se
// estiver preenchido) ou ao elemento que a abriu.
export function Janela({ titulo, vista, aoFechar, destinoFoco, children }) {
  const id = useId();
  const caixa = useRef(null);
  const fechar = useRef(aoFechar);

  useEffect(() => {
    fechar.current = aoFechar;
  }, [aoFechar]);

  // Tem de correr antes do efeito que move o foco, para guardar quem abriu a janela.
  useEffect(() => {
    const anterior = document.activeElement;
    return () => {
      const alvo = lerDestino(destinoFoco) ?? anterior;
      if (alvo?.isConnected) alvo.focus();
    };
  }, [destinoFoco]);

  useEffect(() => {
    const alvo = caixa.current.querySelector('[data-foco-inicial]') ?? caixa.current.querySelector(FOCAVEIS);
    alvo?.focus();
  }, [vista]);

  useEffect(() => {
    const aoTecla = (e) => {
      if (e.key === 'Escape') {
        fechar.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const elementos = [...caixa.current.querySelectorAll(FOCAVEIS)];
      if (!elementos.length) return;
      const primeiro = elementos[0];
      const ultimo = elementos[elementos.length - 1];
      const fora = !caixa.current.contains(document.activeElement);
      if (e.shiftKey && (fora || document.activeElement === primeiro)) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && (fora || document.activeElement === ultimo)) {
        e.preventDefault();
        primeiro.focus();
      }
    };
    document.addEventListener('keydown', aoTecla);
    return () => document.removeEventListener('keydown', aoTecla);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
      <div
        ref={caixa}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        className="max-h-full w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 sm:rounded-2xl"
      >
        <h2 id={id} className="break-words text-xl font-bold">
          {titulo}
        </h2>
        {children}
      </div>
    </div>
  );
}
