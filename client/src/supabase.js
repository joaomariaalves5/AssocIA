import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const chave = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Sem configuração, exporta null e os ecrãs mostram "Serviço indisponível".
export const supabase = url && chave ? createClient(url, chave) : null;
