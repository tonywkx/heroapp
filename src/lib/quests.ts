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
