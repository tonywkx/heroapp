import { create } from 'zustand'
import type { Quest, QuestType } from '../lib/quests'
import { goldForXp } from '../lib/quests'
import type { StatId } from '../lib/stats'
import { supabase } from '../lib/supabase'
import { useAuth } from './auth'

interface NewQuest {
  title: string
  stat: StatId
  xp: number
  type: QuestType
}

interface QuestState {
  quests: Quest[]
  totalXp: number
  gold: number
  statXp: Record<StatId, number>
  name: string
  loading: boolean
  load: () => Promise<void>
  clear: () => void
  addQuest: (q: NewQuest) => Promise<void>
  toggleQuest: (id: string) => Promise<void>
  removeQuest: (id: string) => Promise<void>
}

const EMPTY_STAT_XP: Record<StatId, number> = {
  str: 0,
  int: 0,
  mnd: 0,
  cha: 0,
  gld: 0,
}

interface QuestRow {
  id: string
  title: string
  stat: StatId
  xp: number
  type: QuestType
  done: boolean
  created_at: string
}

function mapRow(r: QuestRow): Quest {
  return {
    id: r.id,
    title: r.title,
    stat: r.stat,
    xp: r.xp,
    type: r.type,
    done: r.done,
    createdAt: r.created_at,
  }
}

function userId(): string {
  return useAuth.getState().session!.user.id
}

export const useQuests = create<QuestState>((set, get) => ({
  quests: [],
  totalXp: 0,
  gold: 0,
  statXp: EMPTY_STAT_XP,
  name: '',
  loading: true,

  load: async () => {
    set({ loading: true })
    const [profileRes, questsRes] = await Promise.all([
      supabase.from('profiles').select('name, total_xp, gold, stat_xp').single(),
      supabase.from('quests').select('*').order('created_at', { ascending: false }),
    ])
    set({
      loading: false,
      name: profileRes.data?.name ?? 'Герой',
      totalXp: profileRes.data?.total_xp ?? 0,
      gold: profileRes.data?.gold ?? 0,
      statXp: { ...EMPTY_STAT_XP, ...(profileRes.data?.stat_xp ?? {}) },
      quests: ((questsRes.data as QuestRow[]) ?? []).map(mapRow),
    })
  },

  clear: () =>
    set({
      quests: [],
      totalXp: 0,
      gold: 0,
      statXp: EMPTY_STAT_XP,
      name: '',
      loading: true,
    }),

  addQuest: async (q) => {
    const { data, error } = await supabase
      .from('quests')
      .insert({ ...q, user_id: userId() })
      .select()
      .single()
    if (error || !data) return
    set((s) => ({ quests: [mapRow(data as QuestRow), ...s.quests] }))
  },

  toggleQuest: async (id) => {
    const quest = get().quests.find((q) => q.id === id)
    if (!quest) return
    const sign = quest.done ? -1 : 1
    const next = {
      totalXp: Math.max(0, get().totalXp + sign * quest.xp),
      gold: Math.max(0, get().gold + sign * goldForXp(quest.xp)),
      statXp: {
        ...get().statXp,
        [quest.stat]: Math.max(0, get().statXp[quest.stat] + sign * quest.xp),
      },
    }
    /* оптимистично — мгновенный отклик UI, при ошибке перезагружаем правду из БД */
    set((s) => ({
      ...next,
      quests: s.quests.map((q) => (q.id === id ? { ...q, done: !q.done } : q)),
    }))

    const results = await Promise.all([
      supabase.from('quests').update({ done: !quest.done }).eq('id', id),
      supabase
        .from('profiles')
        .update({
          total_xp: next.totalXp,
          gold: next.gold,
          stat_xp: next.statXp,
        })
        .eq('id', userId()),
      quest.done
        ? supabase.from('quest_completions').delete().eq('quest_id', id)
        : supabase.from('quest_completions').insert({
            user_id: userId(),
            quest_id: id,
            stat: quest.stat,
            xp: quest.xp,
          }),
    ])
    if (results.some((r) => r.error)) await get().load()
  },

  removeQuest: async (id) => {
    set((s) => ({ quests: s.quests.filter((q) => q.id !== id) }))
    const { error } = await supabase.from('quests').delete().eq('id', id)
    if (error) await get().load()
  },
}))
