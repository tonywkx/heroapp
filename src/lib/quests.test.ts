import { describe, it, expect, vi, afterEach } from 'vitest'
import { todayKey, isQuestDoneToday, DIFFICULTIES } from './quests'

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

describe('DIFFICULTIES', () => {
  it('задаёт XP по сложности: изи 20 / норм 40 / босс 80', () => {
    const byId = Object.fromEntries(DIFFICULTIES.map((d) => [d.id, d.xp]))
    expect(byId).toEqual({ easy: 20, normal: 40, boss: 80 })
  })
})
