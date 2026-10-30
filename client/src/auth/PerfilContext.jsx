import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { apiFetch, definirAssociacaoAtiva, ErroApi, NaoAutorizado } from '../api.js';
import { SERVICO_INDISPONIVEL } from './mensagens.js';
import { useAuth } from './AuthContext.jsx';

const PerfilContext = createContext(null);

// Dados de GET /api/eu (nome, email, associações). Só carrega com sessão.
export function PerfilProvider({ children }) {
  const { sessao } = useAuth();
  const idUtilizador = sessao?.user?.id ?? null;
  const [dados, setDados] = useState({ eu: null, estado: 'a_carregar', erro: '', dono: null });
  const pedido = useRef(0);

  const carregar = useCallback(async ({ silencioso = false } = {}) => {
    const numero = (pedido.current += 1);
    if (!silencioso) definirAssociacaoAtiva(null);
    if (!silencioso) setDados({ eu: null, estado: 'a_carregar', erro: '', dono: idUtilizador });
    try {
      const resposta = await apiFetch('/api/eu');
      const eu = await resposta.json().catch(() => ({}));
      if (numero !== pedido.current) return;
      definirAssociacaoAtiva(eu.associacoes?.[0]?.id);
      setDados({ eu: { ...eu, associacoes: eu.associacoes ?? [] }, estado: 'ok', erro: '', dono: idUtilizador });
    } catch (erro) {
      // NaoAutorizado: a sessão já foi terminada e as rotas redirecionam para /entrar.
      if (numero !== pedido.current || erro instanceof NaoAutorizado) return;
      const mensagem = erro instanceof ErroApi ? erro.message : SERVICO_INDISPONIVEL;
      setDados((antes) => ({ ...antes, estado: 'erro', erro: mensagem }));
    }
  }, [idUtilizador]);

  useEffect(() => {
    if (!idUtilizador) {
      pedido.current += 1;
      definirAssociacaoAtiva(null);
      return undefined;
    }
    carregar();
    return () => {
      pedido.current += 1;
    };
  }, [idUtilizador, carregar]);

  const valor = useMemo(
    () => ({
      // Dados de outro utilizador (sessão anterior) contam como a carregar.
      ...(dados.dono === idUtilizador ? dados : { eu: null, estado: 'a_carregar', erro: '' }),
      recarregar: () => carregar(),
      atualizar: () => carregar({ silencioso: true }),
    }),
    [dados, idUtilizador, carregar],
  );
  return <PerfilContext.Provider value={valor}>{children}</PerfilContext.Provider>;
}

export function usePerfil() {
  const contexto = useContext(PerfilContext);
  if (!contexto) throw new Error('usePerfil tem de ser usado dentro de PerfilProvider');
  return contexto;
}
