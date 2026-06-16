import { describe, it, expect } from 'vitest'
import { balanceHint } from './balance'
import type { StatId } from './stats'

/** Удобный конструктор statXp с нулями по умолчанию */
function xp(partial: Partial<Record<StatId, number>>): Record<StatId, number> {
  return { str: 0, int: 0, mnd: 0, cha: 0, gld: 0, ...partial }
}

describe('balanceHint', () => {
  it('мало суммарного XP (< 200) — подсказки нет', () => {
    // сильный перекос, но прогресса ещё мало
    expect(balanceHint(xp({ str: 100, int: 0 }))).toBeNull()
  })

  it('ровный билд — подсказки нет', () => {
    expect(balanceHint(xp({ str: 80, int: 80, mnd: 80, cha: 80, gld: 80 }))).toBeNull()
  })

  it('отстающий чуть выше четверти лидера — ещё ровно, подсказки нет', () => {
    // min/max = 120/400 = 0.3 > 0.25 → билд считается достаточно ровным
    const hint = balanceHint(xp({ str: 400, int: 120, mnd: 120, cha: 120, gld: 120 }))
    expect(hint).toBeNull()
  })

  it('отстающий ровно на четверти лидера (0.25) — уже перекос, подсказка есть', () => {
    // граница: 0.25 не больше 0.25, значит условие «ровно» срабатывает как перекос
    const hint = balanceHint(xp({ str: 400, int: 100, mnd: 100, cha: 100, gld: 100 }))
    expect(hint).not.toBeNull()
  })

  it('заметный перекос — подсказка на самый отстающий стат', () => {
    const hint = balanceHint(xp({ str: 400, int: 200, mnd: 200, cha: 200, gld: 10 }))
    expect(hint).not.toBeNull()
    expect(hint!.stat).toBe('gld')
    expect(hint!.message).toContain('Деньги')
  })

  it('особый текст про отдых, когда отстаёт Гармония (mnd)', () => {
    const hint = balanceHint(xp({ str: 400, int: 300, mnd: 10, cha: 300, gld: 300 }))
    expect(hint!.stat).toBe('mnd')
    expect(hint!.message).toContain('отдых')
  })

  it('все нули — подсказки нет (нет прогресса)', () => {
    expect(balanceHint(xp({}))).toBeNull()
  })
})
