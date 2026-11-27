-- AS-22: prazos inseridos a mao e registo dos alertas por email enviados desses prazos.
-- Leitura: a Direcao ve as duas areas (AG e legal); a Mesa da AG so a area AG; o Colaborador nao ve.
-- Escrita: so o servidor (service_role), que valida o perfil
-- (criar, editar e apagar: Direcao nas duas areas; Mesa da AG so na area AG).

-- Verdadeiro se o utilizador autenticado pode ver um prazo manual dessa area na associacao.
create function public.pode_ver_prazo_manual(p_associacao_id uuid, p_area text)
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
        or (p_area = 'ag' and 'mesa_ag'::public.perfil_acesso = any (m.perfis))
      )
  );
$$;

revoke all on function public.pode_ver_prazo_manual(uuid, text) from public, anon;
grant execute on function public.pode_ver_prazo_manual(uuid, text) to authenticated;

create table public.prazo_manual (
  id uuid primary key default gen_random_uuid(),
  associacao_id uuid not null references public.associacao (id) on delete cascade,
  descricao text not null
    constraint prazo_manual_descricao_valida check (btrim(descricao) <> '' and char_length(descricao) <= 200),
  data date not null,
  area text not null constraint prazo_manual_area_valida check (area in ('ag', 'legal')),
  -- Quem criou e com que perfil. Editar nao muda estes campos: a Direcao pode mudar a area
  -- de um prazo criado pela Mesa da AG, por isso nao ha restricao entre criado_perfil e area.
  criado_por uuid not null references public.utilizador (id),
  criado_perfil public.perfil_acesso not null
    constraint prazo_manual_criado_perfil_valido check (criado_perfil in ('direcao', 'mesa_ag')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint prazo_manual_id_associacao_uniq unique (id, associacao_id)
);

create index prazo_manual_associacao_idx on public.prazo_manual (associacao_id, data);
-- A tarefa diaria procura por data em todas as associacoes.
create index prazo_manual_data_idx on public.prazo_manual (data);

create trigger prazo_manual_atualizado_em before update on public.prazo_manual
  for each row execute function public.definir_atualizado_em();

revoke all on public.prazo_manual from anon, authenticated;
grant select on public.prazo_manual to authenticated;
grant select, insert, update, delete on public.prazo_manual to service_role;

alter table public.prazo_manual enable row level security;

create policy prazo_manual_leitura on public.prazo_manual for select to authenticated
  using (public.pode_ver_prazo_manual(associacao_id, area));

-- Sem politicas de escrita para authenticated: escreve o servidor (service_role).

-- Registo dos alertas enviados (30, 15 e 7 dias antes). data_prazo e a data do prazo no momento
-- do alerta e entra na chave unica: o mesmo alerta nunca se repete para a mesma data, mas se a
-- data do prazo mudar os alertas voltam a ser enviados para a nova data.
create table public.alerta_prazo_manual_enviado (
  id uuid primary key default gen_random_uuid(),
  associacao_id uuid not null references public.associacao (id) on delete cascade,
  prazo_manual_id uuid not null,
  utilizador_id uuid not null references public.utilizador (id) on delete cascade,
  antecedencia_dias smallint not null
    constraint alerta_prazo_manual_enviado_antecedencia_valida check (antecedencia_dias in (30, 15, 7)),
  data_prazo date not null,
  criado_em timestamptz not null default now(),
  constraint alerta_prazo_manual_enviado_uniq
    unique (prazo_manual_id, utilizador_id, antecedencia_dias, data_prazo),
  constraint alerta_prazo_manual_enviado_prazo_associacao_fk
    foreign key (prazo_manual_id, associacao_id)
    references public.prazo_manual (id, associacao_id) on delete cascade
);

create index alerta_prazo_manual_enviado_associacao_idx on public.alerta_prazo_manual_enviado (associacao_id);

revoke all on public.alerta_prazo_manual_enviado from anon, authenticated;
grant select on public.alerta_prazo_manual_enviado to authenticated;
grant select, insert, update, delete on public.alerta_prazo_manual_enviado to service_role;

alter table public.alerta_prazo_manual_enviado enable row level security;

-- Ve o registo quem ve o prazo (a subconsulta aplica a politica de prazo_manual).
create policy alerta_prazo_manual_enviado_leitura on public.alerta_prazo_manual_enviado
  for select to authenticated
  using (
    exists (
      select 1 from public.prazo_manual p
      where p.id = alerta_prazo_manual_enviado.prazo_manual_id
        and p.associacao_id = alerta_prazo_manual_enviado.associacao_id
    )
  );

-- Sem politicas de escrita para authenticated: escreve o servidor (service_role).
