# heroapp — жизнь как RPG

Название приложения — `heroapp`, всегда строчными буквами, даже в заголовках
(в UI вместе с font-display использовать класс `lowercase`, не `uppercase`).

PWA-приложение: реальные дела = квесты, за выполнение — XP в один из 5 статов,
прокачка уровня персонажа, награды, забота о ментальном здоровье (mood check-in,
анти-выгорание). Стиль — яркий мультяшный «как Fortnite». UI на русском.

## Стек

- React 19 + TypeScript + Vite, Tailwind CSS v4 (токены в `@theme` в `src/index.css`)
- Framer Motion (анимации), Zustand (стейт)
- Supabase — auth + Postgres (этап 2)
- Шрифты через @fontsource: Unbounded (display), Nunito (body)

## Команды

- `npm run dev` — dev-сервер
- `npm run build` — tsc + сборка (запускать для проверки перед коммитом)
- `node scripts/gen-icons.mjs` — перегенерить PWA-иконки из `scripts/icon-source.svg`

## PWA

Установка на телефон через vite-plugin-pwa (`registerType: autoUpdate`). Манифест и
service worker настроены в `vite.config.ts`; иконки в `public/pwa-*.png` (+ maskable,
apple-touch). Данные Supabase офлайн НЕ кэшируем — кэшируется только оболочка SPA.

## Деплой и добавление фич (чтобы не ронять прод)

Прод — GitHub Pages на `https://heroapp.ru`. `push`/мерж в `main` → автодеплой
(`.github/workflows/deploy.yml`), который СНАЧАЛА гоняет тесты — красный тест/сборка
останавливают деплой, в проде остаётся прошлая версия. На каждый PR — отдельный CI
(`.github/workflows/ci.yml`): lint + тесты + сборка.

Порядок выката фичи:
1. Ветка `feat/...`, работа и коммиты в неё (пуш в ветку прод НЕ трогает).
2. PR в `main` — дождаться зелёного CI.
3. Локально `npm run dev` + прокликать то, что тесты не покрывают (UI, интеграция).
4. **Если фича меняет схему Supabase** — СНАЧАЛА накатить SQL в Supabase, ПОТОМ
   мержить код. Миграции аддитивные (`add column ... default`, `if not exists`),
   чтобы старый фронт не падал в момент выката. Миграции класть в `supabase/migrations/`.
5. Мерж в `main` = осознанный выкат в прод.

Секреты сборки (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) — в GitHub repo
Secrets, не в коде. Новый прод-домен надо добавлять в Supabase → Authentication →
URL Configuration, иначе вход не работает.

## Дизайн-система (обязательно для любого UI)

Направление: «лобби игры в сумерках» — тёмный фиолетовый фон, неоновые цвета статов.

- Цвета только из токенов в `src/index.css`: `void` (фон), `panel`/`panel-deep`
  (поверхности), `ink` (обводки/тени), `frost`/`mist` (текст), `sunburst` (XP/золото),
  и цвета статов: `blaze` (STR), `sky` (INT), `grape` (MND), `volt` (CHA), `tang` (GLD).
  Никаких произвольных hex в компонентах — для SVG брать hex из `STATS[...].hex`.
- В UI статы называем русскими именами из `STATS[...].label` (Здоровье, Развитие,
  Гармония, Общение, Деньги) + эмодзи; коды STR/INT/... в интерфейсе не показываем.
- Signature-стиль: каждая карточка/кнопка — «стикер»: утилиты `sticker` / `sticker-sm`
  (толстая ink-обводка + жёсткая смещённая тень). Глянец — утилита `gloss`.
- Шрифты: `font-display` (Unbounded) для заголовков, цифр, кнопок — uppercase;
  `font-body` (Nunito) для текста.
- Заголовки секций: `font-display text-sm font-extrabold uppercase text-mist`.
- Анимации: Framer Motion; нажатие кнопки «вдавливает» стикер (y+3, тень уменьшается).
  Уважать prefers-reduced-motion (уже в index.css).
- Тексты UI: русский, разговорный игровой тон без канцелярита («Квест выполнен!»,
  «+40 XP»). Кнопка называет действие точно.

## Доменная модель

- 5 статов: см. `src/lib/stats.ts` (`STATS`, тип `StatId`). Всё, что касается статов,
  идёт через этот модуль.
- Формула уровня: `xpForLevel(level) = 100 * level^1.5`, подсчёт — `levelFromXp()`.
- Квесты: типы и сложности в `src/lib/quests.ts` (XP задаёт сложность: изи 20 /
  норм 40 / босс 80), состояние — Zustand-стор `src/store/quests.ts`.
- XP/золото/stat_xp — ПРОИЗВОДНЫЕ: их считает сервер (RPC `complete_quest` /
  `uncomplete_quest` / `delete_quest` → `recalc_profile` пересчитывает из
  `quest_completions`). Клиент НЕ пишет агрегаты профиля напрямую и не дублирует
  формулу золота — только показывает результат RPC. Источник истины — лог выполнений.
- Дейлики: «выполнено» = `completed_on == сегодня` (хелпер `isQuestDoneToday`),
  поэтому на новый день дейлик снова активен без cron. Лог за прошлые дни не трётся.
- Supabase: клиент в `src/lib/supabase.ts` (ключи из `.env.local`, см. `.env.example`),
  схема, RPC и RLS — `supabase/schema.sql`. Auth: email+пароль, Zustand-стор
  `src/store/auth.ts` (id юзера — через `currentUserId()`), профиль создаётся
  триггером при регистрации. Без ключей приложение показывает SetupGuide.
- Принцип: НЕ наказываем за пропуски (не отнимаем HP/XP) — пропуск просто
  замораживает стрик. Анти-выгорание: перекос статов → квесты на восстановление.

## Структура

- `src/components/ui/` — примитивы дизайн-системы (Card, Button, XPBar, StatChip, LevelBadge)
- `src/components/` — доменные компоненты (Avatar, StatRadar, …)
- `src/lib/` — чистая логика без React (statы, XP, квесты, supabase-клиент)
- `src/store/` — Zustand-сторы (auth, quests)
- `src/pages/` — экраны (Dashboard, …)
- `Avatar` — чёрный ящик: внутри сейчас SVG-человечек (чиби), позже 3D; интерфейс
  (`mood`, `gender`, `size`) менять нельзя без согласования. `gender` (female/male/
  neutral) хранится в profiles, выбирается при регистрации, влияет на причёску/силуэт.

## Конвенции

- Компоненты — именованные экспорты, функциональные, пропсы типизировать interface'ом.
- Никаких новых UI-библиотек и CSS-файлов — только Tailwind-классы и токены.
- Комментарии в коде — по-русски, только там, где код сам не объясняет ограничение.
