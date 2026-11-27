// Tarefa diária de alertas (executada pelo GitHub Actions). Sai com código 1 se houver falhas.
import { supabase } from './supabase.js';
import { criarEnviadorResend } from './email.js';
import { correrAlertas } from './alertas.js';
import { modoEntregaLigado } from './modo-entrega.js';

if (!supabase || !process.env.URL_CLIENTE) {
  console.error('Configuração em falta: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY e URL_CLIENTE.');
  process.exit(1);
}

try {
  const resumo = await correrAlertas({
    supabase,
    enviarEmail: criarEnviadorResend(),
    urlCliente: process.env.URL_CLIENTE,
    modoEntrega: modoEntregaLigado(),
  });
  console.log(`Alertas: ${resumo.enviados} enviados, ${resumo.ignorados} ignorados, ${resumo.falhas} falhas, ${resumo.reservasPorLimpar} reservas por limpar.`);
  process.exit(resumo.falhas > 0 || resumo.reservasPorLimpar > 0 ? 1 : 0);
} catch {
  console.error('A tarefa de alertas falhou.');
  process.exit(1);
}
