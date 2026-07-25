-- Фикс: удаление квеста больше не стирает накопленный XP/золото.
-- Причина: quest_completions.quest_id имел on delete cascade, поэтому при удалении
-- квеста уходил и его лог выполнений — а лог это источник истины для агрегатов,
-- и recalc_profile пересчитывал профиль уже без этих начислений.
-- Решение: меняем правило на on delete set null — сам квест удаляется, но записи
-- в логе остаются (с quest_id = null), и накопленный опыт сохраняется.

-- Пересоздаём внешний ключ с новым правилом удаления. Имя констрейнта — дефолтное,
-- которое Postgres дал при create table (quest_completions_quest_id_fkey).
alter table public.quest_completions
  drop constraint if exists quest_completions_quest_id_fkey;

alter table public.quest_completions
  add constraint quest_completions_quest_id_fkey
  foreign key (quest_id) references public.quests (id) on delete set null;

-- delete_quest переопределяем с новым комментарием (тело то же — recalc_profile
-- теперь пересчитывает из сохранённого лога, агрегаты не меняются).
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
