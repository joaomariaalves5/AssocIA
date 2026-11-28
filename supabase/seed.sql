-- Dados de exemplo (AS-2): associação Estímulo e utilizadores de docs/produto/arquitetura-e-dados.md.
-- SÓ PARA DESENVOLVIMENTO LOCAL. A password abaixo é fictícia e não pode ser usada fora daqui.
-- Password de todos os utilizadores de exemplo: Exemplo-dev-2026
-- Idempotente: pode correr várias vezes.

-- Utilizadores no Supabase Auth.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', v.id, 'authenticated', 'authenticated', v.email,
  extensions.crypt('Exemplo-dev-2026', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('nome', v.nome), now(), now(),
  '', '', '', ''
from (values
  ('11111111-1111-4111-8111-111111111101'::uuid, 'Inês Martins',  'ines.martins@exemplo.pt'),
  ('11111111-1111-4111-8111-111111111102'::uuid, 'Tiago Lopes',   'tiago.lopes@exemplo.pt'),
  ('11111111-1111-4111-8111-111111111103'::uuid, 'Ana Costa',     'ana.costa@exemplo.pt'),
  ('11111111-1111-4111-8111-111111111104'::uuid, 'Rui Fernandes', 'rui.fernandes@exemplo.pt'),
  ('11111111-1111-4111-8111-111111111105'::uuid, 'Marta Sousa',   'marta.sousa@exemplo.pt')
) as v(id, nome, email)
on conflict (id) do nothing;

-- Identidades de email (necessárias para iniciar sessão com password).
insert into auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
select u.id, u.id,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email', u.id::text, now(), now(), now()
from auth.users u
where u.id in (
  '11111111-1111-4111-8111-111111111101', '11111111-1111-4111-8111-111111111102',
  '11111111-1111-4111-8111-111111111103', '11111111-1111-4111-8111-111111111104',
  '11111111-1111-4111-8111-111111111105')
on conflict do nothing;

-- Utilizadores da aplicação. O trigger de auth.users já os cria (nome derivado do email);
-- aqui acertam-se os nomes e mantém-se idempotente.
insert into public.utilizador (id, nome, email)
select u.id, u.raw_user_meta_data ->> 'nome', u.email
from auth.users u
where u.id in (
  '11111111-1111-4111-8111-111111111101', '11111111-1111-4111-8111-111111111102',
  '11111111-1111-4111-8111-111111111103', '11111111-1111-4111-8111-111111111104',
  '11111111-1111-4111-8111-111111111105')
on conflict (id) do update set nome = excluded.nome, email = excluded.email;

-- Associação Estímulo: Premium, Sardoal, mandato de 15 mar 2025 a 15 mar 2027. NIF fictício.
-- Antecedência da convocatória da AG pelos estatutos: 8 dias (AS-25).
insert into public.associacao (id, nome, nif, concelho_id, plano_id, inicio_mandato, fim_mandato, estado, antecedencia_convocatoria_dias)
select '22222222-2222-4222-8222-222222222201', 'Estímulo', '501234560', c.id, p.id,
       date '2025-03-15', date '2027-03-15', 'ativa', 8
from public.concelho c, public.plano p
where c.nome = 'Sardoal' and c.distrito = 'Santarém' and p.nome = 'Premium'
on conflict (id) do nothing;

-- Membros e perfis (matriz: acesso a finanças por defeito para Presidente, VP e Tesoureira).
insert into public.membro (utilizador_id, associacao_id, perfis, cargo, admin_conta, acesso_financas) values
  ('11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', '{direcao}',     'Presidente',         true,  true),
  ('11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222201', '{direcao}',     'Vice-Presidente',    false, true),
  ('11111111-1111-4111-8111-111111111103', '22222222-2222-4222-8222-222222222201', '{direcao}',     'Tesoureira',         false, true),
  ('11111111-1111-4111-8111-111111111104', '22222222-2222-4222-8222-222222222201', '{mesa_ag}',     'Presidente da Mesa', false, false),
  ('11111111-1111-4111-8111-111111111105', '22222222-2222-4222-8222-222222222201', '{colaborador}', 'Colaboradora',       false, false)
on conflict (utilizador_id, associacao_id) do nothing;

-- Convite pendente para Pedro Nunes (AS-6). Dados fictícios; o hash não corresponde a nenhum token real.
insert into public.convite (id, associacao_id, email, perfis, token_hash, estado, expira_em, convidado_por)
values (
  '66666666-6666-4666-8666-666666666601', '22222222-2222-4222-8222-222222222201',
  'pedro.nunes@exemplo.pt', '{colaborador}',
  'seed0000000000000000000000000000000000000000000000000000000001', 'pendente',
  now() + interval '7 days', '11111111-1111-4111-8111-111111111101'
)
on conflict (id) do nothing;

-- Evento de exemplo (AS-8): festa com 3 DJs no Mercado Municipal do Sardoal. Caso de referência do motor.
-- As tarefas da checklist não entram nesta seed: gera-as `npm run seed:checklists` (motor JS), depois do reset.
insert into public.evento (id, associacao_id, tipo, nome, local, concelho_id, inicio, fim, hora_inicio, hora_fim, lotacao, inclui, criado_por)
select '77777777-7777-4777-8777-777777777701', '22222222-2222-4222-8222-222222222201',
       'festa_baile_musica', 'Festa com 3 DJs', 'Mercado Municipal do Sardoal', c.id,
       date '2026-10-31', date '2026-11-01', time '22:00', time '04:00', 300,
       '{"musica_gravada": true, "musica_ao_vivo": false, "venda_bebidas": true, "espaco_municipal": true}'::jsonb,
       '11111111-1111-4111-8111-111111111101'
from public.concelho c
where c.nome = 'Sardoal' and c.distrito = 'Santarém'
on conflict (id) do nothing;

-- Documento de exemplo (AS-13): ata fictícia da AG, carregada por Rui Fernandes (Mesa da AG).
-- O ficheiro está em supabase/seed-ficheiros/ e carrega-se à mão para o bucket `documentos` (ver README).
insert into public.documento (id, associacao_id, tipo, titulo, nome_ficheiro, caminho, formato, tamanho_bytes, carregado_por, carregado_perfil)
values (
  '88888888-8888-4888-8888-888888888801', '22222222-2222-4222-8222-222222222201',
  'ata_ag', 'Ata da AG (fictícia)', 'ata-ag-ficticia.pdf',
  '22222222-2222-4222-8222-222222222201/ata-ag-ficticia.pdf', 'pdf', 900,
  '11111111-1111-4111-8111-111111111104', 'mesa_ag'
)
on conflict (id) do nothing;

-- Sócios de exemplo (AS-18): 84 sócios fictícios da Estímulo, números 1 a 84, todos ativos.
-- Os números 1 a 72 pagaram a quota de 10,00 € do mandato atual (início 15 mar 2025); 73 a 84 não.
-- Nomes e emails fictícios (domínio example.org).
insert into public.socio (id, associacao_id, numero, nome, email, telemovel, data_entrada, estado)
select
  ('99999999-9999-4999-8999-' || lpad((999999000000 + n)::text, 12, '0'))::uuid,
  '22222222-2222-4222-8222-222222222201', n,
  'Sócio Exemplo ' || lpad(n::text, 2, '0'),
  'socio' || lpad(n::text, 2, '0') || '@example.org',
  case when n % 3 = 0 then null else '9100000' || lpad(n::text, 2, '0') end,
  date '2025-03-15' + (n * 3),
  'ativo'
from generate_series(1, 84) as n
on conflict (id) do nothing;

insert into public.pagamento_quota (id, associacao_id, socio_id, inicio_mandato, valor, data_pagamento, registado_por)
select
  ('aaaaaaaa-aaaa-4aaa-8aaa-' || lpad((999999000000 + n)::text, 12, '0'))::uuid,
  '22222222-2222-4222-8222-222222222201',
  ('99999999-9999-4999-8999-' || lpad((999999000000 + n)::text, 12, '0'))::uuid,
  date '2025-03-15', 10.00, date '2025-04-01' + n,
  '11111111-1111-4111-8111-111111111103'
from generate_series(1, 72) as n
on conflict (id) do nothing;

-- Quota por mandato da Estímulo: 10,00 € (AS-19). Update separado para ser idempotente.
update public.associacao set valor_quota = 10.00
where id = '22222222-2222-4222-8222-222222222201' and valor_quota is null;
