import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Card } from './ui/Card'
import { MOODS, MOOD_HISTORY_DAYS, dayKey, lastDays, supportPhrase } from '../lib/mood'
import { useMood } from '../store/mood'
import { useQuests } from '../store/quests'

const WEEKDAYS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']

/** Карточка ежедневного чек-ина настроения с мини-графиком за неделю */
export function MoodCheckin() {
  const { todayMood, history, saving, load, checkIn } = useMood()
  const refreshStreak = useQuests((s) => s.refreshStreak)

  useEffect(() => {
    load()
  }, [load])

  /* чек-ин меняет «дни отдыха», которые мостят стрик → пересчитываем его.
     Только если запись прошла: после отката пересчитывать нечего */
  async function handleCheckIn(mood: number) {
    const ok = await checkIn(mood)
    if (ok) await refreshStreak()
  }

  const days = lastDays(MOOD_HISTORY_DAYS)
  const moodByDay = new Map(history.map((h) => [h.day, h.mood]))

  return (
    <Card>
      <h2 className="font-display text-sm font-extrabold uppercase text-mist">
        Как ты сегодня?
      </h2>

      <div className="mt-3 flex justify-between gap-2">
        {MOODS.map((m) => {
          const selected = todayMood === m.value
          return (
            <motion.button
              type="button"
              aria-pressed={selected}
              aria-label={m.label}
              title={m.label}
              onClick={() => handleCheckIn(m.value)}
              /* запись уже летит — второй тап разошёлся бы с базой */
              disabled={saving}
              /* key завязан на selected: выбор эмодзи перезапускает «всплеск» */
              key={`${m.value}-${selected}`}
              initial={false}
              animate={
                selected
                  ? { scale: [1, 1.35, 1.12], rotate: [0, -8, 0] }
                  : { scale: 1, rotate: 0 }
              }
              transition={{ type: 'spring', stiffness: 400, damping: 12 }}
              whileTap={{ y: 3, boxShadow: '0 1px 0 var(--color-ink)' }}
              className={`sticker-sm gloss grid h-12 w-12 shrink-0 cursor-pointer select-none place-items-center text-2xl disabled:cursor-wait ${
                selected ? 'bg-grape' : 'bg-panel-deep'
              }`}
            >
              {m.emoji}
            </motion.button>
          )
        })}
      </div>

      <AnimatePresence>
        {todayMood !== null && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <p className="mt-3 font-body text-sm font-semibold text-frost">
              {supportPhrase(todayMood)}
            </p>

            <div className="mt-3 flex items-end justify-between gap-2">
              {days.map((d) => {
                const mood = moodByDay.get(dayKey(d))
                return (
                  <div key={dayKey(d)} className="flex flex-1 flex-col items-center gap-1">
                    <div className="flex h-14 w-full items-end">
                      {mood ? (
                        <motion.div
                          className="w-full rounded-md border-2 border-ink"
                          style={{
                            backgroundColor: `var(--color-${MOODS[mood - 1].color})`,
                          }}
                          initial={{ height: 0 }}
                          animate={{ height: `${(mood / 5) * 100}%` }}
                          transition={{ type: 'spring', stiffness: 120, damping: 16 }}
                        />
                      ) : (
                        /* день без чек-ина — приглушённая заглушка */
                        <div className="h-1.5 w-full rounded-md bg-ink/50" />
                      )}
                    </div>
                    <span className="font-display text-[0.6rem] font-extrabold uppercase text-mist">
                      {WEEKDAYS[d.getDay()]}
                    </span>
                  </div>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  )
}
