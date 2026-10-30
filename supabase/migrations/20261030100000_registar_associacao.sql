-- AS-4: registar a associacao e o primeiro membro numa so transacao.

-- Regra: quem regista fica como administrador da conta com perfil Direcao (com acesso a financas),
-- e a associacao entra em periodo experimental ate hoje (hora de Lisboa) + 1 mes.
-- Uma associacao por utilizador no MVP. O advisory lock por utilizador impede dois registos em simultaneo.
-- Erros de dados (NIF repetido 23505, concelho/plano/utilizador inexistente 23503) passam como vem.
-- Erros de regra: P0001 com message 'ja_tem_associacao' ou 'nome_invalido'.
-- Chamada so pelo servidor (service_role), via supabase.rpc.
create function public.registar_associacao(
  p_utilizador uuid,
  p_nome text,
  p_nif text,
  p_concelho_id uuid,
  p_plano_id uuid,
  p_inicio_mandato date,
  p_fim_mandato date
)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_nome text := trim(p_nome);
  v_associacao_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_utilizador::text, 0));

  if exists (select 1 from public.membro m where m.utilizador_id = p_utilizador) then
    raise exception 'ja_tem_associacao' using errcode = 'P0001';
  end if;

  if coalesce(v_nome, '') = '' then
    raise exception 'nome_invalido' using errcode = 'P0001';
  end if;

  insert into public.associacao (
    nome, nif, concelho_id, plano_id, inicio_mandato, fim_mandato, estado, fim_experimental
  )
  values (
    v_nome, p_nif, p_concelho_id, p_plano_id, p_inicio_mandato, p_fim_mandato, 'experimental',
    ((now() at time zone 'Europe/Lisbon')::date + interval '1 month')::date
  )
  returning id into v_associacao_id;

  insert into public.membro (utilizador_id, associacao_id, perfis, admin_conta, acesso_financas, cargo)
  values (p_utilizador, v_associacao_id, array['direcao']::public.perfil_acesso[], true, true, null);

  return v_associacao_id;
end;
$$;

revoke all on function public.registar_associacao(uuid, text, text, uuid, uuid, date, date)
  from public, anon, authenticated;
grant execute on function public.registar_associacao(uuid, text, text, uuid, uuid, date, date)
  to service_role;

-- O servidor (service_role) so le estas tabelas nas rotas da API. A criacao da associacao
-- e do membro e feita dentro da funcao security definer, por isso nao precisa de insert.
grant select on public.associacao, public.plano, public.concelho, public.utilizador, public.membro to service_role;
