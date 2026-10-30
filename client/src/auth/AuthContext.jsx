import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabase.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [sessao, setSessao] = useState(null);
  const [aCarregar, setACarregar] = useState(Boolean(supabase));
  const [emRecuperacao, setEmRecuperacao] = useState(false);

  useEffect(() => {
    if (!supabase) return undefined;
    let ativo = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!ativo) return;
        setSessao(data?.session ?? null);
        setACarregar(false);
      })
      .catch(() => {
        if (!ativo) return;
        setSessao(null);
        setACarregar(false);
      });
    const { data } = supabase.auth.onAuthStateChange((evento, novaSessao) => {
      if (!ativo) return;
      if (evento === 'PASSWORD_RECOVERY') setEmRecuperacao(true);
      if (evento === 'SIGNED_OUT') setEmRecuperacao(false);
      setSessao(novaSessao ?? null);
      setACarregar(false);
    });
    return () => {
      ativo = false;
      data?.subscription?.unsubscribe();
    };
  }, []);

  const sair = useCallback(async () => {
    if (!supabase) return;
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // falha de rede: o estado local é limpo na mesma
    } finally {
      setSessao(null);
      setEmRecuperacao(false);
    }
  }, []);

  const terminarRecuperacao = useCallback(() => setEmRecuperacao(false), []);

  const valor = useMemo(
    () => ({
      sessao,
      aCarregar,
      emRecuperacao,
      terminarRecuperacao,
      sair,
      disponivel: Boolean(supabase),
    }),
    [sessao, aCarregar, emRecuperacao, terminarRecuperacao, sair],
  );
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error('useAuth tem de ser usado dentro de AuthProvider');
  return contexto;
}
