import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { apiFetch, ErroApi, NaoAutorizado } from '../api.js';
import { SERVICO_INDISPONIVEL } from './mensagens.js';

const PainelContext = createContext(null);

// Dados de GET /api/painel (associação, utilizador, perfis, tipo de painel e menu).
export function PainelProvider({ children }) {
  const [estado, setEstado] = useState({ dados: null, estado: 'a_carregar', erro: '' });
  const pedido = useRef(0);

  const carregar = useCallback(async () => {
    const numero = (pedido.current += 1);
    setEstado({ dados: null, estado: 'a_carregar', erro: '' });
    try {
      const resposta = await apiFetch('/api/painel');
      const dados = await resposta.json().catch(() => ({}));
      if (numero !== pedido.current) return;
      setEstado({
        dados: { ...dados, menu: dados.menu ?? [], perfis: dados.perfis ?? [] },
        estado: 'ok',
        erro: '',
      });
    } catch (erro) {
      if (numero !== pedido.current || erro instanceof NaoAutorizado) return;
      const mensagem = erro instanceof ErroApi ? erro.message : SERVICO_INDISPONIVEL;
      setEstado({ dados: null, estado: 'erro', erro: mensagem });
    }
  }, []);

  useEffect(() => {
    carregar();
    return () => {
      pedido.current += 1;
    };
  }, [carregar]);

  const valor = useMemo(() => ({ ...estado, recarregar: carregar }), [estado, carregar]);
  return <PainelContext.Provider value={valor}>{children}</PainelContext.Provider>;
}

export function usePainel() {
  const contexto = useContext(PainelContext);
  if (!contexto) throw new Error('usePainel tem de ser usado dentro de PainelProvider');
  return contexto;
}
