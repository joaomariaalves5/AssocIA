-- AS-3: cria a linha em public.utilizador quando nasce uma conta no Supabase Auth
-- e mantém o email sincronizado quando muda no Auth.

-- Nome: o que vem em raw_user_meta_data (signUp options.data.nome), limitado a 120 caracteres;
-- se faltar, a parte do email antes do @.
-- on conflict (id) do nothing: um id repetido não duplica a linha. Um conflito de email
-- (único em public.utilizador) falha alto e rebenta o insert em auth.users, para nunca
-- ficar uma conta no Auth sem linha em utilizador.
create function public.criar_utilizador_ao_registar()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.utilizador (id, nome, email)
  values (
    new.id,
    coalesce(
      nullif(left(trim(new.raw_user_meta_data ->> 'nome'), 120), ''),
      left(split_part(new.email, '@', 1), 120)
    ),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Só o trigger a usa: ninguém a chama diretamente.
revoke all on function public.criar_utilizador_ao_registar() from public, anon, authenticated;

create trigger criar_utilizador_ao_registar
after insert on auth.users
for each row execute function public.criar_utilizador_ao_registar();

-- Quando o email muda no Auth, replica-o em public.utilizador.
create function public.sincronizar_email_utilizador()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  update public.utilizador set email = new.email where id = new.id;
  return new;
end;
$$;

revoke all on function public.sincronizar_email_utilizador() from public, anon, authenticated;

create trigger sincronizar_email_utilizador
after update of email on auth.users
for each row when (old.email is distinct from new.email)
execute function public.sincronizar_email_utilizador();
