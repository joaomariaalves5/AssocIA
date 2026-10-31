-- AS-8: eventos e tarefas da checklist de licenciamento.
-- Isolamento por associacao (RLS). Leitura: membros com perfil Direcao ou Colaborador
-- (matriz: a Mesa da AG nao acede a eventos). Escrita: so o servidor (service_role), que valida o perfil
-- (criar eventos: Direcao; editar eventos e tratar tarefas: Direcao e Colaborador) e gera as tarefas pelo motor.

-- Verdadeiro se o utilizador autenticado pertence a associacao com perfil Direcao ou Colaborador.
create function public.pode_ver_eventos(p_associacao_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.membro m
    where m.utilizador_id = auth.uid()
      and m.associacao_id = p_associacao_id
      and m.perfis && array['direcao', 'colaborador']::public.perfil_acesso[]
  );
$$;

revoke all on function public.pode_ver_eventos(uuid) from public, anon;
grant execute on function public.pode_ver_eventos(uuid) to authenticated;

-- Atualiza atualizado_em em cada update.
create function public.definir_atualizado_em()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

create table public.evento (
  id uuid primary key default gen_random_uuid(),
  associacao_id uuid not null references public.associacao (id) on delete cascade,
  tipo text not null
    check (tipo in ('festa_baile_musica', 'concerto', 'feira', 'atividade_desportiva', 'outro')),
  nome text not null check (btrim(nome) <> ''),
  local text not null check (btrim(local) <> ''),
  concelho_id uuid not null references public.concelho (id),
  inicio date not null,
  fim date not null,
  -- A hora de fim pode ser no dia seguinte (ex.: 22h a 4h): nao se valida hora_fim > hora_inicio.
  hora_inicio time,
  hora_fim time,
  lotacao integer check (lotacao is null or lotacao > 0),
  inclui jsonb not null
    default '{"musica_gravada": false, "musica_ao_vivo": false, "venda_bebidas": false, "espaco_municipal": false}'::jsonb
    check (jsonb_typeof(inclui) = 'object'),
  criado_por uuid references public.utilizador (id),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (fim >= inicio),
  unique (id, associacao_id)
);

create index evento_associacao_idx on public.evento (associacao_id);
create index evento_inicio_idx on public.evento (associacao_id, inicio);

create trigger evento_atualizado_em before update on public.evento
  for each row execute function public.definir_atualizado_em();

-- Tarefa da checklist: copia dos campos gerados pelo motor (rasto), mais o estado de tratamento (AS-10).
create table public.tarefa_checklist (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null,
  -- Desnormalizado para a RLS; o fk composto garante que coincide com o do evento.
  associacao_id uuid not null,
  regra_id uuid not null references public.regra_licenciamento (id),
  entidade text,
  tarefa text not null,
  prazo date,
  fonte text,
  data_verificacao date,
  a_verificar boolean not null default true,
  quem_perguntar text,
  estado_enquadramento text check (estado_enquadramento in ('confirmado', 'a_confirmar')),
  observacoes text,
  ordem integer not null default 0,
  tratada boolean not null default false,
  tratada_por uuid references public.utilizador (id),
  tratada_perfil public.perfil_acesso,
  tratada_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (evento_id, regra_id),
  foreign key (evento_id, associacao_id) references public.evento (id, associacao_id) on delete cascade
);

create index tarefa_checklist_associacao_idx on public.tarefa_checklist (associacao_id);
create index tarefa_checklist_evento_idx on public.tarefa_checklist (evento_id);

revoke all on public.evento, public.tarefa_checklist from anon, authenticated;
grant select on public.evento, public.tarefa_checklist to authenticated;
grant select, insert, update, delete on public.evento, public.tarefa_checklist to service_role;

alter table public.evento enable row level security;
alter table public.tarefa_checklist enable row level security;

create policy evento_leitura on public.evento for select to authenticated
  using (public.pode_ver_eventos(associacao_id));

create policy tarefa_checklist_leitura on public.tarefa_checklist for select to authenticated
  using (public.pode_ver_eventos(associacao_id));

-- Sem politicas de escrita para authenticated: escreve o servidor (service_role).
