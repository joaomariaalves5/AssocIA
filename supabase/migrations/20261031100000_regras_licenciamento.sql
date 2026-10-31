-- AS-7: base de regras de licenciamento (categoria, regra, feriado).
-- Sao dados de referencia globais (sem associacao_id): todas as associacoes autenticadas leem,
-- ninguem escreve pela API (so migrations / service_role). Ver docs/produto/licenciamento.md.

-- Categoria de regra = entidade a quem a tarefa diz respeito (Camara, IGAC, SPA, ...).
create table public.categoria_regra (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  ordem integer not null default 0
);

-- Regra de licenciamento. concelho_id nulo = regra nacional.
create table public.regra_licenciamento (
  id uuid primary key default gen_random_uuid(),
  categoria_regra_id uuid not null references public.categoria_regra (id),
  concelho_id uuid references public.concelho (id),
  tarefa text not null,
  -- Antecedencia face ao inicio do evento; nulo = tarefa sem prazo.
  antecedencia_valor integer check (antecedencia_valor is null or antecedencia_valor > 0),
  antecedencia_tipo text check (antecedencia_tipo in ('uteis', 'corridos')),
  -- Fonte e data de verificacao. fonte nula = sem fonte; data_verificacao nula = ainda nao verificada.
  fonte text,
  data_verificacao date,
  a_verificar boolean not null default true,
  -- Condicao de aplicacao por tipo de evento: nulo ou vazio = aplica-se a todos os tipos.
  tipos_evento text[]
    check (tipos_evento is null or tipos_evento <@ array['festa_baile_musica', 'concerto', 'feira', 'atividade_desportiva', 'outro']::text[]),
  -- O que o evento tem de incluir para a regra se aplicar: objeto {chave: true}; todas as chaves tem de estar presentes.
  -- Chaves usadas: musica_gravada, musica_ao_vivo, venda_bebidas, espaco_municipal. Vazio = sem condicao.
  condicao_inclui jsonb not null default '{}'::jsonb
    check (jsonb_typeof(condicao_inclui) = 'object'),
  enquadramento_ambiguo boolean not null default false,
  quem_perguntar text,
  observacoes text,
  ordem integer not null default 0,
  check ((antecedencia_valor is null) = (antecedencia_tipo is null))
);

create index regra_licenciamento_categoria_idx on public.regra_licenciamento (categoria_regra_id);
create index regra_licenciamento_concelho_idx on public.regra_licenciamento (concelho_id);

-- Feriados (afetam a contagem de dias uteis).
create table public.feriado (
  id uuid primary key default gen_random_uuid(),
  data date not null unique,
  nome text not null,
  ambito text not null default 'nacional' check (ambito in ('nacional'))
);

revoke all on public.categoria_regra, public.regra_licenciamento, public.feriado from anon, authenticated;
grant select on public.categoria_regra, public.regra_licenciamento, public.feriado to authenticated;
grant select on public.categoria_regra, public.regra_licenciamento, public.feriado to service_role;

alter table public.categoria_regra enable row level security;
alter table public.regra_licenciamento enable row level security;
alter table public.feriado enable row level security;

-- Apenas leitura; sem politicas de insert/update/delete.
create policy categoria_regra_select on public.categoria_regra for select to authenticated using (true);
create policy regra_licenciamento_select on public.regra_licenciamento for select to authenticated using (true);
create policy feriado_select on public.feriado for select to authenticated using (true);
