import { create } from 'zustand'
import { dayKey } from '../lib/day'
import type { MoodEntry } from '../lib/mood'
import { MOOD_HISTORY_DAYS } from '../lib/mood'
import { supabase } from '../lib/supabase'
import { currentUserId } from './auth'

/* Тип чек-ина живёт в lib/mood.ts (чистый слой) — здесь только реэкспорт */
export type { MoodEntry } from '../lib/mood'

interface MoodState {
  todayMood: number | null
  history: MoodEntry[]
  loading: boolean
  /** Не удалось загрузить историю. Отличаем от «истории нет»: пустая история
      молча выключила бы режим заботы, как будто с игроком всё хорошо. */
  error: boolean
  load: () => Promise<void>
  clear: () => void
  /** Отметить настроение за сегодня. false — запись не удалась, стейт откачен. */
  checkIn: (mood: number) => Promise<boolean>
}

export const useMood = create<MoodState>((set, get) => ({
  todayMood: null,
  history: [],
  loading: true,
  error: false,

  load: async () => {
    set({ loading: true, error: false })
    const since = new Date()
    since.setDate(since.getDate() - (MOOD_HISTORY_DAYS - 1))
    const { data, error } = await supabase
      .from('mood_checkins')
      .select('day, mood')
      .gte('day', dayKey(since))
      .order('day', { ascending: true })
    if (error) {
      set({ loading: false, error: true })
      return
    }
    const history = (data as MoodEntry[]) ?? []
    set({
      loading: false,
      error: false,
      history,
      todayMood: history.find((h) => h.day === dayKey())?.mood ?? null,
    })
  },

  clear: () => set({ todayMood: null, history: [], loading: true, error: false }),

  checkIn: async (mood) => {
    const day = dayKey()
    const prev = get().history
    const prevToday = get().todayMood
    /* оптимистично — мгновенный отклик UI, при ошибке возвращаем прежнюю правду */
    set((s) => ({
      todayMood: mood,
      history: [...s.history.filter((h) => h.day !== day), { day, mood }],
    }))
    const { error } = await supabase
      .from('mood_checkins')
      .upsert({ user_id: currentUserId(), mood, day }, { onConflict: 'user_id,day' })
    if (error) {
      /* откатываемся к тому, что было, и на этом всё: перезагружать историю
         нечем — сеть только что отказала, а неудачный load() выставил бы
         error:true и выключил режим заботы ровно тем, кому он нужен */
      set({ history: prev, todayMood: prevToday })
      return false
    }
    /* Стрик тоже поменялся (низкое настроение = «день отдыха», который его мостит),
       но пересчёт живёт в quests-сторе и вызывается из UI — mood-стор про него не
       знает намеренно, иначе сторы замкнулись бы друг на друга. */
    return true
  },
}))
