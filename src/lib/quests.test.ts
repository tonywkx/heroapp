import { describe, it, expect, vi, afterEach } from 'vitest'
import {
  todayKey,
  isQuestDoneToday,
  currentStreak,
  DIFFICULTIES,
  MAX_REST_BRIDGE,
  STREAK_WINDOW_DAYS,
} from './quests'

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

  it('день отдыха (низкое настроение) мостит пропуск — стрик не рвётся', () => {
    freezeToday()
    // сегодня и позавчера активны, вчера пропуск, но вчера — день отдыха
    const days = new Set(['2026-06-16', '2026-06-14'])
    const rest = new Set(['2026-06-15'])
    expect(currentStreak(days, rest)).toBe(2) // 16 + 14, отдых не добавляет
  })

  it('день отдыха не добавляет к стрику, только мост', () => {
    freezeToday()
    const days = new Set(['2026-06-16', '2026-06-15'])
    const rest = new Set(['2026-06-16']) // сегодня и активен, и помечен отдыхом
    // активность приоритетна: считается как активный день, не теряется
    expect(currentStreak(days, rest)).toBe(2)
  })

  it('пропуск без дня отдыха по-прежнему рвёт стрик', () => {
    freezeToday()
    const days = new Set(['2026-06-16', '2026-06-14'])
    const rest = new Set(['2026-06-13']) // отдых не на дне пропуска (15-е)
    expect(currentStreak(days, rest)).toBe(1)
  })

  it('только дни отдыха без активности — стрик 0', () => {
    freezeToday()
    const rest = new Set(['2026-06-16', '2026-06-15'])
    expect(currentStreak(new Set(), rest)).toBe(0)
  })

  it('мостит подряд не больше MAX_REST_BRIDGE дней отдыха', () => {
    freezeToday()
    // сегодня активно, дальше 2 дня отдыха подряд (в пределах моста), потом снова активность
    const days = new Set(['2026-06-16', '2026-06-13'])
    const rest = new Set(['2026-06-15', '2026-06-14'])
    expect(MAX_REST_BRIDGE).toBe(2)
    expect(currentStreak(days, rest)).toBe(2) // 16 + 13
  })

  it('длинная череда дней отдыха НЕ склеивает стрик через большую дыру', () => {
    freezeToday()
    // 3 дня отдыха подряд — больше моста, активность за ними уже не приклеивается
    const days = new Set(['2026-06-16', '2026-06-12'])
    const rest = new Set(['2026-06-15', '2026-06-14', '2026-06-13'])
    expect(currentStreak(days, rest)).toBe(1) // только сегодня
  })

  it('мост восстанавливается после активного дня', () => {
    freezeToday()
    // отдых(15) → актив(14) сбрасывает счётчик → отдых(13) → актив(12)
    const days = new Set(['2026-06-16', '2026-06-14', '2026-06-12'])
    const rest = new Set(['2026-06-15', '2026-06-13'])
    expect(currentStreak(days, rest)).toBe(3) // 16 + 14 + 12
  })

  it('не уходит назад дальше горизонта окна', () => {
    freezeToday()
    // непрерывная активность длиннее окна — стрик упирается в горизонт, а не считает вечно
    const days = new Set(
      Array.from({ length: STREAK_WINDOW_DAYS + 30 }, (_, i) => {
        const d = new Date(2026, 5, 16)
        d.setDate(d.getDate() - i)
        const m = String(d.getMonth() + 1).padStart(2, '0')
        const day = String(d.getDate()).padStart(2, '0')
        return `${d.getFullYear()}-${m}-${day}`
      }),
    )
    expect(currentStreak(days)).toBe(STREAK_WINDOW_DAYS + 1)
  })
})

describe('DIFFICULTIES', () => {
  it('задаёт XP по сложности: изи 20 / норм 40 / босс 80', () => {
    const byId = Object.fromEntries(DIFFICULTIES.map((d) => [d.id, d.xp]))
    expect(byId).toEqual({ easy: 20, normal: 40, boss: 80 })
  })
})
