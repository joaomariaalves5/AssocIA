-- Decisão de 26 nov 2026 (docs/produto/licenciamento.md): vale o modelo da câmara.
-- Fonte: requerimentos da Câmara Municipal de Sardoal (Requerimento Festas, Requerimento Divertimentos Ar Livre,
-- Requerimento Provas Desportivas), verificados a 26 nov 2026.
--   1. Direitos conexos: a câmara pede a licença da Audiogest (a categoria PassMúsica passa a Audiogest).
--   2. Ruído e recinto no Sardoal: 15 dias corridos (o requerimento diz "15 dias", sem "úteis").
--   3. Os documentos que o requerimento manda juntar (seguros, SPA, Audiogest) têm o prazo do requerimento.
--      Para isso, uma regra do concelho pode substituir uma regra nacional (substitui_regra_id).
--   4. Provas desportivas no Sardoal: 30 dias de antecedência.

-- 1. Uma regra do concelho pode substituir uma regra nacional nesse concelho.
alter table public.regra_licenciamento
  add column substitui_regra_id uuid references public.regra_licenciamento (id) on delete cascade,
  add constraint regra_licenciamento_substitui_so_concelho
    check (substitui_regra_id is null or concelho_id is not null);

-- 2. PassMúsica passa a Audiogest.
update public.categoria_regra set nome = 'Audiogest' where nome = 'PassMúsica';

do $$
declare
  v_sardoal uuid := (select id from public.concelho where nome = 'Sardoal' and distrito = 'Santarém');
  v_camara uuid := (select id from public.categoria_regra where nome = 'Câmara municipal');
  v_spa uuid := (select id from public.categoria_regra where nome = 'SPA');
  v_audio uuid := (select id from public.categoria_regra where nome = 'Audiogest');
  v_seg uuid := (select id from public.categoria_regra where nome = 'Seguradora');
  v_fonte constant text := 'Requerimentos da Câmara Municipal de Sardoal (Festas e Divertimentos Ar Livre)';
  v_verif constant date := date '2026-11-26';
  v_nac_spa uuid;
  v_nac_audio uuid;
  v_nac_rc uuid;
  v_nac_ap uuid;
begin
  if v_sardoal is null or v_camara is null or v_spa is null or v_audio is null or v_seg is null then
    raise exception 'Concelho do Sardoal ou categorias de regras em falta.';
  end if;

  -- Regra nacional de direitos conexos: agora da Audiogest.
  update public.regra_licenciamento
     set fonte = 'Licença Audiogest',
         observacoes = 'Música gravada, por exemplo DJs. Antecedência por confirmar.'
   where categoria_regra_id = v_audio and concelho_id is null and tarefa = 'Licença de direitos conexos';

  -- Ruído e recinto no Sardoal: 15 dias corridos, com fonte e data de verificação.
  update public.regra_licenciamento
     set antecedencia_valor = 15, antecedencia_tipo = 'corridos',
         fonte = v_fonte, data_verificacao = v_verif, a_verificar = false,
         observacoes = 'Pede-se no mesmo requerimento da licença de recinto, com os documentos em anexo. A câmara pode cortar o horário.'
   where concelho_id = v_sardoal and tarefa = 'Licença especial de ruído';

  update public.regra_licenciamento
     set tarefa = 'Licença de recinto (diversão provisória ou acidental)',
         antecedencia_valor = 15, antecedencia_tipo = 'corridos',
         fonte = v_fonte, data_verificacao = v_verif, a_verificar = false,
         enquadramento_ambiguo = true,
         quem_perguntar = 'Serviços de licenciamento da Câmara Municipal do Sardoal',
         observacoes = 'Há dois requerimentos: recinto de diversão provisória e licença acidental de recinto (divertimentos ao ar livre). A escolha depende do espaço. Uma festa com DJs para dançar é divertimento público, e não espetáculo artístico.'
   where concelho_id = v_sardoal and tarefa = 'Licença de divertimento público em recinto improvisado';

  -- Documentos em anexo ao requerimento: no Sardoal, substituem as regras nacionais e têm o prazo do requerimento.
  select id into v_nac_spa from public.regra_licenciamento
   where categoria_regra_id = v_spa and concelho_id is null and tarefa = 'Licença de direitos de autor';
  select id into v_nac_audio from public.regra_licenciamento
   where categoria_regra_id = v_audio and concelho_id is null and tarefa = 'Licença de direitos conexos';
  select id into v_nac_rc from public.regra_licenciamento
   where categoria_regra_id = v_seg and concelho_id is null and tarefa = 'Seguro de responsabilidade civil';
  select id into v_nac_ap from public.regra_licenciamento
   where categoria_regra_id = v_seg and concelho_id is null and tarefa = 'Seguro de acidentes pessoais';
  if v_nac_spa is null or v_nac_audio is null or v_nac_rc is null or v_nac_ap is null then
    raise exception 'Regras nacionais da SPA, Audiogest ou seguros em falta.';
  end if;

  if exists (select 1 from public.regra_licenciamento where substitui_regra_id is not null and concelho_id = v_sardoal) then
    return;
  end if;

  insert into public.regra_licenciamento
    (categoria_regra_id, concelho_id, substitui_regra_id, tarefa, antecedencia_valor, antecedencia_tipo, fonte,
     data_verificacao, a_verificar, tipos_evento, condicao_inclui, enquadramento_ambiguo, quem_perguntar, observacoes, ordem)
  select categoria_regra_id, v_sardoal, id, tarefa, 15, 'corridos', v_fonte,
         -- Só nas festas (é aí que vão em anexo ao requerimento); nos outros tipos fica a regra nacional.
         v_verif, false, '{festa_baile_musica}'::text[], condicao_inclui, false, null,
         'Vai em anexo ao requerimento da câmara, por isso tem de estar pronta até à entrada do requerimento.'
           || case when observacoes is null then '' else ' ' || observacoes end,
         ordem
    from public.regra_licenciamento
   where id in (v_nac_spa, v_nac_audio, v_nac_rc, v_nac_ap);

  -- Provas desportivas no Sardoal.
  insert into public.regra_licenciamento
    (categoria_regra_id, concelho_id, tarefa, antecedencia_valor, antecedencia_tipo, fonte, data_verificacao, a_verificar,
     tipos_evento, condicao_inclui, enquadramento_ambiguo, quem_perguntar, observacoes, ordem)
  values
    (v_camara, v_sardoal, 'Requerimento de prova desportiva', 30, 'corridos',
     'Requerimento Provas Desportivas da Câmara Municipal de Sardoal', v_verif, false,
     '{atividade_desportiva}', '{}', true,
     'Serviços de licenciamento da Câmara Municipal do Sardoal',
     'Só para provas na via pública com competição ou classificação. 60 dias se a prova abranger mais de um concelho. Fora do prazo, o pedido é indeferido. Seguro de responsabilidade civil e de acidentes pessoais no levantamento da licença.',
     70);
end $$;
