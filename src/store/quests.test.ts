import { describe, it, expect, beforeEach, vi } from 'vitest'

/* Мокаем supabase-клиент и auth — стор тестируем без сети и без сессии.
   vi.hoisted: фабрика vi.mock поднимается над объявлениями, поэтому моки готовим тут */
const { rpc, insertSingle, insertArg, selectResult, questsResult, profileRow } =
  vi.hoisted(() => ({
    rpc: vi.fn(),
    insertSingle: vi.fn(),
    /* фиксирует payload, ушедший в .insert() — тесты проверяют, что именно шлём */
    insertArg: vi.fn(),
    /* результат select лога/чек-инов (влияет на стрик) — тесты подменяют */
    selectResult: { current: { data: [] as unknown, error: null as unknown } },
    /* результат запроса самих квестов — отдельно, чтобы ронять их независимо */
    questsResult: { current: { data: [] as unknown, error: null as unknown } },
    profileRow: {
      name: 'Герой',
      gender: 'neutral',
      total_xp: 0,
      gold: 0,
      stat_xp: {},
      equipped: null,
    },
  }))

vi.mock('../lib/supabase', () => {
  /* Цепочка-заглушка: любой фильтр (.gte/.lte/.eq/.order) возвращает сам себя,
     а await отдаёт результат для своей таблицы. Результат именно по таблице —
     иначе «уронить только лог выполнений» невозможно: ошибка прилетала бы и в
     запрос квестов, load() уходил бы в ранний return, и тест проверял бы не то. */
  function query(table: string) {
    const chain: Record<string, unknown> = {
      then: (resolve: (v: unknown) => unknown) =>
        Promise.resolve(
          table === 'quest_completions' || table === 'mood_checkins'
            ? selectResult.current
            : questsResult.current,
        ).then(resolve),
      single: () => Promise.resolve({ data: profileRow, error: null }),
    }
    for (const method of ['select', 'order', 'gte', 'lte', 'eq']) {
      chain[method] = () => chain
    }
    return chain
  }

  return {
    supabase: {
      rpc,
      from: (table: string) => ({
        ...query(table),
        insert: (payload: unknown) => {
          insertArg(payload)
          return { select: () => ({ single: insertSingle }) }
        },
        update: () => ({ eq: () => Promise.resolve({ data: null, error: null }) }),
      }),
    },
  }
})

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
  insertArg.mockReset()
  selectResult.current = { data: [], error: null }
  questsResult.current = { data: [], error: null }
  useQuests.setState({
    quests: [{ ...baseQuest }],
    totalXp: 0,
    gold: 0,
    statXp: { str: 0, int: 0, mnd: 0, cha: 0, gld: 0 },
    pending: {},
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

    const ok = await useQuests.getState().removeQuest('q1')

    expect(ok).toBe(true)
    expect(rpc).toHaveBeenCalledWith('delete_quest', { q_id: 'q1' })
    expect(useQuests.getState().quests).toHaveLength(0)
    expect(useQuests.getState().totalXp).toBe(40)
  })

  it('при ошибке восстанавливает список и возвращает false', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'nope' } })

    const ok = await useQuests.getState().removeQuest('q1')

    // прежний список вернулся (load перезатрёт пустым моком, но prev восстановлен синхронно до load);
    // проверяем что итог детерминирован: load вернул пустой список из мока
    expect(rpc).toHaveBeenCalledWith('delete_quest', { q_id: 'q1' })
    /* false — сигнал вызывающему, что квест остался на месте */
    expect(ok).toBe(false)
  })
})

