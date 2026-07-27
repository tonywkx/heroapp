import { create } from 'zustand'
import type { Quest, QuestType } from '../lib/quests'
import { STREAK_WINDOW_DAYS, currentStreak, isQuestDoneToday } from '../lib/quests'
import { dayKeyAgo } from '../lib/day'
import type { StatId } from '../lib/stats'
import { STAT_LIST, levelFromXp } from '../lib/stats'
import type { CosmeticSlot, EquippedCosmetics } from '../lib/cosmetics'
import {
  COSMETIC_SLOTS,
  EMPTY_EQUIPPED,
  autoEquipNewlyUnlocked,
  cosmeticById,
  equip,
  sanitizeEquipped,
  unequip,
} from '../lib/cosmetics'
import { LOW_MOOD } from '../lib/care'
import type { AvatarGender } from '../components/Avatar'
import { supabase } from '../lib/supabase'
import { currentUserId } from './auth'

interface NewQuest {
  title: string
  stat: StatId
  xp: number
  type: QuestType
}

interface ProfileAggregate {
  total_xp: number
  gold: number
  stat_xp: Record<StatId, number>
}

interface QuestState {
  quests: Quest[]
  totalXp: number
  gold: number
  statXp: Record<StatId, number>
  name: string
  gender: AvatarGender
  /** Прошёл ли онбординг (выбрал пол/имя). У OAuth-юзеров — false до экрана онбординга. */
  onboarded: boolean
  streak: number
  equipped: EquippedCosmetics
  loading: boolean
  error: boolean
  load: () => Promise<void>
  clear: () => void
  /** Записать пол/имя из онбординга в профиль и снять гейт (onboarded=true). */
  completeOnboarding: (name: string, gender: AvatarGender) => Promise<boolean>
  addQuest: (q: NewQuest) => Promise<boolean>
  toggleQuest: (id: string) => Promise<void>
  /** Удалить квест. false — удаление не прошло, квест остался в списке. */
  removeQuest: (id: string) => Promise<boolean>
  /** Вернуть только что удалённый квест (undo). Восстанавливает с тем же id. */
  restoreQuest: (quest: Quest) => Promise<boolean>
  /** Пересчитать стрик из лога. Зовёт mood-стор: чек-ин меняет дни отдыха. */
  refreshStreak: () => Promise<void>
  /** Пересчитать «выполнено сегодня» по текущей дате (приложение пережило полночь). */
  refreshToday: () => void
  /** Идут ли сейчас запросы по этим квестам — кнопка блокируется до ответа. */
  pending: Record<string, boolean>
  /** Надеть (rewardId) или снять (null) косметику в слоте. Пишет profiles.equipped. */
  setEquipped: (slot: CosmeticSlot, rewardId: string | null) => Promise<void>
  /** Авто-надеть косметику, открытую при апе с prevLevel до nextLevel (пустые слоты). */
  equipNewlyUnlocked: (prevLevel: number, nextLevel: number) => Promise<void>
}

const EMPTY_STAT_XP: Record<StatId, number> = Object.fromEntries(
  STAT_LIST.map((s) => [s.id, 0]),
) as Record<StatId, number>

interface QuestRow {
  id: string
  title: string
  stat: StatId
  xp: number
  type: QuestType
  completed_on: string | null
  created_at: string
}

function mapRow(r: QuestRow): Quest {
  return {
    id: r.id,
    title: r.title,
    stat: r.stat,
    xp: r.xp,
    type: r.type,
    completedOn: r.completed_on,
    /* «выполнено» = отмечено сегодня; на новый день дейлик снова активен */
    done: isQuestDoneToday(r.completed_on),
    createdAt: r.created_at,
  }
}

/** Применить пересчитанный сервером профиль к стору */
function applyProfile(set: (p: Partial<QuestState>) => void, p: ProfileAggregate) {
  set({
    totalXp: p.total_xp,
    gold: p.gold,
    statXp: { ...EMPTY_STAT_XP, ...p.stat_xp },
  })
}

/**
 * Пересчитать стрик: дни активности из лога + «дни отдыха» (низкое настроение).
 * День отдыха не рвёт стрик — мост через честно отмеченную паузу.
 *
 * Грузим только окно STREAK_WINDOW_DAYS: стрик непрерывен от сегодня, поэтому
 * вся история за всё время не нужна — иначе запрос рос бы линейно и навсегда.
 * Берём day >= dayKeyAgo(WINDOW), т.е. на день больше самого окна: если сегодня
 * ещё не отмечено, обход стартует со вчера и доходит до индекса WINDOW — запрос
 * обязан покрывать ровно то, что цикл может просмотреть, иначе стрик занижается.
 *
 * Возвращает null, если лог не прочитался: «не знаем» ≠ «стрик 0». Ноль в этом
 * месте затирал бы честный стрик при первом же сбое сети.
 */
