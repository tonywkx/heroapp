import { describe, it, expect, vi, afterEach } from 'vitest'
import {
  MOODS,
  avatarMoodFromCheckin,
  supportPhrase,
  dayKey,
  lastDays,
} from './mood'

afterEach(() => vi.useRealTimers())

describe('MOODS', () => {
  it('шкала 1..5 по порядку', () => {
    expect(MOODS.map((m) => m.value)).toEqual([1, 2, 3, 4, 5])
  })
})

describe('avatarMoodFromCheckin', () => {
  it('без чек-ина (null) — бодрый happy', () => {
    expect(avatarMoodFromCheckin(null)).toBe('happy')
  })

  it('1:1 со шкалой настроения', () => {
    expect(avatarMoodFromCheckin(1)).toBe('drained')
    expect(avatarMoodFromCheckin(2)).toBe('down')
    expect(avatarMoodFromCheckin(3)).toBe('neutral')
    expect(avatarMoodFromCheckin(4)).toBe('happy')
    expect(avatarMoodFromCheckin(5)).toBe('hyped')
  })

  it('значение вне шкалы — нейтральное лицо', () => {
    expect(avatarMoodFromCheckin(99)).toBe('neutral')
  })
})

describe('supportPhrase', () => {
  it('возвращает фразу для каждого настроения 1..5', () => {
    for (const m of [1, 2, 3, 4, 5]) {
      expect(supportPhrase(m)).toBeTruthy()
    }
  })

  it('неизвестное настроение — нейтральная фраза (как для 3)', () => {
    expect(supportPhrase(0)).toBe(supportPhrase(3))
  })
})

describe('dayKey', () => {
  it('форматирует переданную дату как YYYY-MM-DD', () => {
    expect(dayKey(new Date(2026, 2, 9))).toBe('2026-03-09')
  })
})

describe('lastDays', () => {
  it('возвращает n дней по возрастанию, последний — сегодня', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 5, 16, 12, 0))
    const days = lastDays(7)
    expect(days).toHaveLength(7)
    expect(dayKey(days[6])).toBe('2026-06-16')
    expect(dayKey(days[0])).toBe('2026-06-10')
    // строго по возрастанию
    for (let i = 1; i < days.length; i++) {
      expect(days[i].getTime()).toBeGreaterThan(days[i - 1].getTime())
    }
  })
})
