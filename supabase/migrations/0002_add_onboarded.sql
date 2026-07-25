-- Флаг: прошёл ли юзер онбординг (выбрал пол/имя). OAuth-юзеры (Google) приходят
-- без этих данных и должны выбрать их на экране онбординга — для них onboarded=false.
-- Email-регистрация собирает пол/имя формой, поэтому проставляет onboarded=true сразу.
alter table public.profiles
  add column if not exists onboarded boolean not null default false;

-- Старые email-юзеры уже с именем/полом — считаем их пройденными, чтобы не показывать
-- им онбординг при первом входе после выката.
update public.profiles set onboarded = true where onboarded = false;

-- Триггер берёт onboarded из metadata формы (email-signup ставит true; OAuth — нет ключа → false).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, gender, onboarded)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', 'Герой'),
    coalesce(new.raw_user_meta_data ->> 'gender', 'neutral'),
    coalesce((new.raw_user_meta_data ->> 'onboarded')::boolean, false)
  );
  return new;
end;
$$;
