-- AS-15: confirmar, editar ou rejeitar propostas de prazo (B5).
-- A IA propoe, a pessoa decide: so a confirmacao cria um prazo.
-- Escrita: so o servidor (service_role). Leitura: Direcao e Mesa da AG da propria associacao.

-- Quem decidiu, com que perfil e quando (confirmada ou rejeitada).
alter table public.proposta_prazo
  add column decidido_por uuid references public.utilizador (id),
  add column decidido_perfil public.perfil_acesso check (decidido_perfil in ('direcao', 'mesa_ag')),
  add column decidido_em timestamptz,
  add constraint proposta_prazo_decisao_completa check (
    estado = 'pendente'
    or (decidido_por is not null and decidido_perfil is not null and decidido_em is not null)
  );

-- Necessario para a chave estrangeira composta de prazo_documento.
alter table public.proposta_prazo
  add constraint proposta_prazo_id_associacao_uniq unique (id, associacao_id);

create table public.prazo_documento (
  id uuid primary key default gen_random_uuid(),
  associacao_id uuid not null references public.associacao (id) on delete cascade,
  documento_id uuid not null,
  proposta_id uuid not null unique,
  descricao text not null check (btrim(descricao) <> ''),
  data date not null,
  trecho_origem text not null check (btrim(trecho_origem) <> ''),
  confirmado_por uuid not null references public.utilizador (id),
  confirmado_perfil public.perfil_acesso not null check (confirmado_perfil in ('direcao', 'mesa_ag')),
  confirmado_em timestamptz not null default now(),
  criado_em timestamptz not null default now(),
  constraint prazo_documento_documento_fk foreign key (documento_id, associacao_id)
    references public.documento (id, associacao_id) on delete cascade,
  constraint prazo_documento_proposta_fk foreign key (proposta_id, associacao_id)
    references public.proposta_prazo (id, associacao_id)
);

create index prazo_documento_associacao_idx on public.prazo_documento (associacao_id, data);
create index prazo_documento_documento_idx on public.prazo_documento (documento_id);

revoke all on public.prazo_documento from anon, authenticated;
grant select on public.prazo_documento to authenticated;
grant select, insert, update, delete on public.prazo_documento to service_role;

alter table public.prazo_documento enable row level security;

create policy prazo_documento_leitura on public.prazo_documento for select to authenticated
  using (public.pode_ver_documentos(associacao_id));

-- Sem politicas de escrita para authenticated: escreve o servidor (service_role).

-- Confirma uma proposta numa so transacao: cria o prazo e marca a proposta como confirmada.
-- p_descricao e p_data sao os valores finais (a pessoa pode ter editado a proposta).
-- Erros: SQLSTATE 'AS015' = proposta ja decidida; 'P0002' = proposta nao encontrada;
-- '42501' = utilizador sem o perfil indicado na associacao da proposta.
create function public.confirmar_proposta(
  p_proposta uuid, p_utilizador uuid, p_perfil text, p_descricao text, p_data date
)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_prop public.proposta_prazo%rowtype;
  v_prazo uuid;
begin
  if p_perfil is null or p_perfil not in ('direcao', 'mesa_ag') then
    raise exception 'Perfil inválido.' using errcode = '22023';
  end if;
  if p_descricao is null or btrim(p_descricao) = '' or p_data is null then
    raise exception 'A descrição e a data são obrigatórias.' using errcode = '22023';
  end if;

  select * into v_prop from public.proposta_prazo where id = p_proposta for update;
  if not found then
    raise exception 'Proposta não encontrada.' using errcode = 'P0002';
  end if;
  if v_prop.estado <> 'pendente' then
    raise exception 'Proposta já decidida.' using errcode = 'AS015';
  end if;

  if not exists (
    select 1 from public.membro m
    where m.utilizador_id = p_utilizador
      and m.associacao_id = v_prop.associacao_id
      and p_perfil::public.perfil_acesso = any (m.perfis)
  ) then
    raise exception 'Sem permissão para decidir esta proposta.' using errcode = '42501';
  end if;

  insert into public.prazo_documento (
    associacao_id, documento_id, proposta_id, descricao, data, trecho_origem,
    confirmado_por, confirmado_perfil
  )
  values (
    v_prop.associacao_id, v_prop.documento_id, v_prop.id, btrim(p_descricao), p_data,
    v_prop.trecho_origem, p_utilizador, p_perfil::public.perfil_acesso
  )
  returning id into v_prazo;

  update public.proposta_prazo
  set estado = 'confirmada', decidido_por = p_utilizador,
      decidido_perfil = p_perfil::public.perfil_acesso, decidido_em = now()
  where id = v_prop.id;

  return v_prazo;
end;
$$;

revoke all on function public.confirmar_proposta(uuid, uuid, text, text, date) from public, anon, authenticated;
grant execute on function public.confirmar_proposta(uuid, uuid, text, text, date) to service_role;
