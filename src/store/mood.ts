import { create } from 'zustand'
import { dayKey } from '../lib/mood'
import { supabase } from '../lib/supabase'
import { useAuth } from './auth'

export interface MoodEntry {
  /** День в формате YYYY-MM-DD */
  day: string
  mood: number
}

interface MoodState {
  todayMood: number | null
  history: MoodEntry[]
  loading: boolean
  load: () => Promise<void>
  clear: () => void
  checkIn: (mood: number) => Promise<void>
}

function userId(): string {
  return useAuth.getState().session!.user.id
}

export const useMood = create<MoodState>((set, get) => ({
  todayMood: null,
  history: [],
  loading: true,

  load: async () => {
    set({ loading: true })
    const since = new Date()
    since.setDate(since.getDate() - 6)
    const { data } = await supabase
      .from('mood_checkins')
      .select('day, mood')
      .gte('day', dayKey(since))
      .order('day', { ascending: true })
    const history = (data as MoodEntry[]) ?? []
    set({
      loading: false,
      history,
      todayMood: history.find((h) => h.day === dayKey(new Date()))?.mood ?? null,
    })
  },

  clear: () => set({ todayMood: null, history: [], loading: true }),

  checkIn: async (mood) => {
    const day = dayKey(new Date())
    /* оптимистично — мгновенный отклик UI, при ошибке перезагружаем правду из БД */
    set((s) => ({
      todayMood: mood,
      history: [...s.history.filter((h) => h.day !== day), { day, mood }],
    }))
    const { error } = await supabase
      .from('mood_checkins')
      .upsert({ user_id: userId(), mood, day }, { onConflict: 'user_id,day' })
    if (error) await get().load()
  },
}))
