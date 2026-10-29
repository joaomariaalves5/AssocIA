-- Dados de referência necessários à aplicação (planos e concelhos) ficam em migration,
-- e não na seed, porque existem em todos os ambientes, incluindo produção.
-- Fonte dos planos: docs/produto/visao-e-ambito.md.

insert into public.plano (nome, preco_anual, perfis_permitidos, max_contas) values
  ('Normal', 200, '{direcao}', 3),
  ('Premium', 300, '{direcao,mesa_ag,colaborador}', null)
on conflict (nome) do nothing;

insert into public.concelho (nome, distrito) values
  ('Sardoal', 'Santarém')
on conflict (nome, distrito) do nothing;
