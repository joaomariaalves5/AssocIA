-- AS-7: dados de referencia de licenciamento (categorias, regras nacionais e do Sardoal, feriados 2026 e 2027).
-- Base: docs/produto/licenciamento.md. Idempotente (so insere regras se a tabela estiver vazia).
--
-- Regras COMUNS (tipos_evento nulo, aplicam-se a todos os tipos de evento; a condicao_inclui ainda filtra):
--   cedencia do espaco municipal, comunicacao da venda de bebidas, bombeiros/GNR,
--   seguro de responsabilidade civil, seguro de acidentes pessoais.
-- Regras so de 'festa_baile_musica' (MVP: unico tipo com regras completas):
--   licenca especial de ruido, divertimento publico, registo IGAC, SPA, PassMusica.
--
-- Antecedencias nao confirmadas sao hipoteses: a_verificar = true e data_verificacao nula
-- (nao ha datas de verificacao inventadas). Nenhuma fonte cita artigos ou URLs que nao estejam nos docs.

insert into public.categoria_regra (nome, ordem) values
  ('Câmara municipal', 1),
  ('IGAC', 2),
  ('SPA', 3),
  ('PassMúsica', 4),
  ('Seguradora', 5)
on conflict (nome) do nothing;

do $$
declare
  v_sardoal uuid := (select id from public.concelho where nome = 'Sardoal' and distrito = 'Santarém');
  v_camara uuid := (select id from public.categoria_regra where nome = 'Câmara municipal');
  v_igac uuid := (select id from public.categoria_regra where nome = 'IGAC');
  v_spa uuid := (select id from public.categoria_regra where nome = 'SPA');
  v_pass uuid := (select id from public.categoria_regra where nome = 'PassMúsica');
  v_seg uuid := (select id from public.categoria_regra where nome = 'Seguradora');
begin
  if v_sardoal is null then
    raise exception 'Concelho Sardoal (Santarém) não existe: executar primeiro a migration dos concelhos.';
  end if;
  if v_camara is null or v_igac is null or v_spa is null or v_pass is null or v_seg is null then
    raise exception 'Categorias de regras de licenciamento em falta.';
  end if;

  if exists (select 1 from public.regra_licenciamento) then
    return;
  end if;

  -- Regras nacionais (concelho_id nulo).
  insert into public.regra_licenciamento
    (categoria_regra_id, concelho_id, tarefa, antecedencia_valor, antecedencia_tipo, fonte, data_verificacao, a_verificar,
     tipos_evento, condicao_inclui, enquadramento_ambiguo, quem_perguntar, observacoes, ordem)
  values
    (v_igac, null, 'Registo de promotor ocasional', null, null,
     null, null, true,
     '{festa_baile_musica}', '{}', true,
     'IGAC (registo de promotores de espetáculos) ou serviços de licenciamento da câmara municipal',
     'Só se o evento for espetáculo de natureza artística; uma festa com DJs para dançar é divertimento público. Promotor ocasional: até 3 por ano.', 10),
    (v_spa, null, 'Licença de direitos de autor', 7, 'corridos',
     'Tabela da SPA de 2026', null, true,
     '{festa_baile_musica}', '{}', false,
     null,
     'Mínimo de 81,50 € por dia em 2026. Antecedência por confirmar com o representante local da SPA.', 20),
    (v_pass, null, 'Licença de direitos conexos', 7, 'corridos',
     'Regras da PassMúsica', null, true,
     '{festa_baile_musica}', '{"musica_gravada": true}', false,
     null,
     'Música gravada, por exemplo DJs. Antecedência por confirmar.', 30),
    (v_seg, null, 'Seguro de responsabilidade civil', 15, 'corridos',
     'Seguro obrigatório', null, true,
     null, '{}', false,
     null,
     'Seguro obrigatório. Antecedência por confirmar com a seguradora.', 40),
    (v_seg, null, 'Seguro de acidentes pessoais', null, null,
     'Seguradora', null, true,
     null, '{}', false,
     null, null, 50);

  -- Regras do Sardoal.
  insert into public.regra_licenciamento
    (categoria_regra_id, concelho_id, tarefa, antecedencia_valor, antecedencia_tipo, fonte, data_verificacao, a_verificar,
     tipos_evento, condicao_inclui, enquadramento_ambiguo, quem_perguntar, observacoes, ordem)
  values
    (v_camara, v_sardoal, 'Pedido de cedência do Mercado Municipal', null, null,
     'Regra comum da câmara municipal', null, true,
     null, '{"espaco_municipal": true}', false,
     null, 'Só quando o evento decorre num espaço municipal.', 10),
    (v_camara, v_sardoal, 'Licença especial de ruído', 15, 'uteis',
     'Regra comum da câmara municipal', null, true,
     '{festa_baile_musica}', '{}', false,
     null, 'A câmara pode cortar o horário.', 20),
    (v_camara, v_sardoal, 'Licença de divertimento público em recinto improvisado', 15, 'uteis',
     'Enquadramento do divertimento público', null, true,
     '{festa_baile_musica}', '{}', true,
     'Serviços de licenciamento da Câmara Municipal do Sardoal',
     'Uma festa com DJs para dançar é divertimento público, e não espetáculo artístico. Confirmar com a câmara.', 30),
    (v_camara, v_sardoal, 'Comunicação da venda de bebidas', null, null,
     'Regra comum da câmara municipal', null, true,
     null, '{"venda_bebidas": true}', false,
     null, 'Só se o evento incluir venda de bebidas.', 40),
    (v_camara, v_sardoal, 'Confirmar se é exigida presença de bombeiros ou GNR', null, null,
     'Regra comum da câmara municipal', null, true,
     null, '{}', false,
     null, null, 50),
    (v_camara, null, 'Confirmar que licenças e comunicações se aplicam a este tipo de evento', null, null,
     null, null, true,
     '{concerto,feira,atividade_desportiva,outro}', '{}', true,
     'Serviços de licenciamento da câmara municipal',
     'No MVP só a festa ou baile com música tem regras completas.', 60);
