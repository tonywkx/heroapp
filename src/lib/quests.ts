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
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/** Выполнен ли квест сегодня. Дейлик на новый день снова активен. */
export function isQuestDoneToday(completedOn: string | null): boolean {
  return completedOn === todayKey()
}

/** YYYY-MM-DD за N дней назад от сегодня */
function dayKeyAgo(daysAgo: number): string {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/**
 * Длина текущего стрика по множеству активных дней (дни в формате YYYY-MM-DD,
 * когда был выполнен хоть один квест). Считаем подряд назад от сегодня.
 * Стрик не рвётся, если сегодня ещё нет активности, но вчера была — день ещё впереди.
 *
 * `restDays` — «дни отдыха» (честно отмеченное низкое настроение): такой день в
 * прошлом НЕ рвёт стрик и НЕ добавляет к нему — просто мост через пропуск. Это
 * принцип «не наказываем за паузу» (CLAUDE.md), а не способ накрутки: день отдыха
 * должен быть отмечен чек-ином.
 */
export function currentStreak(
  activeDays: Set<string>,
  restDays: Set<string> = new Set(),
): number {
  let streak = 0
  // если сегодня пусто, начинаем отсчёт со вчера (день не считается пропущенным до конца суток)
  const start = activeDays.has(dayKeyAgo(0)) ? 0 : 1
  for (let i = start; ; i++) {
    const day = dayKeyAgo(i)
    if (activeDays.has(day)) streak++
    else if (restDays.has(day)) continue // день отдыха — мост, не рвёт и не считается
    else break
  }
  return streak
}
