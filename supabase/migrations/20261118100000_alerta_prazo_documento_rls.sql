-- Melhoria da revisão da AS-17: os alertas dos prazos de documentos seguem as regras dos documentos.
-- Antes usava pode_ver_eventos (Direção e Colaborador); o Colaborador não vê documentos e a Mesa da AG,
-- que recebe estes alertas, não os via. Passa a pode_ver_documentos (Direção e Mesa da AG).
-- Junta a chave estrangeira composta para o alerta e o prazo serem sempre da mesma associação.

drop policy alerta_prazo_documento_enviado_leitura on public.alerta_prazo_documento_enviado;

create policy alerta_prazo_documento_enviado_leitura on public.alerta_prazo_documento_enviado
  for select to authenticated
  using (public.pode_ver_documentos(associacao_id));

alter table public.prazo_documento
  add constraint prazo_documento_id_associacao_uniq unique (id, associacao_id);

alter table public.alerta_prazo_documento_enviado
  add constraint alerta_prazo_documento_enviado_prazo_associacao_fk
    foreign key (prazo_documento_id, associacao_id)
    references public.prazo_documento (id, associacao_id) on delete cascade;