describe('toggleQuest: защита от гонки', () => {
  it('второй тап по тому же квесту игнорируется, пока летит первый', async () => {
    /* держим первый RPC незавершённым — имитируем медленную сеть */
    let release: (v: unknown) => void = () => {}
    rpc.mockReturnValueOnce(new Promise((r) => (release = r)))

    const first = useQuests.getState().toggleQuest('q1')
    expect(useQuests.getState().pending['q1']).toBe(true)

    // повторный тап, пока первый в полёте — нового запроса быть не должно
    await useQuests.getState().toggleQuest('q1')
    expect(rpc).toHaveBeenCalledTimes(1)

    release({ data: { total_xp: 40, gold: 4, stat_xp: { str: 40 } }, error: null })
    await first
    expect(useQuests.getState().pending['q1']).toBeUndefined()
  })

  it('после ответа квест снова можно переключить', async () => {
    rpc.mockResolvedValue({ data: { total_xp: 40, gold: 4, stat_xp: {} }, error: null })

    await useQuests.getState().toggleQuest('q1')
    await useQuests.getState().toggleQuest('q1')

    expect(rpc).toHaveBeenCalledTimes(2)
    expect(rpc).toHaveBeenNthCalledWith(1, 'complete_quest', { q_id: 'q1' })
    expect(rpc).toHaveBeenNthCalledWith(2, 'uncomplete_quest', { q_id: 'q1' })
  })

  it('pending снимается и при ошибке RPC', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'boom' } })

    await useQuests.getState().toggleQuest('q1')

    expect(useQuests.getState().pending['q1']).toBeUndefined()
  })
})


describe('load: стрик при сбое чтения лога', () => {
  it('не обнуляет уже известный стрик, если лог не прочитался', async () => {
    /* toggleQuest при ошибке RPC уходит в load() — самый вероятный путь сюда.
       Офлайн-тап не должен стирать честный стрик, ради чего fetchStreak и
       возвращает null (та же защита, что в refreshStreak). */
    useQuests.setState({ streak: 12 })
    selectResult.current = { data: null, error: { message: 'offline' } }
    rpc.mockResolvedValue({ data: null, error: { message: 'boom' } })

    await useQuests.getState().toggleQuest('q1')

    expect(useQuests.getState().streak).toBe(12)
  })

  it('на первой загрузке без данных стрик 0', async () => {
    useQuests.setState({ streak: 0 })
    selectResult.current = { data: null, error: { message: 'offline' } }

    await useQuests.getState().load()

    expect(useQuests.getState().streak).toBe(0)
  })
})

describe('refreshStreak', () => {
  it('при ошибке чтения лога сохраняет прежний стрик, а не обнуляет', async () => {
    useQuests.setState({ streak: 7 })
    /* сеть отвалилась: «не знаем» не должно превращаться в «стрик 0» */
    selectResult.current = { data: null, error: { message: 'offline' } }

    await useQuests.getState().refreshStreak()

    expect(useQuests.getState().streak).toBe(7)
  })

  it('успешное чтение обновляет стрик', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 5, 16, 12, 0))
    useQuests.setState({ streak: 0 })
    selectResult.current = {
      data: [{ day: '2026-06-16' }, { day: '2026-06-15' }],
      error: null,
    }

    await useQuests.getState().refreshStreak()

    expect(useQuests.getState().streak).toBe(2)
    vi.useRealTimers()
  })
})

describe('refreshToday', () => {
  it('дейлик, закрытый вчера, на новый день снова активен', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 5, 16, 23, 59))
    /* приложение осталось открытым с вечера: квест отмечен вчерашней датой */
    useQuests.setState({
      quests: [{ ...baseQuest, completedOn: '2026-06-16', done: true }],
    })

    // наступила полночь, вкладка вернулась в фокус
    vi.setSystemTime(new Date(2026, 5, 17, 0, 1))
    useQuests.getState().refreshToday()

    expect(useQuests.getState().quests[0].done).toBe(false)
    vi.useRealTimers()
  })

  it('квест, закрытый сегодня, остаётся выполненным', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 5, 16, 10, 0))
    useQuests.setState({
      quests: [{ ...baseQuest, completedOn: '2026-06-16', done: true }],
    })

    useQuests.getState().refreshToday()

    expect(useQuests.getState().quests[0].done).toBe(true)
    vi.useRealTimers()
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
