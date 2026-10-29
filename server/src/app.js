import express from 'express';

export function criarApp({ supabase } = {}) {
  const app = express();
  app.use(express.json());

  app.get('/api/saude', async (_req, res) => {
    if (!supabase) {
      return res.status(503).json({
        estado: 'erro',
        mensagem: 'O serviço não está configurado corretamente.',
      });
    }
    try {
      // Verificação sem depender do modelo de dados: pede 1 utilizador ao
      // endpoint de auth (requer a chave service role).
      const { error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1 });
      if (error) throw error;
      return res.json({ estado: 'ok', supabase: 'ligado' });
    } catch {
      return res.status(503).json({
        estado: 'erro',
        mensagem: 'Não foi possível ligar à base de dados. Tente novamente mais tarde.',
      });
    }
  });

  app.use((_req, res) => {
    res.status(404).json({ estado: 'erro', mensagem: 'Recurso não encontrado.' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((_err, _req, res, _next) => {
    res.status(500).json({ estado: 'erro', mensagem: 'Ocorreu um erro inesperado. Tente novamente.' });
  });

  return app;
}
