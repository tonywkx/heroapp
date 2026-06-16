-- Миграция: пол героя. Выполнить в Supabase → SQL Editor поверх существующей базы.

alter table public.profiles
  add column if not exists gender text not null default 'neutral'
  check (gender in ('female', 'male', 'neutral'));

-- Обновляем триггер, чтобы пол из формы регистрации попадал в профиль
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, gender)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', 'Герой'),
    coalesce(new.raw_user_meta_data ->> 'gender', 'neutral')
  );
  return new;
end;
$$;
