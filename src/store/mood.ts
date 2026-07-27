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
  /** Идёт ли сейчас запись чек-ина — кнопки блокируются до ответа. */
  saving: boolean
  load: () => Promise<void>
  clear: () => void
  /** Пересчитать «настроение за сегодня» по текущей дате (пережили полночь). */
  refreshToday: () => void
  /** Отметить настроение за сегодня. false — запись не удалась, стейт откачен. */
  checkIn: (mood: number) => Promise<boolean>
}

/* Номер последнего чек-ина: откатываем только если после нас никто не записал —
   иначе неудачный запрос затирал бы более свежий успешный */
let checkInSeq = 0

export const useMood = create<MoodState>((set, get) => ({
  todayMood: null,
  history: [],
  loading: true,
  error: false,
  saving: false,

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

  clear: () =>
    set({ todayMood: null, history: [], loading: true, error: false, saving: false }),

  refreshToday: () => {
    /* Тот же случай, что и с дейликами: приложение провисело в фоне через полночь,
       и вчерашний эмодзи оставался бы подсвеченным, обещая чек-ин, которого за
       новый день нет. Настроение берём из истории по актуальной дате. */
    const today = get().history.find((h) => h.day === dayKey())?.mood ?? null
    if (today !== get().todayMood) set({ todayMood: today })
  },

  checkIn: async (mood) => {
    const day = dayKey()
    const prev = get().history
    const prevToday = get().todayMood
    const seq = ++checkInSeq
    /* оптимистично — мгновенный отклик UI, при ошибке возвращаем прежнюю правду */
    set((s) => ({
      todayMood: mood,
      history: [...s.history.filter((h) => h.day !== day), { day, mood }],
      saving: true,
    }))
    const { error } = await supabase
      .from('mood_checkins')
      .upsert({ user_id: currentUserId(), mood, day }, { onConflict: 'user_id,day' })
    /* флаг снимаем только за собой: более свежий чек-ин ещё может быть в полёте */
    if (seq === checkInSeq) set({ saving: false })
    if (error) {
      /* Пока мы ждали, мог пройти более свежий чек-ин — его результат актуальнее
         нашего снимка, откатывать поверх него нельзя. Перезагружать историю тоже
         нечем: сеть только что отказала, а неудачный load() выставил бы error:true
         и выключил режим заботы ровно тем, кому он нужен. */
      if (seq === checkInSeq) set({ history: prev, todayMood: prevToday })
      return false
    }
    /* Стрик тоже поменялся (низкое настроение = «день отдыха», который его мостит),
       но пересчёт живёт в quests-сторе и вызывается из UI — mood-стор про него не
       знает намеренно, иначе сторы замкнулись бы друг на друга. */
    return true
  },
}))
