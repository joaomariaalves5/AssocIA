-- AS-13: documentos da associacao (atas, plano de atividades, relatorio de contas) e bucket privado.
-- Leitura: membros com perfil Direcao ou Mesa da AG (matriz: o Colaborador nao acede a documentos).
-- Escrita: so o servidor (service_role), que valida o perfil, o formato e o tamanho antes de gravar.

-- Verdadeiro se o utilizador autenticado pertence a associacao com perfil Direcao ou Mesa da AG.
create function public.pode_ver_documentos(p_associacao_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.membro m
    where m.utilizador_id = auth.uid()
      and m.associacao_id = p_associacao_id
      and m.perfis && array['direcao', 'mesa_ag']::public.perfil_acesso[]
  );
$$;

revoke all on function public.pode_ver_documentos(uuid) from public, anon;
grant execute on function public.pode_ver_documentos(uuid) to authenticated;

create type public.tipo_documento as enum ('ata_ag', 'ata_direcao', 'plano_atividades', 'relatorio_contas');

create table public.documento (
  id uuid primary key default gen_random_uuid(),
  associacao_id uuid not null references public.associacao (id) on delete cascade,
  tipo public.tipo_documento not null,
  titulo text not null check (btrim(titulo) <> ''),
  nome_ficheiro text,
  -- Caminho no bucket `documentos`: <associacao_id>/<uuid>.<ext>
  caminho text not null unique,
  formato text not null check (formato in ('pdf', 'docx')),
  tamanho_bytes bigint not null check (tamanho_bytes > 0 and tamanho_bytes <= 10485760),
  carregado_por uuid references public.utilizador (id),
  carregado_perfil public.perfil_acesso check (carregado_perfil in ('direcao', 'mesa_ag')),
  carregado_em timestamptz not null default now()
);

create index documento_associacao_idx on public.documento (associacao_id, carregado_em desc);

revoke all on public.documento from anon, authenticated;
grant select on public.documento to authenticated;
grant select, insert, update, delete on public.documento to service_role;

alter table public.documento enable row level security;

create policy documento_leitura on public.documento for select to authenticated
  using (public.pode_ver_documentos(associacao_id));

-- Sem politicas de escrita para authenticated: escreve o servidor (service_role).

-- Bucket privado, 10 MB, so PDF e DOCX.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documentos', 'documentos', false, 10485760,
  array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
on conflict (id) do nothing;

-- Leitura dos objetos: o primeiro segmento do caminho e o id da associacao.
-- Sem politicas de insert/update/delete: so o service_role escreve.
create policy documentos_objetos_leitura on storage.objects for select to authenticated
  using (
    bucket_id = 'documentos'
    and public.pode_ver_documentos(
      case when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        then ((storage.foldername(name))[1])::uuid end
    )
  );
