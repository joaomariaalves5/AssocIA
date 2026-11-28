-- AS-25: convocatorias da Assembleia Geral (rascunhos) e antecedencia exigida pelos estatutos.
-- Leitura: Direcao e Mesa da AG; o Colaborador nao ve.
-- Escrita: so o servidor (service_role), que valida o perfil (Direcao e Mesa da AG criam e editam).

-- Antecedencia minima, em dias, com que a convocatoria tem de ser enviada antes da AG.
-- A leitura segue a politica de associacao (todos os membros); a escrita e so do servidor.
alter table public.associacao
  add column antecedencia_convocatoria_dias smallint not null default 8
    constraint associacao_antecedencia_convocatoria_valida check (antecedencia_convocatoria_dias between 1 and 60);

grant update (antecedencia_convocatoria_dias) on public.associacao to service_role;

-- Verdadeiro se a lista tem uma so dimensao, 1 a 30 pontos, e cada ponto nao e nulo nem vazio
-- e tem no maximo 300 caracteres. Existe porque um check nao aceita subconsultas.
create function public.ordem_trabalhos_valida(p_pontos text[])
returns boolean
language sql immutable
set search_path = ''
as $$
  select coalesce(
    array_ndims(p_pontos) = 1
    and cardinality(p_pontos) between 1 and 30
    and not exists (
      select 1 from unnest(p_pontos) as t (ponto)
      where t.ponto is null
        or btrim(t.ponto, E' \t\r\n') = ''
        or char_length(t.ponto) > 300
    ),
    false
  );
$$;

-- O check corre com os privilegios de quem escreve: so o servidor.
revoke all on function public.ordem_trabalhos_valida(text[]) from public, anon, authenticated;
grant execute on function public.ordem_trabalhos_valida(text[]) to service_role;

-- Verdadeiro se o utilizador autenticado e Direcao ou Mesa da AG na associacao.
create function public.pode_ver_convocatoria(p_associacao_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.membro m
    where m.utilizador_id = auth.uid()
      and m.associacao_id = p_associacao_id
      and (
        'direcao'::public.perfil_acesso = any (m.perfis)
        or 'mesa_ag'::public.perfil_acesso = any (m.perfis)
      )
  );
$$;

revoke all on function public.pode_ver_convocatoria(uuid) from public, anon;
grant execute on function public.pode_ver_convocatoria(uuid) to authenticated;

create table public.convocatoria (
  id uuid primary key default gen_random_uuid(),
  associacao_id uuid not null references public.associacao (id) on delete cascade,
  orgao text not null default 'assembleia_geral'
    constraint convocatoria_orgao_valido check (orgao = 'assembleia_geral'),
  data date not null,
  hora time not null,
  local text not null
    constraint convocatoria_local_valido
      check (btrim(local, E' \t\r\n') <> '' and char_length(local) <= 200),
  ordem_trabalhos text[] not null
    constraint convocatoria_ordem_trabalhos_valida check (public.ordem_trabalhos_valida(ordem_trabalhos)),
  estado text not null default 'rascunho'
    constraint convocatoria_estado_valido check (estado = 'rascunho'),
  -- Quem criou e com que perfil. Editar nao muda estes campos.
  criado_por uuid not null references public.utilizador (id),
  criado_perfil public.perfil_acesso not null
    constraint convocatoria_criado_perfil_valido check (criado_perfil in ('direcao', 'mesa_ag')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint convocatoria_id_associacao_uniq unique (id, associacao_id)
);

create index convocatoria_associacao_idx on public.convocatoria (associacao_id, data);

create trigger convocatoria_atualizado_em before update on public.convocatoria
  for each row execute function public.definir_atualizado_em();

revoke all on public.convocatoria from anon, authenticated;
grant select on public.convocatoria to authenticated;
grant select, insert, update, delete on public.convocatoria to service_role;

alter table public.convocatoria enable row level security;

create policy convocatoria_leitura on public.convocatoria for select to authenticated
  using (public.pode_ver_convocatoria(associacao_id));

-- Sem politicas de escrita para authenticated: escreve o servidor (service_role).