async function fetchStreak(): Promise<number | null> {
  const since = dayKeyAgo(STREAK_WINDOW_DAYS)
  const [completions, moods] = await Promise.all([
    supabase.from('quest_completions').select('day').gte('day', since),
    supabase
      .from('mood_checkins')
      .select('day, mood')
      .gte('day', since)
      .lte('mood', LOW_MOOD),
  ])
  if (completions.error || !completions.data) return null
  const activeDays = new Set(completions.data.map((r) => r.day as string))
  const rest = new Set((moods.data ?? []).map((r) => r.day as string))
  return currentStreak(activeDays, rest)
}

export const useQuests = create<QuestState>((set, get) => ({
  quests: [],
  totalXp: 0,
  gold: 0,
  statXp: EMPTY_STAT_XP,
  name: '',
  gender: 'neutral',
  /* true по умолчанию — чтобы онбординг не мелькал до загрузки профиля; правда придёт из load() */
  onboarded: true,
  streak: 0,
  equipped: EMPTY_EQUIPPED,
  pending: {},
  loading: true,
  error: false,

  load: async () => {
    set({ loading: true, error: false })
    const [profileRes, questsRes, streak] = await Promise.all([
      supabase
        .from('profiles')
        .select('name, gender, total_xp, gold, stat_xp, equipped, onboarded')
        .single(),
      supabase.from('quests').select('*').order('created_at', { ascending: false }),
      fetchStreak(),
    ])
    if (profileRes.error || questsRes.error) {
      set({ loading: false, error: true })
      return
    }
    const totalXp = profileRes.data.total_xp
    set({
      loading: false,
      error: false,
      name: profileRes.data.name,
      gender: (profileRes.data.gender ?? 'neutral') as AvatarGender,
      onboarded: profileRes.data.onboarded ?? true,
      totalXp,
      gold: profileRes.data.gold,
      statXp: { ...EMPTY_STAT_XP, ...profileRes.data.stat_xp },
      /* снимаем то, что больше не открыто по уровню (защита от рассинхрона) */
      equipped: sanitizeEquipped(profileRes.data.equipped, levelFromXp(totalXp).level),
      quests: (questsRes.data as QuestRow[]).map(mapRow),
      /* при полной загрузке показывать нечего — null трактуем как 0 */
      streak: streak ?? 0,
    })
  },

  clear: () =>
    set({
      quests: [],
      totalXp: 0,
      gold: 0,
      statXp: EMPTY_STAT_XP,
      name: '',
      gender: 'neutral',
      onboarded: true,
      streak: 0,
      equipped: EMPTY_EQUIPPED,
      pending: {},
      loading: true,
      error: false,
    }),

  addQuest: async (q) => {
    const { data, error } = await supabase
      .from('quests')
      .insert({ ...q, user_id: currentUserId() })
      .select()
      .single()
    if (error || !data) return false
    set((s) => ({ quests: [mapRow(data as QuestRow), ...s.quests] }))
    return true
  },

  toggleQuest: async (id) => {
    const quest = get().quests.find((q) => q.id === id)
    if (!quest) return
    /* запрос по этому квесту уже летит — второй тап игнорируем, иначе complete и
       uncomplete гоняются наперегонки и профиль применяется в порядке ответов */
    if (get().pending[id]) return
    const nextDone = !quest.done
    /* оптимистично — мгновенный отклик UI, при ошибке перезагружаем правду из БД */
    set((s) => ({
      quests: s.quests.map((q) => (q.id === id ? { ...q, done: nextDone } : q)),
      pending: { ...s.pending, [id]: true },
    }))

    /* вся арифметика XP/золота и история — на сервере (RPC), здесь только результат */
    const prevLevel = levelFromXp(get().totalXp).level
    const { data, error } = await supabase.rpc(
      nextDone ? 'complete_quest' : 'uncomplete_quest',
      { q_id: id },
    )
    set((s) => {
      const pending = { ...s.pending }
      delete pending[id]
      return { pending }
    })
    if (error || !data) {
      await get().load()
      return
    }
    applyProfile(set, data as ProfileAggregate)
    /* апнули уровень → свежеоткрытую косметику надеваем в пустые слоты, чтобы
       награда сразу появилась на аватаре (ручной выбор не перетираем) */
    const nextLevel = levelFromXp((data as ProfileAggregate).total_xp).level
    await get().equipNewlyUnlocked(prevLevel, nextLevel)
    /* выполнение/отмена могли изменить набор активных дней — пересчитываем стрик */
    await get().refreshStreak()
  },

  refreshStreak: async () => {
    const streak = await fetchStreak()
    /* лог не прочитался — оставляем прежнее значение: обнулить честный стрик
       из-за одного офлайн-тапа хуже, чем показать чуть устаревшее число */
    if (streak !== null) set({ streak })
  },

  refreshToday: () => {
    /* PWA живёт на телефоне в фоне: открытое с вечера приложение утром показывало бы
       вчерашние дейлики выполненными, т.к. done считался один раз при загрузке */
    const quests = get().quests
    const next = quests.map((q) => {
      const done = isQuestDoneToday(q.completedOn)
      return done === q.done ? q : { ...q, done }
    })
    if (next.some((q, i) => q !== quests[i])) set({ quests: next })
  },

  removeQuest: async (id) => {
    const prev = get().quests
    set((s) => ({ quests: s.quests.filter((q) => q.id !== id) }))
    const { data, error } = await supabase.rpc('delete_quest', { q_id: id })
    if (error || !data) {
      set({ quests: prev })
      await get().load()
      /* false — квест на месте; UI не должен предлагать «Вернуть», иначе
         восстановление создаст второй экземпляр того же квеста */
      return false
    }
    /* профиль после удаления: накопленный XP/золото сохраняются (лог не трётся) */
    applyProfile(set, data as ProfileAggregate)
    return true
  },

  restoreQuest: async (quest) => {
    /* Отмена удаления: создаём НОВЫЙ квест (id и created_at генерирует Postgres,
       как в addQuest). Старый id переиспользовать нельзя — он больше ничего не
       защищает: delete_quest обнулил quest_id в quest_completions (on delete set
       null), и запись за сегодня уже откреплена от любого квеста.

       completed_on НЕ переносим — квест возвращается открытым. Иначе он выглядел
       бы закрытым, но его отметка не связана ни с одной строкой лога: снятие
       галочки ничего бы не удалило (uncomplete_quest ищет по quest_id), а
       повторная отметка вставила бы ВТОРУЮ строку за тот же день — уникальность
       (quest_id, day) с новым id этому не мешает, и recalc_profile заплатил бы
       за день дважды. XP за сегодня уже начислен и сохранён в откреплённом логе
       (см. migrations/0003) — он не теряется, просто галочка не возвращается. */
    const { data, error } = await supabase
      .from('quests')
      .insert({
        user_id: currentUserId(),
        title: quest.title,
        stat: quest.stat,
        xp: quest.xp,
        type: quest.type,
      })
      .select()
      .single()
    if (error || !data) return false
    /* новый created_at — квест встаёт в начало списка (список по убыванию даты) */
    set((s) => ({ quests: [mapRow(data as QuestRow), ...s.quests] }))
    return true
  },

  setEquipped: async (slot, rewardId) => {
    const prev = get().equipped
    const reward = rewardId ? cosmeticById(rewardId) : undefined
    /* надеть валидную награду в её слот, иначе — снять слот */
    const next =
      reward && reward.slot === slot ? equip(prev, reward) : unequip(prev, slot)
    /* оптимистично — мгновенный отклик; equipped это настройка игрока, не агрегат */
    set({ equipped: next })
    const { error } = await supabase
      .from('profiles')
      .update({ equipped: next })
      .eq('id', currentUserId())
    if (error) set({ equipped: prev })
  },

  completeOnboarding: async (name, gender) => {
    const { error } = await supabase
      .from('profiles')
      .update({ name, gender, onboarded: true })
      .eq('id', currentUserId())
    if (error) return false
    /* снимаем гейт и обновляем профиль в сторе локально — без перезагрузки */
    set({ name, gender, onboarded: true })
    return true
  },

  equipNewlyUnlocked: async (prevLevel, nextLevel) => {
    const prev = get().equipped
    const next = autoEquipNewlyUnlocked(prev, prevLevel, nextLevel)
    /* ничего не надели (уровень тот же / все слоты заняты) — в БД не ходим */
    const changed = COSMETIC_SLOTS.some((s) => prev[s] !== next[s])
    if (!changed) return
    set({ equipped: next })
    const { error } = await supabase
      .from('profiles')
      .update({ equipped: next })
      .eq('id', currentUserId())
    if (error) set({ equipped: prev })
  },
}))
