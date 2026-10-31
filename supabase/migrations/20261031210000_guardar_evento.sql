-- AS-8: gravar um evento e reconciliar a checklist numa unica transacao.
-- O servidor calcula as tarefas com o motor (regras fixas) e entrega-as aqui. A funcao corre toda numa
-- transacao: ou fica tudo gravado ou nada. Regra de reconciliacao, por regra_id:
--   - tarefa nova                     -> insere;
--   - nao tratada e ainda se aplica   -> atualiza prazo, fonte, etc.;
--   - nao tratada e ja nao se aplica  -> apaga;
--   - tratada                         -> nunca se altera nem apaga (mantem o rasto).
-- p_evento_id nulo = criar; caso contrario edita o evento (da associacao indicada).

create function public.guardar_evento(
  p_associacao_id uuid,
  p_evento_id uuid,
  p_dados jsonb,
  p_tarefas jsonb,
  p_utilizador_id uuid
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_evento_id is null then
    insert into public.evento (
      associacao_id, tipo, nome, local, concelho_id, inicio, fim, hora_inicio, hora_fim, lotacao, inclui, criado_por
    ) values (
      p_associacao_id,
      p_dados->>'tipo',
      p_dados->>'nome',
      p_dados->>'local',
      (p_dados->>'concelho_id')::uuid,
      (p_dados->>'inicio')::date,
      (p_dados->>'fim')::date,
      (p_dados->>'hora_inicio')::time,
      (p_dados->>'hora_fim')::time,
      (p_dados->>'lotacao')::integer,
      p_dados->'inclui',
      p_utilizador_id
    )
    returning id into v_id;
  else
    -- O update bloqueia a linha: edicoes em simultaneo do mesmo evento ficam em fila.
    update public.evento set
      tipo = p_dados->>'tipo',
      nome = p_dados->>'nome',
      local = p_dados->>'local',
      concelho_id = (p_dados->>'concelho_id')::uuid,
      inicio = (p_dados->>'inicio')::date,
      fim = (p_dados->>'fim')::date,
      hora_inicio = (p_dados->>'hora_inicio')::time,
      hora_fim = (p_dados->>'hora_fim')::time,
      lotacao = (p_dados->>'lotacao')::integer,
      inclui = p_dados->'inclui'
    where id = p_evento_id and associacao_id = p_associacao_id
    returning id into v_id;
    if v_id is null then
      raise exception 'evento_inexistente';
    end if;
  end if;

  delete from public.tarefa_checklist
  where evento_id = v_id
    and associacao_id = p_associacao_id
    and not tratada
    and regra_id not in (select (t->>'regra_id')::uuid from jsonb_array_elements(p_tarefas) t);

  insert into public.tarefa_checklist (
    evento_id, associacao_id, regra_id, entidade, tarefa, prazo, fonte, data_verificacao,
    a_verificar, quem_perguntar, estado_enquadramento, observacoes, ordem
  )
  select v_id, p_associacao_id, t.regra_id, t.entidade, t.tarefa, t.prazo, t.fonte, t.data_verificacao,
         coalesce(t.a_verificar, true), t.quem_perguntar, t.estado_enquadramento, t.observacoes, coalesce(t.ordem, 0)
  from jsonb_to_recordset(p_tarefas) as t(
    regra_id uuid, entidade text, tarefa text, prazo date, fonte text, data_verificacao date,
    a_verificar boolean, quem_perguntar text, estado_enquadramento text, observacoes text, ordem integer
  )
  on conflict (evento_id, regra_id) do update set
    entidade = excluded.entidade,
    tarefa = excluded.tarefa,
    prazo = excluded.prazo,
    fonte = excluded.fonte,
    data_verificacao = excluded.data_verificacao,
    a_verificar = excluded.a_verificar,
    quem_perguntar = excluded.quem_perguntar,
    estado_enquadramento = excluded.estado_enquadramento,
    observacoes = excluded.observacoes,
    ordem = excluded.ordem
  where not public.tarefa_checklist.tratada;

  return v_id;
end;
$$;

-- So o servidor (service_role) a executa.
revoke all on function public.guardar_evento(uuid, uuid, jsonb, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.guardar_evento(uuid, uuid, jsonb, jsonb, uuid) to service_role;
