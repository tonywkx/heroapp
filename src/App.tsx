import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Card } from './components/ui/Card'
import { Button } from './components/ui/Button'
import { XPBar } from './components/ui/XPBar'
import { StatChip } from './components/ui/StatChip'
import { LevelBadge } from './components/ui/LevelBadge'
import { StatRadar } from './components/StatRadar'
import { Avatar } from './components/Avatar'
import { AddQuestSheet } from './components/AddQuestSheet'
import { STAT_LIST, levelFromXp } from './lib/stats'
import { useQuests } from './store/quests'

export default function App() {
  const { quests, totalXp, gold, statXp, toggleQuest, removeQuest } = useQuests()
  const [sheetOpen, setSheetOpen] = useState(false)
  const { level, intoLevel, needed } = levelFromXp(totalXp)

  /* радар: доля каждого стата от самого прокачанного (минимум шкалы — 100 XP) */
  const radarMax = Math.max(100, ...STAT_LIST.map((s) => statXp[s.id]))
  const radarValues = STAT_LIST.map((s) => statXp[s.id] / radarMax)

  return (
    <div className="mx-auto flex max-w-md flex-col gap-5 px-4 py-6">
      {/* Шапка: уровень + XP + золото */}
      <header className="flex items-center gap-4">
        <LevelBadge level={level} />
        <div className="flex-1">
          <h1 className="font-display text-lg font-black uppercase tracking-wide">
            GameLife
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
      <Card className="pt-6 text-center">
        <Avatar mood="happy" />
        <p className="mt-2 font-display text-sm font-extrabold uppercase text-frost">
          Тони · Искатель приключений
        </p>
      </Card>

      {/* Радар билда */}
      <Card deep>
        <h2 className="mb-1 font-display text-sm font-extrabold uppercase text-mist">
          Твой билд
        </h2>
        <StatRadar values={radarValues} />
      </Card>

      {/* Квесты */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-extrabold uppercase text-mist">
            Квесты
          </h2>
          <Button onClick={() => setSheetOpen(true)}>+ Квест</Button>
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
                  aria-label={q.done ? 'Отменить выполнение' : 'Выполнить квест'}
                  className={`sticker-sm grid size-9 shrink-0 cursor-pointer place-items-center font-black text-ink ${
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
                  <StatChip stat={q.stat} compact />
                </div>
                <span className="font-display text-sm font-extrabold text-sunburst">
                  +{q.xp}
                </span>
                <button
                  onClick={() => removeQuest(q.id)}
                  aria-label="Удалить квест"
                  className="shrink-0 cursor-pointer text-lg text-mist/50 transition-colors hover:text-blaze"
                >
                  ✕
                </button>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      </section>

      <AddQuestSheet open={sheetOpen} onClose={() => setSheetOpen(false)} />
    </div>
  )
}
