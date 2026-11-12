-- AS-20: registo dos lembretes de quota em atraso enviados aos socios.
-- Leitura: membros da associacao (como pagamento_quota). Escrita: so o servidor (service_role),
-- que valida o perfil Direcao e o acesso a financas antes de enviar e registar.

create table public.lembrete_quota (
  id uuid primary key default gen_random_uuid(),
  associacao_id uuid not null references public.associacao (id) on delete cascade,
  socio_id uuid not null,
  inicio_mandato date not null,
  enviado_por uuid not null references public.utilizador (id),
  enviado_em timestamptz not null default now(),
  -- O lembrete tem de ser de um socio da mesma associacao.
  foreign key (socio_id, associacao_id) references public.socio (id, associacao_id) on delete cascade
);

create index lembrete_quota_socio_idx on public.lembrete_quota (associacao_id, socio_id, enviado_em desc);

revoke all on public.lembrete_quota from anon, authenticated;
grant select on public.lembrete_quota to authenticated;
grant select, insert, update, delete on public.lembrete_quota to service_role;

alter table public.lembrete_quota enable row level security;

create policy lembrete_quota_leitura on public.lembrete_quota for select to authenticated
  using (public.pode_ver_socios(associacao_id));

-- Sem politicas de escrita para authenticated: escreve o servidor (service_role).
