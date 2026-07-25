-- Индексы под реальные запросы приложения. Без них каждый вход в приложение —
-- seq scan по всем строкам таблицы: на сотне юзеров незаметно, на тысячах уже нет.
-- Миграция аддитивная и безопасная: только создание индексов, старый фронт не ломает.

-- Список квестов: where user_id = ... order by created_at desc (store/quests.ts load)
create index if not exists quests_user_created_idx
  on public.quests (user_id, created_at desc);

-- Стрик и recalc_profile: агрегаты и выборка окна дней по юзеру
create index if not exists quest_completions_user_day_idx
  on public.quest_completions (user_id, day);

-- История настроения за окно дней + поиск дней отдыха
create index if not exists mood_checkins_user_day_idx
  on public.mood_checkins (user_id, day);
