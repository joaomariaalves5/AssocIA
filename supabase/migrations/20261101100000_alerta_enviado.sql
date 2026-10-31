-- AS-11: registo dos alertas por email enviados (30, 15 e 7 dias antes do prazo de cada tarefa).
-- A chave unica (tarefa_id, utilizador_id, antecedencia_dias) garante idempotencia: o mesmo alerta nunca se envia duas vezes.
-- Leitura: Direcao e Colaborador da associacao (como tarefa_checklist). Escrita: so o servidor (service_role).

create table public.alerta_enviado (
  id uuid primary key default gen_random_uuid(),
  associacao_id uuid not null references public.associacao (id) on delete cascade,
  tarefa_id uuid not null references public.tarefa_checklist (id) on delete cascade,
  utilizador_id uuid not null references public.utilizador (id) on delete cascade,
  antecedencia_dias smallint not null check (antecedencia_dias in (30, 15, 7)),
  enviado_em timestamptz not null default now(),
  unique (tarefa_id, utilizador_id, antecedencia_dias)
);

create index alerta_enviado_tarefa_idx on public.alerta_enviado (tarefa_id);
create index alerta_enviado_associacao_idx on public.alerta_enviado (associacao_id);

revoke all on public.alerta_enviado from anon, authenticated;
grant select on public.alerta_enviado to authenticated;
grant select, insert, update, delete on public.alerta_enviado to service_role;

alter table public.alerta_enviado enable row level security;

create policy alerta_enviado_leitura on public.alerta_enviado for select to authenticated
  using (public.pode_ver_eventos(associacao_id));

-- Sem politicas de escrita para authenticated: escreve o servidor (service_role).
