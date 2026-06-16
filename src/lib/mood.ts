import type { AvatarMood } from '../components/avatar-shared'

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

/** Локальная дата в формате YYYY-MM-DD — ключ дня для mood_checkins */
export function dayKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Последние n дней (включая сегодня), от старых к новым */
export function lastDays(n: number): Date[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (n - 1 - i))
    return d
  })
}
