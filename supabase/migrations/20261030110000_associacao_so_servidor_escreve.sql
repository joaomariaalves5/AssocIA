-- AS-5: a escrita em associacao passa a ser so do servidor.
-- O servidor (service_role) valida o perfil (RCBE, IPDJ e mandato: toda a Direcao) e os dados
-- (ex.: digito de controlo do NIF) antes de gravar. O cliente (authenticated) so le a sua associacao.
revoke update on public.associacao from authenticated, anon;
drop policy if exists associacao_edicao on public.associacao;

-- O update de que a API do servidor precisa para editar a associacao. O service_role e o papel de
-- confianca do servidor (no Supabase ja tem mais privilegios por omissao); este grant nao o restringe.
grant update (nome, nif, concelho_id, inicio_mandato, fim_mandato) on public.associacao to service_role;

-- Ficou sem uso: so a politica associacao_edicao (apagada acima) a usava.
drop function if exists public.e_admin_direcao(uuid);
