import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Card } from './components/ui/Card'
import { Button } from './components/ui/Button'
import { XPBar } from './components/ui/XPBar'
import { StatChip } from './components/ui/StatChip'
import { LevelBadge } from './components/ui/LevelBadge'
import { StatRadar } from './components/StatRadar'
import { Avatar } from './components/Avatar'
import type { StatId } from './lib/stats'
import { levelFromXp } from './lib/stats'

interface DemoQuest {
  id: number
  title: string
  stat: StatId
  xp: number
  done: boolean
}

const initialQuests: DemoQuest[] = [
  { id: 1, title: 'Тренировка 30 минут', stat: 'str', xp: 40, done: false },
  { id: 2, title: 'Прочитать 20 страниц', stat: 'int', xp: 30, done: false },
  { id: 3, title: 'Медитация перед сном', stat: 'mnd', xp: 25, done: false },
  { id: 4, title: 'Позвонить родителям', stat: 'cha', xp: 35, done: false },
  { id: 5, title: 'Разобрать почту', stat: 'gld', xp: 20, done: false },
]

export default function App() {
  const [quests, setQuests] = useState(initialQuests)
  const [totalXp, setTotalXp] = useState(340)
  const { level, intoLevel, needed } = levelFromXp(totalXp)

  function toggle(q: DemoQuest) {
    setQuests((qs) => qs.map((x) => (x.id === q.id ? { ...x, done: !x.done } : x)))
    setTotalXp((xp) => xp + (q.done ? -q.xp : q.xp))
  }

  return (
    <div className="mx-auto max-w-md px-4 py-6 flex flex-col gap-5">
      {/* Шапка: уровень + XP */}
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
          🪙 120
        </div>
      </header>

      {/* Герой: аватар */}
      <Card className="pt-6 text-center">
        <Avatar mood="happy" />
        <p className="mt-2 font-display text-sm font-extrabold uppercase text-frost">
          Тони · Искатель приключений
        </p>
        <p className="text-sm font-bold text-mist">Стрик: 🔥 4 дня</p>
      </Card>

      {/* Радар билда */}
      <Card deep>
        <h2 className="mb-1 font-display text-sm font-extrabold uppercase text-mist">
          Твой билд
        </h2>
        <StatRadar values={[0.55, 0.8, 0.35, 0.6, 0.45]} />
      </Card>

      {/* Квесты дня */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-extrabold uppercase text-mist">
            Квесты на сегодня
          </h2>
          <Button>+ Квест</Button>
        </div>
        <AnimatePresence initial={false}>
          {quests.map((q) => (
            <motion.div key={q.id} layout>
              <Card
                deep={q.done}
                className={`flex items-center gap-3 transition-opacity ${
                  q.done ? 'opacity-60' : ''
                }`}
              >
                <button
                  onClick={() => toggle(q)}
                  aria-label={q.done ? 'Отменить выполнение' : 'Выполнить квест'}
                  className={`sticker-sm grid size-9 shrink-0 cursor-pointer place-items-center font-black text-ink ${
                    q.done ? 'bg-volt' : 'bg-panel-deep'
                  }`}
                >
                  {q.done ? '✓' : ''}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`font-bold ${q.done ? 'line-through' : ''}`}>{q.title}</p>
                  <StatChip stat={q.stat} compact />
                </div>
                <span className="font-display text-sm font-extrabold text-sunburst">
                  +{q.xp}
                </span>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      </section>
    </div>
  )
}
