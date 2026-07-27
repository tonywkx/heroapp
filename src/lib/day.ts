/**
 * Ключ дня — локальная дата в формате YYYY-MM-DD (как хранит Postgres `date`).
 * Один формат на всё приложение: quest_completions.day, mood_checkins.day,
 * quests.completed_on. Считаем именно по локальному времени, а не по UTC —
 * «сегодня» для игрока это его календарный день, а не день по Гринвичу.
 */
export function dayKey(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Ключ дня за `daysAgo` дней до сегодня (0 — сегодня). */
export function dayKeyAgo(daysAgo: number): string {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  return dayKey(d)
}

/** Последние n дней (включая сегодня), от старых к новым */
export function lastDays(n: number): Date[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (n - 1 - i))
    return d
  })
}
