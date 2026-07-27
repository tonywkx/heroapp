import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { XPBar } from '../components/ui/XPBar'
import { StatChip } from '../components/ui/StatChip'
import { LevelBadge } from '../components/ui/LevelBadge'
import { StatRadar } from '../components/StatRadar'
import { Avatar } from '../components/Avatar'
import { AddQuestSheet } from '../components/AddQuestSheet'
import { MoodCheckin } from '../components/MoodCheckin'
import { RewardTrack } from '../components/RewardTrack'
import { LevelUpOverlay } from '../components/LevelUpOverlay'
import { XpToast } from '../components/XpToast'
import { LobbyBackground } from '../components/LobbyBackground'
import type { StatId } from '../lib/stats'
import { STAT_LIST, levelFromXp, titleForLevel } from '../lib/stats'
import { balanceHint } from '../lib/balance'
import { plural } from '../lib/plural'
import { avatarMoodFromCheckin } from '../lib/mood'
import { CARE_COPY, RECOVERY_PRESET, isCareMode } from '../lib/care'
import type { DifficultyId, Quest, QuestType } from '../lib/quests'
import { useQuests } from '../store/quests'
import { useMood } from '../store/mood'
import { useAuth } from '../store/auth'

/** Сколько держим предложение отменить удаление квеста */
const UNDO_MS = 6000

