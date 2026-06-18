import { describe, it, expect } from 'vitest'
import { isCareMode, restDays, RECOVERY_PRESET } from './care'
import type { MoodEntry } from '../store/mood'

const m = (day: string, mood: number): MoodEntry => ({ day, mood })

describe('isCareMode', () => {
  it('пустая история — нет', () => {
    expect(isCareMode([])).toBe(false)
  })

  it('один низкий чек-ин — мало (нужно 2 подряд)', () => {
    expect(isCareMode([m('2026-06-16', 1)])).toBe(false)
  })

  it('2 последних дня подряд ≤ «так себе» — да', () => {
    expect(isCareMode([m('2026-06-15', 2), m('2026-06-16', 1)])).toBe(true)
  })

  it('последние свежие низкие, даже если раньше было хорошо', () => {
    const h = [m('2026-06-12', 5), m('2026-06-15', 2), m('2026-06-16', 2)]
    expect(isCareMode(h)).toBe(true)
  })

  it('последний день хороший — спад прерван, нет', () => {
    // вчера было тяжело, но сегодня уже «хорошо» → заботу не навязываем
    const h = [m('2026-06-15', 1), m('2026-06-16', 4)]
    expect(isCareMode(h)).toBe(false)
  })

  it('низкие дни не подряд (через хороший) — нет', () => {
    const h = [m('2026-06-14', 1), m('2026-06-15', 4), m('2026-06-16', 2)]
    expect(isCareMode(h)).toBe(false)
  })

  it('порядок в массиве не важен — сортируем по дате', () => {
    const h = [m('2026-06-16', 2), m('2026-06-15', 1)]
    expect(isCareMode(h)).toBe(true)
  })
})

describe('restDays', () => {
  it('берёт только дни с настроением ≤ 2', () => {
    const h = [m('2026-06-14', 1), m('2026-06-15', 3), m('2026-06-16', 2)]
    const days = restDays(h)
    expect(days.has('2026-06-14')).toBe(true)
    expect(days.has('2026-06-16')).toBe(true)
    expect(days.has('2026-06-15')).toBe(false)
  })
})

describe('RECOVERY_PRESET', () => {
  it('лёгкий разовый квест на Гармонию', () => {
    expect(RECOVERY_PRESET).toMatchObject({ stat: 'mnd', difficulty: 'easy', type: 'once' })
  })
})
