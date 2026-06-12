-- GameLife: схема БД. Выполнить целиком в Supabase → SQL Editor → Run.

-- Профиль игрока: уровень считается из total_xp на клиенте
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default 'Герой',
  total_xp integer not null default 0,
  gold integer not null default 0,
  stat_xp jsonb not null default '{"str":0,"int":0,"mnd":0,"cha":0,"gld":0}',
  created_at timestamptz not null default now()
);

create table public.quests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  stat text not null check (stat in ('str', 'int', 'mnd', 'cha', 'gld')),
  xp integer not null check (xp > 0),
  type text not null check (type in ('once', 'daily')),
  done boolean not null default false,
  created_at timestamptz not null default now()
);

-- Лог выполнений: источник для графиков, стриков и истории
create table public.quest_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  quest_id uuid references public.quests (id) on delete set null,
  stat text not null,
  xp integer not null,
  completed_at timestamptz not null default now()
);

-- Ежедневный чек-ин настроения (этап «ментальное здоровье»)
create table public.mood_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  mood integer not null check (mood between 1 and 5),
  note text,
  day date not null default current_date,
  unique (user_id, day)
);

-- RLS: каждый видит и меняет только своё
alter table public.profiles enable row level security;
alter table public.quests enable row level security;
alter table public.quest_completions enable row level security;
alter table public.mood_checkins enable row level security;

create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "own quests" on public.quests
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own completions" on public.quest_completions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own moods" on public.mood_checkins
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Автосоздание профиля при регистрации (имя приходит из metadata формы)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', 'Герой'));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
