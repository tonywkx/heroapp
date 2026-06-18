import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Button } from './ui/Button'
import { Input } from './ui/Input'
import { DIFFICULTIES, QUEST_TYPES } from '../lib/quests'
import type { DifficultyId, QuestType } from '../lib/quests'
import type { StatId } from '../lib/stats'
import { STAT_LIST } from '../lib/stats'
import { useQuests } from '../store/quests'

interface AddQuestSheetProps {
  open: boolean
  onClose: () => void
  /** Предвыбранный стат (например, из подсказки анти-выгорания) */
  initialStat?: StatId
  /** Предвыбранная сложность (например, лёгкий восстановительный квест) */
  initialDifficulty?: DifficultyId
  /** Предвыбранный тип повторения */
  initialType?: QuestType
  /** Плейсхолдер поля «что сделать» (контекстная подсказка) */
  initialPlaceholder?: string
}

/** Нижняя шторка создания собственного квеста */
export function AddQuestSheet({
  open,
  onClose,
  initialStat,
  initialDifficulty,
  initialType,
  initialPlaceholder,
}: AddQuestSheetProps) {
  const addQuest = useQuests((s) => s.addQuest)
  const [title, setTitle] = useState('')
  const [stat, setStat] = useState<StatId>(initialStat ?? 'str')
  const [difficulty, setDifficulty] = useState<DifficultyId>(initialDifficulty ?? 'normal')
  const [type, setType] = useState<QuestType>(initialType ?? 'once')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)

  /* при открытии с пресетами — подставляем их */
  useEffect(() => {
    if (!open) return
    if (initialStat) setStat(initialStat)
    if (initialDifficulty) setDifficulty(initialDifficulty)
    if (initialType) setType(initialType)
  }, [open, initialStat, initialDifficulty, initialType])

  async function submit() {
    if (saving) return
    setSaving(true)
    setError(false)
    const xp = DIFFICULTIES.find((d) => d.id === difficulty)!.xp
    const ok = await addQuest({ title: title.trim(), stat, xp, type })
    setSaving(false)
    if (!ok) {
      setError(true)
      return
    }
    setTitle('')
    onClose()
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-ink/70"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-md"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            <div className="sticker rounded-b-none border-b-0 bg-panel p-5 pb-8 shadow-none">
              <h2 className="mb-4 font-display text-base font-black uppercase">
                Новый квест
              </h2>

              <label className="mb-1 block font-display text-xs font-extrabold uppercase text-mist">
                Что сделать
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && title.trim() && submit()}
                placeholder={initialPlaceholder ?? 'Например: пробежка 3 км'}
                maxLength={80}
                autoFocus
                className="mb-4"
              />

              <label className="mb-1 block font-display text-xs font-extrabold uppercase text-mist">
                Какой стат качает
              </label>
              <div className="mb-4 flex flex-wrap gap-2">
                {STAT_LIST.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setStat(s.id)}
                    aria-pressed={stat === s.id}
                    className="sticker-sm cursor-pointer px-2.5 py-1.5 font-display text-xs font-extrabold transition-transform"
                    style={
                      stat === s.id
                        ? { backgroundColor: s.hex, color: 'var(--color-ink)', transform: 'scale(1.08)' }
                        : { backgroundColor: 'var(--color-panel-deep)', color: s.hex }
                    }
                  >
                    {s.emoji} {s.label}
                  </button>
                ))}
              </div>

              <label className="mb-1 block font-display text-xs font-extrabold uppercase text-mist">
                Сложность
              </label>
              <div className="mb-4 grid grid-cols-3 gap-2">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setDifficulty(d.id)}
                    aria-pressed={difficulty === d.id}
                    className={`sticker-sm cursor-pointer px-2 py-2 text-center font-display text-xs font-extrabold ${
                      difficulty === d.id ? 'bg-sunburst text-ink' : 'bg-panel-deep text-frost'
                    }`}
                  >
                    <div>
                      {d.emoji} {d.label}
                    </div>
                    <div className={difficulty === d.id ? 'text-ink/70' : 'text-mist'}>
                      +{d.xp} XP
                    </div>
                  </button>
                ))}
              </div>

              <label className="mb-1 block font-display text-xs font-extrabold uppercase text-mist">
                Повторение
              </label>
              <div className="mb-5 grid grid-cols-2 gap-2">
                {QUEST_TYPES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setType(t.id)}
                    aria-pressed={type === t.id}
                    className={`sticker-sm cursor-pointer px-2 py-2 font-display text-xs font-extrabold ${
                      type === t.id ? 'bg-volt text-ink' : 'bg-panel-deep text-frost'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {error && (
                <p className="sticker-sm mb-3 bg-blaze/20 px-3 py-2 text-sm font-bold text-blaze">
                  Не удалось создать квест. Попробуй ещё раз.
                </p>
              )}

              <div className="flex gap-2">
                <Button variant="ghost" onClick={onClose} className="flex-1">
                  Отмена
                </Button>
                <Button
                  size="lg"
                  disabled={!title.trim() || saving}
                  onClick={submit}
                  className="flex-2 grow"
                >
                  {saving ? '…' : 'Создать квест'}
                </Button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
