import type { AvatarMood } from '../components/Avatar'

/**
 * Чек-ин настроения за день. Живёт в lib (а не в сторе): на него опирается
 * чистая логика (care.ts), а слой store стоит выше и импортирует отсюда.
 */
export interface MoodEntry {
  /** День в формате YYYY-MM-DD */
  day: string
  mood: number
}

/** Сколько дней истории настроения грузим и показываем на мини-графике */
export const MOOD_HISTORY_DAYS = 7

export interface MoodDef {
  /** Значение чек-ина 1–5 */
  value: number
  emoji: string
  /** Подпись на русском */
  label: string
  /** Имя цвета из палитры (tailwind-токен) — для столбиков графика */
  color: string
}

/** Шкала настроения от «выжат» к «огонь»: тёплый тревожный → неоновый зелёный */
export const MOODS: MoodDef[] = [
  { value: 1, emoji: '😫', label: 'Выжат', color: 'blaze' },
  { value: 2, emoji: '😕', label: 'Так себе', color: 'tang' },
  { value: 3, emoji: '😐', label: 'Норм', color: 'sunburst' },
  { value: 4, emoji: '🙂', label: 'Хорошо', color: 'sky' },
  { value: 5, emoji: '🤩', label: 'Огонь!', color: 'volt' },
]

/** Настроение аватара по чек-ину 1–5 (1:1 со шкалой); без чек-ина — бодрый */
const MOOD_TO_AVATAR: Record<number, AvatarMood> = {
  1: 'drained',
  2: 'down',
  3: 'neutral',
  4: 'happy',
  5: 'hyped',
}

export function avatarMoodFromCheckin(mood: number | null): AvatarMood {
  if (mood === null) return 'happy'
  return MOOD_TO_AVATAR[mood] ?? 'neutral'
}

const PHRASES: Record<number, string> = {
  1: 'Отдых — тоже квест. Побереги себя сегодня 💜',
  2: 'Бывает. Один маленький квест — и хватит на сегодня',
  3: 'Ровный день — тоже день. Двигаемся в своём темпе',
  4: 'Отличный настрой! Квесты сегодня сами сдаются',
  5: 'Ты в ударе! Самое время бросить вызов боссу 🔥',
}

export function supportPhrase(mood: number): string {
  return PHRASES[mood] ?? PHRASES[3]
}

/* Ключи дней — общий хелпер lib/day.ts (один формат на всё приложение) */
export { dayKey, lastDays } from './day'
