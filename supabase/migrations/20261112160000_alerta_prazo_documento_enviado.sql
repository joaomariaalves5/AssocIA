-- AS-17: registo dos alertas por email enviados (30, 15 e 7 dias antes) dos prazos confirmados de documentos.
-- A chave unica (prazo_documento_id, utilizador_id, antecedencia_dias) garante idempotencia: o mesmo alerta nunca se envia duas vezes.
-- Leitura: mesmas regras de alerta_enviado (pode_ver_eventos). Escrita: so o servidor (service_role).

create table public.alerta_prazo_documento_enviado (
  id uuid primary key default gen_random_uuid(),
  associacao_id uuid not null references public.associacao (id) on delete cascade,
  prazo_documento_id uuid not null references public.prazo_documento (id) on delete cascade,
  utilizador_id uuid not null references public.utilizador (id) on delete cascade,
  antecedencia_dias smallint not null check (antecedencia_dias in (30, 15, 7)),
  criado_em timestamptz not null default now(),
  unique (prazo_documento_id, utilizador_id, antecedencia_dias)
);

create index alerta_prazo_documento_enviado_prazo_idx on public.alerta_prazo_documento_enviado (prazo_documento_id);
create index alerta_prazo_documento_enviado_associacao_idx on public.alerta_prazo_documento_enviado (associacao_id);

revoke all on public.alerta_prazo_documento_enviado from anon, authenticated;
grant select on public.alerta_prazo_documento_enviado to authenticated;
grant select, insert, update, delete on public.alerta_prazo_documento_enviado to service_role;

alter table public.alerta_prazo_documento_enviado enable row level security;

create policy alerta_prazo_documento_enviado_leitura on public.alerta_prazo_documento_enviado
  for select to authenticated
  using (public.pode_ver_eventos(associacao_id));

-- Sem politicas de escrita para authenticated: escreve o servidor (service_role).
