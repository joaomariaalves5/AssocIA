import { criarApp } from './app.js';
import { supabase } from './supabase.js';

const porta = process.env.PORT || 3001;
criarApp({ supabase }).listen(porta, () => {
  console.log(`Servidor a escutar na porta ${porta}`);
});
