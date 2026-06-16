import { describe, it, expect, vi, afterEach } from 'vitest'
import { todayKey, isQuestDoneToday, currentStreak, DIFFICULTIES } from './quests'

afterEach(() => vi.useRealTimers())

describe('todayKey', () => {
  it('форматирует локальную дату как YYYY-MM-DD с ведущими нулями', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 5, 23, 59)) // 5 января, местное время
    expect(todayKey()).toBe('2026-01-05')
  })
})

describe('isQuestDoneToday', () => {
  it('null — никогда не выполнен', () => {
    expect(isQuestDoneToday(null)).toBe(false)
  })

  it('выполнен сегодня — true', () => {
    expect(isQuestDoneToday(todayKey())).toBe(true)
  })

  it('дейлик, выполненный вчера, на новый день снова активен (false)', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 5, 16, 9, 0))
    const yesterday = '2026-06-15'
    expect(isQuestDoneToday(yesterday)).toBe(false)
    // тот же лог за прошлый день не считается выполнением сегодня
    expect(isQuestDoneToday('2026-06-16')).toBe(true)
  })
})

describe('currentStreak', () => {
  // фиксируем «сегодня» = 16 июня 2026
  function freezeToday() {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 5, 16, 12, 0))
  }

  it('пустой лог — стрик 0', () => {
    freezeToday()
    expect(currentStreak(new Set())).toBe(0)
  })

  it('активность сегодня и подряд назад — считает все дни', () => {
    freezeToday()
    const days = new Set(['2026-06-16', '2026-06-15', '2026-06-14'])
    expect(currentStreak(days)).toBe(3)
  })

  it('сегодня пусто, но вчера есть — стрик держится (день ещё впереди)', () => {
    freezeToday()
    const days = new Set(['2026-06-15', '2026-06-14'])
    expect(currentStreak(days)).toBe(2)
  })

  it('разрыв обрывает стрик', () => {
    freezeToday()
    // есть сегодня и позавчера, но вчера пропущено
    const days = new Set(['2026-06-16', '2026-06-14', '2026-06-13'])
    expect(currentStreak(days)).toBe(1)
  })

  it('сегодня и вчера пусто — стрик 0', () => {
    freezeToday()
    const days = new Set(['2026-06-13', '2026-06-12'])
    expect(currentStreak(days)).toBe(0)
  })

  it('только сегодня — стрик 1', () => {
    freezeToday()
    expect(currentStreak(new Set(['2026-06-16']))).toBe(1)
  })
})

describe('DIFFICULTIES', () => {
  it('задаёт XP по сложности: изи 20 / норм 40 / босс 80', () => {
    const byId = Object.fromEntries(DIFFICULTIES.map((d) => [d.id, d.xp]))
    expect(byId).toEqual({ easy: 20, normal: 40, boss: 80 })
  })
})
