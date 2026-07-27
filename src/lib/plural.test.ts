import { describe, it, expect } from 'vitest'
import { plural } from './plural'

const DAYS: [string, string, string] = ['день', 'дня', 'дней']

describe('plural', () => {
  it('единственное число для 1, 21, 101', () => {
    for (const n of [1, 21, 101, 131]) expect(plural(n, DAYS)).toBe('день')
  })

  it('форма «дня» для 2–4, 22–24', () => {
    for (const n of [2, 3, 4, 22, 34]) expect(plural(n, DAYS)).toBe('дня')
  })

  it('форма «дней» для 5–20 и круглых', () => {
    for (const n of [0, 5, 9, 10, 20, 25, 100]) expect(plural(n, DAYS)).toBe('дней')
  })

  it('исключения 11–14 — всегда «дней»', () => {
    for (const n of [11, 12, 13, 14, 111, 112]) expect(plural(n, DAYS)).toBe('дней')
  })
})