export function Dashboard() {
  /* пер-полевые селекторы: меняется только нужный кусок, не весь дашборд */
  const quests = useQuests((s) => s.quests)
  const totalXp = useQuests((s) => s.totalXp)
  const gold = useQuests((s) => s.gold)
  const statXp = useQuests((s) => s.statXp)
  const name = useQuests((s) => s.name)
  const gender = useQuests((s) => s.gender)
  const streak = useQuests((s) => s.streak)
  const equipped = useQuests((s) => s.equipped)
  const loading = useQuests((s) => s.loading)
  const error = useQuests((s) => s.error)
  const pending = useQuests((s) => s.pending)
  const load = useQuests((s) => s.load)
  const toggleQuest = useQuests((s) => s.toggleQuest)
  const removeQuest = useQuests((s) => s.removeQuest)
  const restoreQuest = useQuests((s) => s.restoreQuest)
  const refreshToday = useQuests((s) => s.refreshToday)
  const signOut = useAuth((s) => s.signOut)
  const todayMood = useMood((s) => s.todayMood)
  const moodHistory = useMood((s) => s.history)
  const moodError = useMood((s) => s.error)
  const [sheetOpen, setSheetOpen] = useState(false)
  /** пресеты формы создания (из подсказки баланса или режима заботы) */
  const [preset, setPreset] = useState<{
    stat?: StatId
    difficulty?: DifficultyId
    type?: QuestType
    placeholder?: string
  }>({})
  /** очередь удалённых квестов, которые ещё можно вернуть (последний — сверху) */
  const [undoQueue, setUndoQueue] = useState<Quest[]>([])
  const undoTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const [undoBusy, setUndoBusy] = useState(false)
  const [undoError, setUndoError] = useState(false)
  /** квесты, по которым сейчас летит DELETE — защита от повторного тапа */
  const [removingIds, setRemovingIds] = useState<Set<string>>(new Set())
  /* показываем самый свежий из ещё доступных к возврату */
  const undoQuest = undoQueue[undoQueue.length - 1] ?? null
  const { level, intoLevel, needed } = levelFromXp(totalXp)

  /* приложение могло провисеть в фоне через полночь — на возврате обновляем
     «выполнено сегодня», иначе вчерашние дейлики выглядят закрытыми */
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshToday()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refreshToday])

  /* таймеры undo не должны пережить размонтирование */
  useEffect(() => {
    const timers = undoTimers.current
    return () => timers.forEach(clearTimeout)
  }, [])

  /** Убрать квест из очереди возврата и погасить его таймер */
  function dropFromUndo(id: string) {
    clearTimeout(undoTimers.current.get(id))
    undoTimers.current.delete(id)
    setUndoQueue((q) => q.filter((item) => item.id !== id))
  }

  async function handleRemove(quest: Quest) {
    if (removingIds.has(quest.id)) return
    setRemovingIds((s) => new Set(s).add(quest.id))
    /* Дожидаемся ответа сервера и только потом предлагаем «Вернуть»: после
       неудачного удаления квест откатывается обратно в список, и восстановление
       создало бы его второй экземпляр. Каждый квест ждёт своей очереди
       независимо — удаление двух подряд не отменяет возврат первого. */
    const ok = await removeQuest(quest.id)
    setRemovingIds((s) => {
      const next = new Set(s)
      next.delete(quest.id)
      return next
    })
    if (!ok) return
    setUndoError(false)
    setUndoQueue((q) => [...q, quest])
    undoTimers.current.set(
      quest.id,
      setTimeout(() => dropFromUndo(quest.id), UNDO_MS),
    )
  }

  async function handleUndo() {
    const quest = undoQuest
    if (!quest || undoBusy) return
    setUndoBusy(true)
    setUndoError(false)
    /* таймер гасим сразу, но из очереди убираем только после успеха —
       иначе при ошибке тост исчезнет и повторить будет нечем */
    clearTimeout(undoTimers.current.get(quest.id))
    undoTimers.current.delete(quest.id)
    const ok = await restoreQuest(quest)
    setUndoBusy(false)
    if (!ok) {
      /* не вышло — тост оставляем с сообщением, чтобы можно было повторить */
      setUndoError(true)
      return
    }
    setUndoQueue((q) => q.filter((item) => item.id !== quest.id))
  }

  /* загрузка/очистка профиля — в App (SignedIn), до выбора экрана онбординг/дашборд */

  /* радар: доля каждого стата от самого прокачанного (минимум шкалы — 100 XP) */
  const radarValues = useMemo(() => {
    const radarMax = Math.max(100, ...STAT_LIST.map((s) => statXp[s.id]))
    return STAT_LIST.map((s) => statXp[s.id] / radarMax)
  }, [statXp])

  /* режим заботы: 2+ дня подряд низкое настроение — самочувствие важнее баланса.
     При ошибке загрузки истории режим не включаем: пустая история — это «нет
     данных», а не «всё хорошо», и решать по ней нельзя */
  const careMode = useMemo(
    () => !moodError && isCareMode(moodHistory),
    [moodError, moodHistory],
  )
  /* анти-выгорание: подсказка при перекосе билда; в режиме заботы её прячем */
  const hint = useMemo(() => (careMode ? null : balanceHint(statXp)), [careMode, statXp])

  function openSheet(stat?: StatId) {
    setPreset({ stat })
    setSheetOpen(true)
  }

  /* лёгкий восстановительный квест из режима заботы */
  function openRecoverySheet() {
    setPreset({ ...RECOVERY_PRESET })
    setSheetOpen(true)
  }

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <div className="text-center">
          <Avatar mood="happy" size={130} />
          <p className="mt-3 font-display text-sm font-extrabold uppercase text-mist">
            Загружаем твой мир…
          </p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="grid min-h-dvh place-items-center px-4">
        <div className="text-center">
          <Avatar mood="drained" size={130} />
          <p className="mt-3 font-bold text-frost">
            Не вышло загрузить твой мир. Проверь соединение.
          </p>
          <Button className="mt-4" onClick={() => load()}>
            Повторить
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-5 px-4 py-6">
      {/* Косметический фон лобби — только если надет */}
      <LobbyBackground id={equipped.background} />

      {/* Шапка: уровень + XP + золото */}
      <header className="flex items-center gap-4">
        <LevelBadge level={level} />
        <div className="flex-1">
          <h1 className="font-display text-lg font-black lowercase tracking-wide">
            heroapp
          </h1>
          <XPBar value={intoLevel} max={needed} size="sm" showLabel={false} />
          <p className="mt-0.5 font-display text-[0.65rem] font-semibold text-mist">
            {intoLevel} / {needed} XP до уровня {level + 1}
          </p>
        </div>
        <div className="sticker-sm bg-panel px-3 py-1.5 font-display text-sm font-extrabold text-sunburst">
          🪙 {gold}
        </div>
      </header>

      {/* Герой: аватар */}
      <Card className="relative pt-6 text-center">
        <button
          onClick={signOut}
          aria-label="Выйти из аккаунта"
          className="absolute right-3 top-3 cursor-pointer font-display text-xs font-extrabold uppercase text-mist/60 transition-colors hover:text-blaze"
        >
          Выйти
        </button>
        <Avatar
          mood={avatarMoodFromCheckin(todayMood)}
          gender={gender}
          cosmetics={equipped}
        />
        <p className="mt-2 font-display text-sm font-extrabold uppercase text-frost">
          {name} · {titleForLevel(level)}
        </p>
        {streak > 0 && (
          <div className="mt-2 inline-flex items-center gap-1.5 sticker-sm bg-tang/20 px-3 py-1 font-display text-xs font-extrabold text-tang">
            <span>🔥</span>
            <span>
              Стрик: {streak} {plural(streak, ['день', 'дня', 'дней'])}
            </span>
          </div>
        )}
      </Card>

      {/* Ежедневный чек-ин настроения */}
      <MoodCheckin />

      {/* Радар билда */}
      <Card deep>
        <h2 className="mb-1 font-display text-sm font-extrabold uppercase text-mist">
          Твой билд
        </h2>
        <StatRadar values={radarValues} />
      </Card>

      {/* Режим заботы: при затяжном спаде настроения — мягкий «день без боссов» */}
      {careMode && (
        <Card className="flex items-center gap-3 bg-blaze/15">
          <span className="text-2xl">💜</span>
          <div className="flex-1">
            <p className="font-display text-xs font-extrabold uppercase text-blaze">
              {CARE_COPY.title}
            </p>
            <p className="mt-0.5 text-sm font-bold text-frost">{CARE_COPY.message}</p>
          </div>
          <Button variant="ghost" onClick={openRecoverySheet}>
            {CARE_COPY.cta}
          </Button>
        </Card>
      )}

      {/* Анти-выгорание: мягкая подсказка при перекосе билда */}
      {hint && (
        <Card className="flex items-center gap-3 bg-grape/15">
          <span className="text-2xl">🌱</span>
          <p className="flex-1 text-sm font-bold text-frost">{hint.message}</p>
          <Button variant="ghost" onClick={() => openSheet(hint.stat)}>
            Квест
          </Button>
        </Card>
      )}

      {/* Трек наград */}
      <RewardTrack level={level} totalXp={totalXp} />

      {/* Квесты */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-extrabold uppercase text-mist">
            Квесты
          </h2>
          <Button onClick={() => openSheet()}>+ Квест</Button>
        </div>

        {quests.length === 0 && (
          <Card deep className="py-8 text-center">
            <p className="text-3xl">🗺️</p>
            <p className="mt-2 font-bold text-mist">
              Журнал квестов пуст. Создай первый — и начни качать персонажа!
            </p>
          </Card>
        )}

        <AnimatePresence initial={false}>
          {quests.map((q) => (
            <motion.div
              key={q.id}
              layout
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 60 }}
            >
              <Card
                deep={q.done}
                className={`flex items-center gap-3 transition-opacity ${
                  q.done ? 'opacity-60' : ''
                }`}
              >
                <button
                  onClick={() => toggleQuest(q.id)}
                  disabled={!!pending[q.id]}
                  aria-label={q.done ? 'Отменить выполнение' : 'Выполнить квест'}
                  className={`sticker-sm grid size-9 shrink-0 cursor-pointer place-items-center font-black text-ink disabled:cursor-wait disabled:opacity-70 ${
                    q.done ? 'bg-volt' : 'bg-panel-deep'
                  }`}
                >
                  {q.done ? '✓' : ''}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`font-bold ${q.done ? 'line-through' : ''}`}>
                    {q.type === 'daily' && '🔁 '}
                    {q.title}
                  </p>
                  <StatChip stat={q.stat} />
                </div>
                <span className="font-display text-sm font-extrabold text-sunburst">
                  +{q.xp}
                </span>
                <button
                  onClick={() => handleRemove(q)}
                  disabled={removingIds.has(q.id)}
                  aria-label="Удалить квест"
                  className="shrink-0 cursor-pointer text-lg text-mist/50 transition-colors hover:text-blaze disabled:cursor-wait disabled:opacity-50"
                >
                  ✕
                </button>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      </section>

      <AddQuestSheet
        open={sheetOpen}
        initialStat={preset.stat}
        initialDifficulty={preset.difficulty}
        initialType={preset.type}
        initialPlaceholder={preset.placeholder}
        onClose={() => setSheetOpen(false)}
      />
      {/* Отмена удаления: промах по «✕» на телефоне не должен стирать квест молча.
          Выше XpToast, чтобы «+N XP» и «Квест удалён» не наезжали друг на друга. */}
      <AnimatePresence>
        {undoQuest && (
          <motion.div
            className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 26 }}
          >
            <div
              role="status"
              className="sticker-sm pointer-events-auto flex max-w-full items-center gap-3 bg-panel px-4 py-2"
            >
              <span
                className={`min-w-0 truncate text-sm font-bold ${
                  undoError ? 'text-blaze' : 'text-frost'
                }`}
              >
                {undoError ? 'Не вышло вернуть' : 'Квест удалён'}
              </span>
              <button
                onClick={handleUndo}
                disabled={undoBusy}
                className="shrink-0 cursor-pointer font-display text-xs font-extrabold uppercase text-volt transition-colors hover:text-frost disabled:cursor-wait disabled:opacity-60"
              >
                {undoBusy ? '…' : undoError ? 'Ещё раз' : 'Вернуть'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <LevelUpOverlay />
      <XpToast />
    </div>
  )
}
