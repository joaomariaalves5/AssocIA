// Tarefa diária de alertas (executada pelo GitHub Actions). Sai com código 1 se houver falhas.
import { supabase } from './supabase.js';
import { criarEnviadorResend } from './email.js';
import { correrAlertas } from './alertas.js';
import { modoEntregaLigado } from './modo-entrega.js';
import { descreverErro, verificarConfiguracao } from './diagnostico.js';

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
    registarErro: (contexto, erro) => console.error(`${contexto}: ${descreverErro(erro)}`),
  });
  console.log(`Alertas: ${resumo.enviados} enviados, ${resumo.ignorados} ignorados, ${resumo.falhas} falhas, ${resumo.reservasPorLimpar} reservas por limpar.`);
  if (resumo.falhas > 0) for (const aviso of verificarConfiguracao()) console.error(`Aviso: ${aviso}`);
  process.exit(resumo.falhas > 0 || resumo.reservasPorLimpar > 0 ? 1 : 0);
} catch (erro) {
  console.error('A tarefa de alertas falhou.');
  console.error(`Motivo: ${descreverErro(erro)}`);
  for (const aviso of verificarConfiguracao()) console.error(`Aviso: ${aviso}`);
  process.exit(1);
}
