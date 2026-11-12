-- AS-15: novos estados da proposta. Migration separada porque um valor novo de enum
-- nao pode ser usado na mesma transacao em que e criado.
alter type public.estado_proposta add value if not exists 'confirmada';
alter type public.estado_proposta add value if not exists 'rejeitada';
