-- AS-6: convites para utilizadores entrarem numa associacao com perfis atribuidos.

-- Convite: guarda so o hash do token (o token em claro vai apenas no email). Escrita so pelo servidor.
create table public.convite (
  id uuid primary key default gen_random_uuid(),
  associacao_id uuid not null references public.associacao (id) on delete cascade,
  email text not null check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  perfis public.perfil_acesso[] not null
    check (cardinality(perfis) >= 1 and perfis <@ array['direcao', 'mesa_ag', 'colaborador']::public.perfil_acesso[]),
  token_hash text not null unique,
  estado text not null default 'pendente' check (estado in ('pendente', 'aceite', 'cancelado')),
  expira_em timestamptz not null,
  convidado_por uuid not null references public.utilizador (id),
  criado_em timestamptz not null default now(),
  aceite_em timestamptz,
  aceite_por uuid references public.utilizador (id),
  check ((estado = 'aceite') = (aceite_em is not null and aceite_por is not null))
);

create index convite_associacao_idx on public.convite (associacao_id);

-- Um so convite pendente por associacao e email.
create unique index convite_pendente_unico on public.convite (associacao_id, email) where estado = 'pendente';

revoke all on public.convite from anon, authenticated;
grant select on public.convite to authenticated;
grant select, insert, update on public.convite to service_role;

alter table public.convite enable row level security;

-- Leitura: so o administrador da conta (Direcao) da propria associacao (matriz: gerir utilizadores e perfis).
-- Sem politicas de escrita: o servidor (service_role) valida plano e perfis antes de escrever.
create function public.e_admin_conta(p_associacao_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.membro m
    where m.utilizador_id = auth.uid()
      and m.associacao_id = p_associacao_id
      and m.admin_conta
      and 'direcao' = any (m.perfis)
  );
$$;

revoke all on function public.e_admin_conta(uuid) from public, anon;
grant execute on function public.e_admin_conta(uuid) to authenticated;

create policy convite_leitura on public.convite for select to authenticated
  using (public.e_admin_conta(associacao_id));

-- Aceitar convite, de forma atomica. Chamada so pelo servidor (service_role), via supabase.rpc.
-- Erros de regra: P0001 com message 'convite_inexistente', 'convite_nao_pendente' (usado ou cancelado),
-- 'convite_expirado', 'email_diferente', 'ja_e_membro'. A validacao do plano fica na API.
-- Devolve o id do membro criado.
create function public.aceitar_convite(p_token_hash text, p_utilizador_id uuid)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_convite public.convite%rowtype;
  v_email text;
  v_membro_id uuid;
begin
  select * into v_convite from public.convite c where c.token_hash = p_token_hash for update;
  if not found then
    raise exception 'convite_inexistente' using errcode = 'P0001';
  end if;

  if v_convite.estado <> 'pendente' then
    raise exception 'convite_nao_pendente' using errcode = 'P0001';
  end if;

  if v_convite.expira_em <= now() then
    raise exception 'convite_expirado' using errcode = 'P0001';
  end if;

  select lower(u.email) into v_email from public.utilizador u where u.id = p_utilizador_id;
  if v_email is null or v_email <> v_convite.email then
    raise exception 'email_diferente' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.membro m
    where m.utilizador_id = p_utilizador_id and m.associacao_id = v_convite.associacao_id
  ) then
    raise exception 'ja_e_membro' using errcode = 'P0001';
  end if;

  insert into public.membro (utilizador_id, associacao_id, perfis, admin_conta, acesso_financas)
  values (p_utilizador_id, v_convite.associacao_id, v_convite.perfis, false, false)
  returning id into v_membro_id;

  update public.convite
  set estado = 'aceite', aceite_em = now(), aceite_por = p_utilizador_id
  where id = v_convite.id;

  return v_membro_id;
end;
$$;

revoke all on function public.aceitar_convite(text, uuid) from public, anon, authenticated;
grant execute on function public.aceitar_convite(text, uuid) to service_role;
