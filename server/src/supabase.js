import { createClient } from '@supabase/supabase-js';

// Cliente do servidor (service role). Devolve null se faltar configuração.
export function criarClienteSupabase(env = process.env) {
  const url = env.SUPABASE_URL;
  const chave = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) return null;
  return createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
}

export const supabase = criarClienteSupabase();
