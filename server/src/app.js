import express from 'express';
import { exigirSessao } from './auth.js';
import { criarRotasPainel } from './painel.js';
import { criarRotasCalendario } from './calendario.js';
import { criarRotasConvites, criarRotasConvitesPublicas } from './convites.js';
import { criarRotasEventos } from './eventos.js';
import { criarRotasSocios } from './socios.js';
import { criarRotasQuotas } from './quotas.js';
import { criarRotasPrazos } from './prazos.js';
import { criarRotasConvocatorias } from './convocatorias.js';
import { criarRotasDocumentos } from './documentos.js';
import { criarEnviadorResend } from './email.js';
import { associacoesDoUtilizador, criarRotasAssociacoes } from './associacoes.js';

export function criarApp({
  supabase,
  enviarEmail = criarEnviadorResend(),
  urlCliente = () => process.env.URL_CLIENTE,
  hoje,
  lerDocumento,
  gemini,
  modoEntrega = false,
} = {}) {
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

  // Consulta pública de um convite pelo token (ecrã A9, antes de entrar ou criar conta).
  app.use('/api', criarRotasConvitesPublicas(supabase));

  // Tudo o que vier a seguir em /api exige sessão (protegido por defeito).
  app.use('/api', exigirSessao(supabase));

  app.get('/api/eu', async (req, res, next) => {
    try {
      const { id, email, metadados } = req.utilizador;
      const { data, error } = await supabase
        .from('utilizador')
        .select('nome')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      const nomeMeta = typeof metadados.nome === 'string' ? metadados.nome.trim() : '';
      const nome = data?.nome || nomeMeta || String(email ?? '').split('@')[0];
      const associacoes = await associacoesDoUtilizador(supabase, id);
      return res.json({ id, email, nome, associacoes });
    } catch (e) {
      return next(e);
    }
  });

  app.use('/api', criarRotasAssociacoes(supabase));
  app.use('/api', criarRotasPainel(supabase, { modoEntrega, ...(hoje ? { hoje } : {}) }));
  app.use('/api', criarRotasCalendario(supabase, { modoEntrega, ...(hoje ? { hoje } : {}) }));
  app.use('/api', criarRotasConvites(supabase, { enviarEmail, urlCliente }));

  app.use('/api/eventos', criarRotasEventos(supabase));
  app.use('/api/socios', criarRotasSocios(supabase));
  app.use('/api/quotas', criarRotasQuotas(supabase, { enviarEmail, modoEntrega, ...(hoje ? { hoje } : {}) }));
  app.use('/api/prazos', criarRotasPrazos(supabase));
  app.use('/api/convocatorias', criarRotasConvocatorias(supabase));
  // Em modo de entrega, Documentos não existe: o pedido cai no 404 genérico (já depois da sessão).
  if (!modoEntrega) {
    app.use('/api/documentos', criarRotasDocumentos(supabase, { lerDocumento, gemini, ...(hoje ? { hoje } : {}) }));
  }

  app.use((_req, res) => {
    res.status(404).json({ estado: 'erro', mensagem: 'Recurso não encontrado.' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    // JSON mal formado ou corpo demasiado grande (body-parser).
    if (err?.type === 'entity.parse.failed' || err?.type === 'entity.too.large') {
      return res.status(400).json({ estado: 'erro', mensagem: 'Pedido inválido.' });
    }
    return res.status(500).json({ estado: 'erro', mensagem: 'Ocorreu um erro inesperado. Tente novamente.' });
  });

  return app;
}
