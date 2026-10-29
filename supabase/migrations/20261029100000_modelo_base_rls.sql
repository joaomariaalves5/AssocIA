-- AS-2: modelo base (plano, concelho, associacao, utilizador, membro) e RLS.

-- Perfis de acesso de uma associacao (ver docs/produto/perfis-permissoes.md).
create type public.perfil_acesso as enum ('direcao', 'mesa_ag', 'colaborador');

-- Estado da associacao (subscricao e periodo experimental, usados na AS-4).
create type public.estado_associacao as enum ('experimental', 'ativa', 'suspensa');

-- Plano: preco e limites. max_contas null = ilimitadas (o administrador conta nas contas).
create table public.plano (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  preco_anual numeric(8,2) not null check (preco_anual >= 0), -- euros por ano
  perfis_permitidos public.perfil_acesso[] not null check (cardinality(perfis_permitidos) >= 1),
  max_contas integer check (max_contas is null or max_contas >= 1)
);

-- Concelho: referencia para regras de licenciamento (tabelas de regras entram noutra historia).
create table public.concelho (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  distrito text not null,
  unique (nome, distrito)
);

-- Associacao: raiz do isolamento de dados.
create table public.associacao (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  nif text not null unique check (nif ~ '^[0-9]{9}$'),
  concelho_id uuid not null references public.concelho (id),
  plano_id uuid not null references public.plano (id),
  inicio_mandato date,
  fim_mandato date,
  estado public.estado_associacao not null default 'experimental',
  fim_experimental date,
  criado_em timestamptz not null default now(),
  check (fim_mandato is null or inicio_mandato is null or fim_mandato > inicio_mandato)
);

-- Utilizador: conta pessoal ligada ao Supabase Auth; pode pertencer a varias associacoes via membro.
create table public.utilizador (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null,
  email text not null unique,
  criado_em timestamptz not null default now()
);

-- Membro: ligacao utilizador-associacao com perfis, cargo (texto informativo) e opcoes.
create table public.membro (
  id uuid primary key default gen_random_uuid(),
  utilizador_id uuid not null references public.utilizador (id) on delete cascade,
  associacao_id uuid not null references public.associacao (id) on delete cascade,
  perfis public.perfil_acesso[] not null,
  cargo text, -- texto livre, nao e perfil
  admin_conta boolean not null default false,
  acesso_financas boolean not null default false,
  criado_em timestamptz not null default now(),
  unique (utilizador_id, associacao_id),
  -- Pelo menos um perfil.
  check (cardinality(perfis) >= 1),
  -- O administrador da conta gere utilizadores e subscricao: tem de ser Direcao (matriz, nota 2).
  check (not admin_conta or 'direcao' = any (perfis)),
  -- A opcao de financas existe dentro da Direcao (matriz, nota 1).
  check (not acesso_financas or 'direcao' = any (perfis))
);

create index membro_associacao_idx on public.membro (associacao_id);

-- Funcoes auxiliares security definer (search_path fixo): evitam recursao entre politicas.

-- Ids das associacoes a que o utilizador autenticado pertence.
create function public.associacoes_do_utilizador()
returns setof uuid
language sql stable security definer
set search_path = ''
as $$
  select m.associacao_id from public.membro m where m.utilizador_id = auth.uid();
$$;

-- Verdadeiro se o utilizador autenticado e administrador da conta, com perfil Direcao, nessa associacao.
create function public.e_admin_direcao(p_associacao_id uuid)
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

revoke all on function public.associacoes_do_utilizador() from public, anon;
revoke all on function public.e_admin_direcao(uuid) from public, anon;
grant execute on function public.associacoes_do_utilizador() to authenticated;
grant execute on function public.e_admin_direcao(uuid) to authenticated;

-- Privilegios: nada para anon; authenticated so o que as politicas permitem.
revoke all on public.plano, public.concelho, public.associacao, public.utilizador, public.membro from anon, authenticated;
grant select on public.plano, public.concelho, public.associacao, public.utilizador, public.membro to authenticated;
-- Plano, estado e fim da experiencia mudam so pelo servidor (service_role), nunca pelo cliente.
grant update (nome, nif, concelho_id, inicio_mandato, fim_mandato) on public.associacao to authenticated;
-- Membro: authenticated so le. A escrita em membro e feita pelo servidor (service_role),
-- que valida o plano (perfis permitidos, max_contas) e o consentimento da pessoa.
grant select, insert, update, delete on public.membro to service_role;
grant update (nome) on public.utilizador to authenticated;

alter table public.plano enable row level security;
alter table public.concelho enable row level security;
alter table public.associacao enable row level security;
alter table public.utilizador enable row level security;
alter table public.membro enable row level security;

-- Plano e concelho: dados de referencia, leitura para autenticados, sem escrita pelos clientes.
create policy plano_leitura on public.plano for select to authenticated using (true);
create policy concelho_leitura on public.concelho for select to authenticated using (true);

-- Associacao: so os membros a leem.
create policy associacao_leitura on public.associacao for select to authenticated
  using (id in (select public.associacoes_do_utilizador()));

-- Associacao: edicao so pelo administrador da conta com perfil Direcao
-- (matriz: "Gerir utilizadores e perfis; subscricao" so Direcao e so o administrador; RCBE/IPDJ/mandato so Direcao).
create policy associacao_edicao on public.associacao for update to authenticated
  using (public.e_admin_direcao(id))
  with check (public.e_admin_direcao(id));

-- Membro: leitura so entre membros da mesma associacao.
create policy membro_leitura on public.membro for select to authenticated
  using (associacao_id in (select public.associacoes_do_utilizador()));

-- Membro: sem politicas de escrita para authenticated. Gerir utilizadores e perfis
-- (so administrador da conta com Direcao, matriz nota 2) e feito pelo servidor com service_role,
-- que valida plano e consentimento antes de escrever.

-- Utilizador: le-se a si proprio e aos colegas das suas associacoes.
create policy utilizador_leitura on public.utilizador for select to authenticated
  using (
    id = auth.uid()
    or id in (
      select m.utilizador_id from public.membro m
      where m.associacao_id in (select public.associacoes_do_utilizador())
    )
  );

-- Utilizador: so atualiza a propria conta.
create policy utilizador_edicao on public.utilizador for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());
