-- AS-18: socios e pagamentos de quota.
-- Leitura: todos os perfis da associacao (Direcao, Mesa da AG e Colaborador). A opcao da associacao
-- "Colaboradores podem ver os socios" ainda nao existe; vale o valor por omissao (ligada).
-- Escrita: so o servidor (service_role), que valida perfil Direcao (e acesso a financas nos pagamentos).
-- Um socio nunca se apaga: passa a inativo.

-- Verdadeiro se o utilizador autenticado pertence a associacao com qualquer perfil.
create function public.pode_ver_socios(p_associacao_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.membro m
    where m.utilizador_id = auth.uid()
      and m.associacao_id = p_associacao_id
  );
$$;

revoke all on function public.pode_ver_socios(uuid) from public, anon;
grant execute on function public.pode_ver_socios(uuid) to authenticated;

create type public.estado_socio as enum ('ativo', 'inativo');

create table public.socio (
  id uuid primary key default gen_random_uuid(),
  associacao_id uuid not null references public.associacao (id) on delete cascade,
  numero integer not null check (numero > 0),
  nome text not null check (btrim(nome) <> ''),
  email text,
  telemovel text,
  data_entrada date not null default current_date,
  estado public.estado_socio not null default 'ativo',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (associacao_id, numero),
  -- Permite a chave composta de pagamento_quota (o pagamento tem de ser da mesma associacao do socio).
  unique (id, associacao_id)
);

create index socio_associacao_nome_idx on public.socio (associacao_id, nome);

create trigger socio_atualizado_em before update on public.socio
  for each row execute function public.definir_atualizado_em();

-- Quota paga por um socio num mandato. O mandato identifica-se pela data de inicio.
create table public.pagamento_quota (
  id uuid primary key default gen_random_uuid(),
  associacao_id uuid not null references public.associacao (id) on delete cascade,
  socio_id uuid not null,
  inicio_mandato date not null,
  valor numeric(10, 2) not null check (valor > 0), -- em euros
  data_pagamento date not null,
  registado_por uuid references public.utilizador (id),
  registado_em timestamptz not null default now(),
  foreign key (socio_id, associacao_id) references public.socio (id, associacao_id) on delete cascade,
  -- No maximo um pagamento por socio e mandato.
  unique (socio_id, inicio_mandato)
);

create index pagamento_quota_associacao_idx on public.pagamento_quota (associacao_id, inicio_mandato);

revoke all on public.socio, public.pagamento_quota from anon, authenticated;
grant select on public.socio, public.pagamento_quota to authenticated;
grant select, insert, update, delete on public.socio, public.pagamento_quota to service_role;

alter table public.socio enable row level security;
alter table public.pagamento_quota enable row level security;

create policy socio_leitura on public.socio for select to authenticated
  using (public.pode_ver_socios(associacao_id));

create policy pagamento_quota_leitura on public.pagamento_quota for select to authenticated
  using (public.pode_ver_socios(associacao_id));

-- Sem politicas de escrita para authenticated: escreve o servidor (service_role).

-- Socios com direito a voto: ativos e com a quota do mandato atual da associacao paga.
-- security_invoker: aplica a RLS de quem consulta.
create view public.socio_com_voto with (security_invoker = true) as
select s.*
from public.socio s
join public.associacao a on a.id = s.associacao_id
where s.estado = 'ativo'
  and exists (
    select 1 from public.pagamento_quota p
    where p.socio_id = s.id and p.inicio_mandato = a.inicio_mandato
  );

revoke all on public.socio_com_voto from anon, authenticated;
grant select on public.socio_com_voto to authenticated;
grant select on public.socio_com_voto to service_role;
