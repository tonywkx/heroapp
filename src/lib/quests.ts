import type { StatId } from './stats'

export type QuestType = 'once' | 'daily'

export interface Quest {
  id: string
  title: string
  stat: StatId
  xp: number
  type: QuestType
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

/** Золото за квест — четверть XP, округлённая вверх */
export function goldForXp(xp: number): number {
  return Math.ceil(xp / 4)
}
