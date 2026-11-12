-- AS-19: valor da quota por mandato, definido pela associacao.
-- Cada socio paga uma quota por mandato; "em dia" / com voto = pagou a quota do mandato atual
-- (associacao.inicio_mandato). Quando o mandato muda, todos voltam a dever (a vista socio_com_voto ja o reflete).
-- Nulo = a associacao ainda nao definiu o valor.
alter table public.associacao
  add column valor_quota numeric(10, 2) check (valor_quota >= 0); -- em euros

-- O check fim_mandato > inicio_mandato (quando ambos existem) ja existe desde a migration base
-- (20261029100000_modelo_base_rls.sql), pelo que nao se repete aqui.

-- A escrita em associacao e so do servidor (service_role), com grants por coluna.
grant update (valor_quota) on public.associacao to service_role;
-- authenticated mantem so a leitura (RLS por associacao); sem politicas nem grants de escrita.