end $$;

-- Feriados nacionais. Moveis: Pascoa 5 abr 2026 e 28 mar 2027; Sexta-feira Santa = Pascoa - 2 dias;
-- Corpo de Deus = Pascoa + 60 dias (4 jun 2026 e 27 mai 2027).
insert into public.feriado (data, nome) values
  ('2026-01-01', 'Ano Novo'),
  ('2026-04-03', 'Sexta-feira Santa'),
  ('2026-04-05', 'Páscoa'),
  ('2026-04-25', 'Dia da Liberdade'),
  ('2026-05-01', 'Dia do Trabalhador'),
  ('2026-06-04', 'Corpo de Deus'),
  ('2026-06-10', 'Dia de Portugal'),
  ('2026-08-15', 'Assunção de Nossa Senhora'),
  ('2026-10-05', 'Implantação da República'),
  ('2026-11-01', 'Todos os Santos'),
  ('2026-12-01', 'Restauração da Independência'),
  ('2026-12-08', 'Imaculada Conceição'),
  ('2026-12-25', 'Natal'),
  ('2027-01-01', 'Ano Novo'),
  ('2027-03-26', 'Sexta-feira Santa'),
  ('2027-03-28', 'Páscoa'),
  ('2027-04-25', 'Dia da Liberdade'),
  ('2027-05-01', 'Dia do Trabalhador'),
  ('2027-05-27', 'Corpo de Deus'),
  ('2027-06-10', 'Dia de Portugal'),
  ('2027-08-15', 'Assunção de Nossa Senhora'),
  ('2027-10-05', 'Implantação da República'),
  ('2027-11-01', 'Todos os Santos'),
  ('2027-12-01', 'Restauração da Independência'),
  ('2027-12-08', 'Imaculada Conceição'),
  ('2027-12-25', 'Natal')
on conflict (data) do nothing;
