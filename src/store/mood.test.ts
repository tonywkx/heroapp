import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

const { upsert, selectResult } = vi.hoisted(() => ({
  upsert: vi.fn(),
  /* результат чтения истории — тесты подменяют под свой сценарий */
  selectResult: { current: { data: [] as unknown, error: null as unknown } },
}))

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        gte: () => ({
          order: () => Promise.resolve(selectResult.current),
        }),
      }),
      upsert,
    }),
  },
}))

vi.mock('./auth', () => ({ currentUserId: () => 'user-1' }))

import { useMood } from './mood'
import { dayKey } from '../lib/mood'

beforeEach(() => {
  upsert.mockReset()
  selectResult.current = { data: [], error: null }
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 5, 16, 10, 0))
  useMood.setState({ todayMood: null, history: [], loading: false, error: false })
})

afterEach(() => vi.useRealTimers())

describe('checkIn', () => {
  it('оптимистично ставит настроение на сегодня', async () => {
    upsert.mockResolvedValue({ error: null })

    await useMood.getState().checkIn(4)

    const today = dayKey(new Date())
    const s = useMood.getState()
    expect(s.todayMood).toBe(4)
    expect(s.history).toContainEqual({ day: today, mood: 4 })
    expect(upsert).toHaveBeenCalledWith(
      { user_id: 'user-1', mood: 4, day: today },
      { onConflict: 'user_id,day' },
    )
  })

  it('повторный чек-ин за сегодня заменяет запись, а не дублирует', async () => {
    upsert.mockResolvedValue({ error: null })
    const today = dayKey(new Date())

    await useMood.getState().checkIn(2)
    await useMood.getState().checkIn(5)

    const todayEntries = useMood.getState().history.filter((h) => h.day === today)
    expect(todayEntries).toHaveLength(1)
    expect(todayEntries[0].mood).toBe(5)
    expect(useMood.getState().todayMood).toBe(5)
  })

  it('сохраняет записи за другие дни', async () => {
    upsert.mockResolvedValue({ error: null })
    useMood.setState({ history: [{ day: '2026-06-15', mood: 3 }] })

    await useMood.getState().checkIn(5)

    expect(useMood.getState().history).toContainEqual({ day: '2026-06-15', mood: 3 })
  })

  it('при ошибке записи откатывает оптимистичное состояние', async () => {
    upsert.mockResolvedValue({ error: { message: 'offline' } })
    /* до чек-ина сегодня уже стояло «норм» — после сбоя должно остаться оно */
    const today = dayKey(new Date())
    useMood.setState({ history: [{ day: today, mood: 3 }], todayMood: 3 })

    const ok = await useMood.getState().checkIn(5)

    expect(ok).toBe(false)
    expect(useMood.getState().todayMood).toBe(3)
    expect(useMood.getState().history).toEqual([{ day: today, mood: 3 }])
  })

  it('сбой чек-ина НЕ включает error: режим заботы не должен пропасть', async () => {
    upsert.mockResolvedValue({ error: { message: 'offline' } })
    /* сеть отказала: неудачный load() выставил бы error:true и выключил режим
       заботы ровно тем, у кого низкое настроение — этого делать нельзя */
    selectResult.current = { data: null, error: { message: 'offline' } }
    useMood.setState({ history: [{ day: '2026-06-15', mood: 1 }], error: false })

    await useMood.getState().checkIn(1)

    expect(useMood.getState().error).toBe(false)
    expect(useMood.getState().history).toEqual([{ day: '2026-06-15', mood: 1 }])
  })

  it('успешный чек-ин возвращает true', async () => {
    upsert.mockResolvedValue({ error: null })
    expect(await useMood.getState().checkIn(4)).toBe(true)
  })
})

describe('load', () => {
  it('ошибка чтения ставит флаг error, а не «пустую историю»', async () => {
    selectResult.current = { data: null, error: { message: 'network' } }

    await useMood.getState().load()

    const s = useMood.getState()
    expect(s.error).toBe(true)
    expect(s.loading).toBe(false)
  })

  it('успешная загрузка снимает error и заполняет историю', async () => {
    const today = dayKey(new Date())
    selectResult.current = { data: [{ day: today, mood: 4 }], error: null }

    await useMood.getState().load()

    const s = useMood.getState()
    expect(s.error).toBe(false)
    expect(s.todayMood).toBe(4)
    expect(s.history).toHaveLength(1)
  })
})
