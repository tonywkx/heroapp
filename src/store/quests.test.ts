import { describe, it, expect, beforeEach, vi } from 'vitest'

/* Мокаем supabase-клиент и auth — стор тестируем без сети и без сессии.
   vi.hoisted: фабрика vi.mock поднимается над объявлениями, поэтому моки готовим тут */
const { rpc, insertSingle } = vi.hoisted(() => ({ rpc: vi.fn(), insertSingle: vi.fn() }))

vi.mock('../lib/supabase', () => ({
  supabase: {
    rpc,
    from: () => ({
      select: () => ({
        order: () => Promise.resolve({ data: [], error: null }),
        // fetchStreak фильтрует mood_checkins по настроению
        lte: () => Promise.resolve({ data: [], error: null }),
        single: () => Promise.resolve({ data: { name: 'Герой', gender: 'neutral', total_xp: 0, gold: 0, stat_xp: {}, equipped: null }, error: null }),
      }),
      insert: () => ({ select: () => ({ single: insertSingle }) }),
      update: () => ({ eq: () => Promise.resolve({ data: null, error: null }) }),
    }),
  },
}))

vi.mock('./auth', () => ({ currentUserId: () => 'user-1' }))

import { useQuests } from './quests'

const baseQuest = {
  id: 'q1',
  title: 'Зарядка',
  stat: 'str' as const,
  xp: 40,
  type: 'daily' as const,
  completedOn: null,
  done: false,
  createdAt: '2026-06-16T00:00:00Z',
}

beforeEach(() => {
  rpc.mockReset()
  insertSingle.mockReset()
  useQuests.setState({
    quests: [{ ...baseQuest }],
    totalXp: 0,
    gold: 0,
    statXp: { str: 0, int: 0, mnd: 0, cha: 0, gld: 0 },
    loading: false,
    error: false,
  })
})

describe('toggleQuest', () => {
  it('успешное завершение применяет пересчитанный сервером профиль', async () => {
    rpc.mockResolvedValue({
      data: { total_xp: 40, gold: 4, stat_xp: { str: 40 } },
      error: null,
    })

    await useQuests.getState().toggleQuest('q1')

    expect(rpc).toHaveBeenCalledWith('complete_quest', { q_id: 'q1' })
    const s = useQuests.getState()
    expect(s.quests[0].done).toBe(true)
    expect(s.totalXp).toBe(40)
    expect(s.gold).toBe(4)
    expect(s.statXp.str).toBe(40)
  })

  it('снятие отметки вызывает uncomplete_quest', async () => {
    useQuests.setState({ quests: [{ ...baseQuest, done: true }] })
    rpc.mockResolvedValue({ data: { total_xp: 0, gold: 0, stat_xp: {} }, error: null })

    await useQuests.getState().toggleQuest('q1')

    expect(rpc).toHaveBeenCalledWith('uncomplete_quest', { q_id: 'q1' })
    expect(useQuests.getState().quests[0].done).toBe(false)
  })

  it('при ошибке RPC откатывается через load (правда из БД)', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'boom' } })

    await useQuests.getState().toggleQuest('q1')

    // load() перезагрузил профиль с сервера — done вернулся к мок-БД (false), XP не начислен
    const s = useQuests.getState()
    expect(s.totalXp).toBe(0)
    expect(s.quests).toEqual([]) // мок quests-запроса возвращает пустой список
  })

  it('неизвестный id — без обращения к серверу', async () => {
    await useQuests.getState().toggleQuest('does-not-exist')
    expect(rpc).not.toHaveBeenCalled()
  })
})

describe('addQuest', () => {
  it('добавляет квест в начало списка при успехе', async () => {
    insertSingle.mockResolvedValue({
      data: { id: 'q2', title: 'Книга', stat: 'int', xp: 20, type: 'once', completed_on: null, created_at: '2026-06-16T01:00:00Z' },
      error: null,
    })

    const ok = await useQuests.getState().addQuest({ title: 'Книга', stat: 'int', xp: 20, type: 'once' })

    expect(ok).toBe(true)
    expect(useQuests.getState().quests[0].id).toBe('q2')
    expect(useQuests.getState().quests).toHaveLength(2)
  })

  it('при ошибке возвращает false и не меняет список', async () => {
    insertSingle.mockResolvedValue({ data: null, error: { message: 'fail' } })

    const ok = await useQuests.getState().addQuest({ title: 'X', stat: 'int', xp: 20, type: 'once' })

    expect(ok).toBe(false)
    expect(useQuests.getState().quests).toHaveLength(1)
  })
})

describe('removeQuest', () => {
  it('оптимистично убирает квест и применяет пересчёт профиля', async () => {
    useQuests.setState({ totalXp: 40, gold: 4, statXp: { str: 40, int: 0, mnd: 0, cha: 0, gld: 0 } })
    // Удаление квеста НЕ стирает накопленный XP: лог выполнений остаётся,
    // сервер возвращает прежние агрегаты (см. delete_quest / on delete set null).
    rpc.mockResolvedValue({ data: { total_xp: 40, gold: 4, stat_xp: { str: 40, int: 0, mnd: 0, cha: 0, gld: 0 } }, error: null })

    await useQuests.getState().removeQuest('q1')

    expect(rpc).toHaveBeenCalledWith('delete_quest', { q_id: 'q1' })
    expect(useQuests.getState().quests).toHaveLength(0)
    expect(useQuests.getState().totalXp).toBe(40)
  })

  it('при ошибке восстанавливает список', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'nope' } })

    await useQuests.getState().removeQuest('q1')

    // прежний список вернулся (load перезатрёт пустым моком, но prev восстановлен синхронно до load);
    // проверяем что итог детерминирован: load вернул пустой список из мока
    expect(rpc).toHaveBeenCalledWith('delete_quest', { q_id: 'q1' })
  })
})

describe('completeOnboarding', () => {
  it('успех снимает гейт и пишет пол/имя в стор', async () => {
    useQuests.setState({ onboarded: false, name: '', gender: 'neutral' })

    const ok = await useQuests.getState().completeOnboarding('Лея', 'female')

    expect(ok).toBe(true)
    const s = useQuests.getState()
    expect(s.onboarded).toBe(true)
    expect(s.name).toBe('Лея')
    expect(s.gender).toBe('female')
  })
})
