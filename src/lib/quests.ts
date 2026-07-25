import { dayKey, dayKeyAgo } from './day'
import type { StatId } from './stats'

export type QuestType = 'once' | 'daily'

export interface Quest {
  id: string
  title: string
  stat: StatId
  xp: number
  type: QuestType
  /** Дата последнего выполнения (YYYY-MM-DD) или null */
  completedOn: string | null
  /** Выполнен сегодня — производное от completedOn */
  done: boolean
  createdAt: string
}

/** Сложность задаёт награду — игрок не вводит XP руками */
export const DIFFICULTIES = [
  { id: 'easy', label: 'Изи', emoji: '🍃', xp: 20 },
  { id: 'normal', label: 'Норм', emoji: '⚔️', xp: 40 },
  { id: 'boss', label: 'Босс', emoji: '🔥', xp: 80 },
] as const

export type DifficultyId = (typeof DIFFICULTIES)[number]['id']

/** Типы повторения квеста для формы создания */
export const QUEST_TYPES = [
  { id: 'once', label: '🎯 Разовый' },
  { id: 'daily', label: '🔁 Дейлик' },
] as const satisfies ReadonlyArray<{ id: QuestType; label: string }>

/** Локальная дата в формате YYYY-MM-DD (как хранит Postgres date) */
export function todayKey(): string {
  return dayKey()
}

/** Выполнен ли квест сегодня. Дейлик на новый день снова активен. */
export function isQuestDoneToday(completedOn: string | null): boolean {
  return completedOn === todayKey()
}

/**
 * Максимум дней отдыха ПОДРЯД, через которые стрик ещё мостится. Без предела
 * длинная череда низких чек-инов склеивала бы активность через сколь угодно
 * большую дыру — стрик переставал бы что-либо значить.
 */
export const MAX_REST_BRIDGE = 2

/**
 * Окно (в днях), за которое грузим лог выполнений и чек-ины для стрика.
 * Стрик непрерывен от сегодня, поэтому тянуть всю историю за всё время не нужно —
 * запрос иначе рос бы линейно и навсегда. 90 дней с запасом покрывают любой
 * реальный стрик; всё, что длиннее, упрётся в горизонт и покажет 90.
 *
 * Столько дней просматривает currentStreak. Запрос в fetchStreak берёт на день
 * шире (отсчёт может стартовать со вчера) — окно загрузки обязано покрывать всё,
 * что способен просмотреть цикл, иначе стрик тихо занижается.
 */
export const STREAK_WINDOW_DAYS = 90

/**
 * Длина текущего стрика по множеству активных дней (дни в формате YYYY-MM-DD,
 * когда был выполнен хоть один квест). Считаем подряд назад от сегодня.
 * Стрик не рвётся, если сегодня ещё нет активности, но вчера была — день ещё впереди.
 *
 * `restDays` — «дни отдыха» (честно отмеченное низкое настроение): такой день в
 * прошлом НЕ рвёт стрик и НЕ добавляет к нему — просто мост через пропуск. Это
 * принцип «не наказываем за паузу» (CLAUDE.md), а не способ накрутки: день отдыха
 * должен быть отмечен чек-ином, и подряд их мостится не больше MAX_REST_BRIDGE —
 * иначе долгая пауза склеивала бы активность через дыру любой длины.
 *
 * `horizonDays` — сколько дней максимум просматриваем. Считаем именно шаги, а не
 * номер дня: при старте со вчера отсчёт сдвинут на день, и граница по номеру
 * («i < horizon») давала бы на день меньше — максимум стрика зависел бы от того,
 * отмечен ли уже сегодняшний день. Дальше горизонта данных всё равно нет:
 * fetchStreak грузит ровно столько дней, сколько может просмотреть цикл.
 */
export function currentStreak(
  activeDays: Set<string>,
  restDays: Set<string> = new Set(),
  horizonDays: number = STREAK_WINDOW_DAYS,
): number {
  let streak = 0
  /* сколько дней отдыха подряд уже промостили — сбрасывается на активном дне */
  let bridged = 0
  // если сегодня пусто, начинаем отсчёт со вчера (день не считается пропущенным до конца суток)
  const start = activeDays.has(dayKeyAgo(0)) ? 0 : 1
  for (let i = start; i < start + horizonDays; i++) {
    const day = dayKeyAgo(i)
    if (activeDays.has(day)) {
      streak++
      bridged = 0
    } else if (restDays.has(day) && bridged < MAX_REST_BRIDGE) {
      bridged++ // день отдыха — мост, не рвёт и не считается
    } else break
  }
  return streak
}
