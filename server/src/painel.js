import { Router } from 'express';
import { exigirMembro, exigirPerfil } from './permissoes.js';
import { menuDosPerfis, perfilPrincipal, perfisDetalhe, painelTitulo } from './menus.js';

export function criarRotasPainel(supabase) {
  const router = Router();
  const membro = exigirMembro(supabase);

  router.get('/painel', membro, async (req, res, next) => {
    try {
      const { id, email, metadados } = req.utilizador;
      const { data, error } = await supabase.from('utilizador').select('nome').eq('id', id).maybeSingle();
      if (error) throw error;
      const nomeMeta = typeof metadados?.nome === 'string' ? metadados.nome.trim() : '';
      const nome = data?.nome || nomeMeta || String(email ?? '').split('@')[0];
      const { perfis, associacao } = req.membro;
      return res.json({
        associacao,
        utilizador: { id, nome, email },
        perfis,
        perfis_detalhe: perfisDetalhe(perfis),
        painel: perfilPrincipal(perfis),
        painel_titulo: painelTitulo(perfis),
        menu: menuDosPerfis(perfis),
      });
    } catch (e) {
      return next(e);
    }
  });

  router.get('/membros', membro, exigirPerfil('direcao'), async (req, res, next) => {
    try {
      // O service role ignora o RLS: filtrar sempre pela associação do pedido.
      const { data, error } = await supabase
        .from('membro')
        .select('utilizador_id, perfis, cargo, admin_conta, acesso_financas, utilizador:utilizador_id(nome, email)')
        .eq('associacao_id', req.membro.associacaoId);
      if (error) throw error;
      const membros = (Array.isArray(data) ? data : [])
        .map((m) => {
          const u = Array.isArray(m.utilizador) ? m.utilizador[0] : m.utilizador;
          return {
            utilizador_id: m.utilizador_id,
            nome: u?.nome ?? '',
            email: u?.email ?? '',
            perfis: m.perfis ?? [],
            cargo: m.cargo ?? null,
            admin_conta: Boolean(m.admin_conta),
            acesso_financas: Boolean(m.acesso_financas),
          };
        })
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
      return res.json({ membros });
    } catch (e) {
      return next(e);
    }
  });

  return router;
}
