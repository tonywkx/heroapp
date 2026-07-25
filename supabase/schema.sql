-- heroapp: схема БД. Выполнить целиком в Supabase → SQL Editor → Run.

-- Профиль игрока: total_xp/gold/stat_xp — производные, пересчитываются сервером
-- из quest_completions (RPC ниже). Клиент их не пишет напрямую.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default 'Герой',
  -- Пол героя: влияет на внешний вид аватара
  gender text not null default 'neutral' check (gender in ('female', 'male', 'neutral')),
  total_xp integer not null default 0,
  gold integer not null default 0,
  stat_xp jsonb not null default '{"str":0,"int":0,"mnd":0,"cha":0,"gld":0}',
  -- Надетая косметика: id награды по слотам. Это настройка игрока (как gender),
  -- НЕ агрегат — клиент пишет напрямую. Что разблокировано, считается по уровню.
  equipped jsonb not null default '{"frame":null,"background":null,"outfit":null,"pet":null}',
  -- Прошёл ли онбординг (выбрал пол/имя). OAuth-юзеры приходят без них → false.
  onboarded boolean not null default false,
  created_at timestamptz not null default now()
);

-- Этот файл — итоговое состояние схемы (для создания базы с нуля). Для уже
-- работающей базы применять НЕ его, а пошаговые миграции из supabase/migrations/.

create table public.quests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  stat text not null check (stat in ('str', 'int', 'mnd', 'cha', 'gld')),
  xp integer not null check (xp > 0),
  type text not null check (type in ('once', 'daily')),
  -- Дата последнего выполнения (или null). Для дейликов «выполнено сегодня» =
  -- (completed_on = current_date), поэтому на новый день квест снова активен.
  completed_on date,
  created_at timestamptz not null default now()
);

-- Лог выполнений: источник истины для XP/золота, графиков, стриков и истории.
-- Уникальность (quest_id, day) не даёт начислить за один квест дважды в день.
-- quest_id → set null при удалении квеста: сам лог остаётся, поэтому уже
-- накопленный XP/золото НЕ пропадают вместе с удалённым квестом.
create table public.quest_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  quest_id uuid references public.quests (id) on delete set null,
  stat text not null,
  xp integer not null,
  day date not null default current_date,
  completed_at timestamptz not null default now(),
  unique (quest_id, day)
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

-- Индексы под запросы приложения (см. migrations/0004_add_indexes.sql):
-- список квестов, окно дней для стрика, история настроения.
create index if not exists quests_user_created_idx
  on public.quests (user_id, created_at desc);
create index if not exists quest_completions_user_day_idx
  on public.quest_completions (user_id, day);
create index if not exists mood_checkins_user_day_idx
  on public.mood_checkins (user_id, day);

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

-- Пересчёт агрегатов профиля из лога выполнений — единственный источник истины.
-- Вызывается из RPC ниже; держит profiles в согласии с quest_completions.
create or replace function public.recalc_profile(uid uuid)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  result public.profiles;
begin
  update public.profiles p
  set
    total_xp = agg.total_xp,
    gold = agg.gold,
    stat_xp = agg.stat_xp
  from (
    select
      coalesce(sum(xp), 0)::int as total_xp,
      coalesce(ceil(sum(xp) / 4.0), 0)::int as gold,
      jsonb_build_object(
        'str', coalesce(sum(xp) filter (where stat = 'str'), 0),
        'int', coalesce(sum(xp) filter (where stat = 'int'), 0),
        'mnd', coalesce(sum(xp) filter (where stat = 'mnd'), 0),
        'cha', coalesce(sum(xp) filter (where stat = 'cha'), 0),
        'gld', coalesce(sum(xp) filter (where stat = 'gld'), 0)
      ) as stat_xp
    from public.quest_completions
    where user_id = uid
  ) agg
  where p.id = uid
  returning p.* into result;
  return result;
end;
$$;

-- Отметить квест выполненным сегодня: пишет в лог (идемпотентно по дню),
-- ставит completed_on и атомарно пересчитывает профиль. Возвращает профиль.
create or replace function public.complete_quest(q_id uuid)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  q public.quests;
  uid uuid := auth.uid();
begin
  select * into q from public.quests where id = q_id and user_id = uid;
  if not found then
    raise exception 'quest not found';
  end if;

  insert into public.quest_completions (user_id, quest_id, stat, xp, day)
  values (uid, q_id, q.stat, q.xp, current_date)
  on conflict (quest_id, day) do nothing;

  update public.quests set completed_on = current_date where id = q_id;

  return public.recalc_profile(uid);
end;
$$;

-- Отменить сегодняшнее выполнение: удаляет ТОЛЬКО запись за сегодня
-- (история прошлых дней не трогается), сбрасывает completed_on, пересчитывает.
create or replace function public.uncomplete_quest(q_id uuid)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if not exists (select 1 from public.quests where id = q_id and user_id = uid) then
    raise exception 'quest not found';
  end if;

  delete from public.quest_completions
  where quest_id = q_id and day = current_date and user_id = uid;

  update public.quests set completed_on = null where id = q_id;

  return public.recalc_profile(uid);
end;
$$;

-- Удалить квест: сам квест уходит, но записи в quest_completions остаются
-- (quest_id → null), поэтому уже накопленный XP/золото сохраняются.
-- recalc_profile пересчитывает из полного лога — агрегаты не меняются.
create or replace function public.delete_quest(q_id uuid)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  delete from public.quests where id = q_id and user_id = uid;
  return public.recalc_profile(uid);
end;
$$;

-- Автосоздание профиля при регистрации (имя приходит из metadata формы)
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
    -- email-signup ставит true (данные собраны формой); OAuth — нет ключа → false
    coalesce((new.raw_user_meta_data ->> 'onboarded')::boolean, false)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
