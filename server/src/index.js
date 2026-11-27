import { criarApp } from './app.js';
import { supabase } from './supabase.js';
import { modoEntregaLigado } from './modo-entrega.js';

const porta = process.env.PORT || 3001;
criarApp({ supabase, modoEntrega: modoEntregaLigado() }).listen(porta, () => {
  console.log(`Servidor a escutar na porta ${porta}`);
});
