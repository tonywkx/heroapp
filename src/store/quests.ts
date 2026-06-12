import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Quest, QuestType } from '../lib/quests'
import { goldForXp } from '../lib/quests'
import type { StatId } from '../lib/stats'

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
  addQuest: (q: NewQuest) => void
  toggleQuest: (id: string) => void
  removeQuest: (id: string) => void
}

const EMPTY_STAT_XP: Record<StatId, number> = {
  str: 0,
  int: 0,
  mnd: 0,
  cha: 0,
  gld: 0,
}

export const useQuests = create<QuestState>()(
  persist(
    (set) => ({
      quests: [],
      totalXp: 0,
      gold: 0,
      statXp: EMPTY_STAT_XP,

      addQuest: (q) =>
        set((s) => ({
          quests: [
            {
              ...q,
              id: crypto.randomUUID(),
              done: false,
              createdAt: new Date().toISOString(),
            },
            ...s.quests,
          ],
        })),

      toggleQuest: (id) =>
        set((s) => {
          const quest = s.quests.find((q) => q.id === id)
          if (!quest) return s
          const sign = quest.done ? -1 : 1
          return {
            quests: s.quests.map((q) => (q.id === id ? { ...q, done: !q.done } : q)),
            totalXp: Math.max(0, s.totalXp + sign * quest.xp),
            gold: Math.max(0, s.gold + sign * goldForXp(quest.xp)),
            statXp: {
              ...s.statXp,
              [quest.stat]: Math.max(0, s.statXp[quest.stat] + sign * quest.xp),
            },
          }
        }),

      removeQuest: (id) =>
        set((s) => ({ quests: s.quests.filter((q) => q.id !== id) })),
    }),
    { name: 'gamelife-quests' },
  ),
)
