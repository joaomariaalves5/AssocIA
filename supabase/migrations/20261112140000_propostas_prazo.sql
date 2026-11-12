-- AS-14: a IA le o documento e propoe prazos. As propostas ficam pendentes ate a pessoa decidir (AS-15).
-- Leitura: mesmo criterio dos documentos (Direcao e Mesa da AG da propria associacao).
-- Escrita: so o servidor (service_role). A IA propoe, nada e gravado como prazo sem confirmacao.

create type public.estado_leitura_documento as enum ('por_ler', 'lido', 'falhou');

alter table public.documento
  add column estado_leitura public.estado_leitura_documento not null default 'por_ler',
  -- Data da ultima tentativa de leitura (com sucesso ou nao). Nulo enquanto nao houve tentativas.
  add column leitura_em timestamptz;

-- Necessario para a chave estrangeira composta de proposta_prazo (garante a mesma associacao).
alter table public.documento
  add constraint documento_id_associacao_uniq unique (id, associacao_id);

-- A AS-15 acrescenta 'confirmada' e 'rejeitada' com ALTER TYPE.
create type public.estado_proposta as enum ('pendente');

create table public.proposta_prazo (
  id uuid primary key default gen_random_uuid(),
  associacao_id uuid not null references public.associacao (id) on delete cascade,
  documento_id uuid not null,
  descricao text not null check (btrim(descricao) <> ''),
  data date not null,
  trecho_origem text not null check (btrim(trecho_origem) <> ''),
  -- Verdadeiro quando a data foi deduzida pela IA e nao escrita no documento.
  inferida boolean not null default false,
  estado public.estado_proposta not null default 'pendente',
  criado_em timestamptz default now(),
  -- A associacao da proposta tem de ser a do documento.
  constraint proposta_prazo_documento_fk foreign key (documento_id, associacao_id)
    references public.documento (id, associacao_id) on delete cascade
);

create index proposta_prazo_documento_idx on public.proposta_prazo (documento_id);

revoke all on public.proposta_prazo from anon, authenticated;
grant select on public.proposta_prazo to authenticated;
grant select, insert, update, delete on public.proposta_prazo to service_role;

alter table public.proposta_prazo enable row level security;

create policy proposta_prazo_leitura on public.proposta_prazo for select to authenticated
  using (public.pode_ver_documentos(associacao_id));

-- Sem politicas de escrita para authenticated: escreve o servidor (service_role).

-- Grava as propostas de um documento e marca-o como lido, tudo numa so transacao
-- (a funcao e atomica: se algo falhar, nada fica gravado e o documento nao muda de estado).
-- p_propostas: array JSON de { descricao, data (AAAA-MM-DD), trecho_origem, inferida? }.
-- Substitui as propostas pendentes anteriores do mesmo documento (releituras nao duplicam).
-- Marcar a leitura como falhada e um simples UPDATE feito pelo servidor:
--   update public.documento set estado_leitura = 'falhou', leitura_em = now() where id = ...;
create function public.substituir_propostas_documento(p_documento uuid, p_propostas jsonb)
returns integer
language plpgsql security definer
set search_path = ''
as $$
declare
  v_associacao uuid;
  v_total integer;
begin
  if p_propostas is null or jsonb_typeof(p_propostas) <> 'array' then
    raise exception 'As propostas têm de ser uma lista.';
  end if;

  select associacao_id into v_associacao
  from public.documento where id = p_documento for update;
  if v_associacao is null then
    raise exception 'Documento não encontrado.';
  end if;

  delete from public.proposta_prazo
  where documento_id = p_documento and estado = 'pendente';

  insert into public.proposta_prazo (associacao_id, documento_id, descricao, data, trecho_origem, inferida)
  select v_associacao, p_documento, p.descricao, p.data, p.trecho_origem, coalesce(p.inferida, false)
  from jsonb_to_recordset(p_propostas)
    as p(descricao text, data date, trecho_origem text, inferida boolean);
  get diagnostics v_total = row_count;

  update public.documento
  set estado_leitura = 'lido', leitura_em = now()
  where id = p_documento;

  return v_total;
end;
$$;

revoke all on function public.substituir_propostas_documento(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.substituir_propostas_documento(uuid, jsonb) to service_role;
