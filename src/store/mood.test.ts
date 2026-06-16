import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

const { upsert } = vi.hoisted(() => ({ upsert: vi.fn() }))

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        gte: () => ({
          order: () => Promise.resolve({ data: [], error: null }),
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
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 5, 16, 10, 0))
  useMood.setState({ todayMood: null, history: [], loading: false })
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
})
