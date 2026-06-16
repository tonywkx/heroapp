import { describe, it, expect } from 'vitest'
import {
  STATS,
  STAT_LIST,
  xpForLevel,
  levelFromXp,
  titleForLevel,
  totalXpForLevel,
} from './stats'

describe('STATS', () => {
  it('содержит ровно 5 статов с уникальными русскими именами', () => {
    expect(STAT_LIST).toHaveLength(5)
    const labels = STAT_LIST.map((s) => s.label)
    expect(new Set(labels).size).toBe(5)
  })

  it('id ключа совпадает с id определения', () => {
    for (const [key, def] of Object.entries(STATS)) {
      expect(def.id).toBe(key)
    }
  })
})

describe('xpForLevel', () => {
  it('реализует формулу 100 * level^1.5 (округление)', () => {
    expect(xpForLevel(1)).toBe(100)
    expect(xpForLevel(4)).toBe(800) // 100 * 8
    expect(xpForLevel(9)).toBe(2700) // 100 * 27
  })

  it('строго возрастает с уровнем', () => {
    for (let l = 1; l < 30; l++) {
      expect(xpForLevel(l + 1)).toBeGreaterThan(xpForLevel(l))
    }
  })
})

describe('levelFromXp', () => {
  it('0 XP — это 1 уровень в самом начале', () => {
    expect(levelFromXp(0)).toEqual({ level: 1, intoLevel: 0, needed: xpForLevel(1) })
  })

  it('ровно на пороге уровня переводит на следующий с нулём прогресса', () => {
    const need1 = xpForLevel(1)
    expect(levelFromXp(need1)).toMatchObject({ level: 2, intoLevel: 0 })
  })

  it('на 1 XP меньше порога — ещё прошлый уровень', () => {
    const need1 = xpForLevel(1)
    expect(levelFromXp(need1 - 1)).toMatchObject({ level: 1, intoLevel: need1 - 1 })
  })

  it('round-trip: totalXpForLevel(L) даёт начало уровня L с нулём прогресса', () => {
    for (const L of [2, 3, 5, 10, 25]) {
      const r = levelFromXp(totalXpForLevel(L))
      expect(r.level).toBe(L)
      expect(r.intoLevel).toBe(0)
    }
  })

  it('intoLevel всегда меньше needed', () => {
    for (const xp of [50, 100, 350, 1234, 9999]) {
      const r = levelFromXp(xp)
      expect(r.intoLevel).toBeLessThan(r.needed)
      expect(r.intoLevel).toBeGreaterThanOrEqual(0)
    }
  })
})

describe('totalXpForLevel', () => {
  it('уровень 1 = 0 накопленного XP', () => {
    expect(totalXpForLevel(1)).toBe(0)
  })

  it('уровень N = сумма порогов уровней 1..N-1', () => {
    expect(totalXpForLevel(3)).toBe(xpForLevel(1) + xpForLevel(2))
  })
})

describe('titleForLevel', () => {
  it('низкие уровни — Новичок', () => {
    expect(titleForLevel(1)).toBe('Новичок')
    expect(titleForLevel(2)).toBe('Новичок')
  })

  it('берёт наибольший подходящий титул на границе', () => {
    expect(titleForLevel(3)).toBe('Искатель приключений')
    expect(titleForLevel(5)).toBe('Боец рутины')
  })

  it('очень высокий уровень — последний титул', () => {
    expect(titleForLevel(100)).toBe('Властелин жизни')
  })
})
