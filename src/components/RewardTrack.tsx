import { useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { RARITIES, rewardsWithState } from '../lib/rewards'

interface RewardTrackProps {
  level: number
}

/** «уровень / уровня / уровней» */
function levelsWord(n: number): string {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return 'уровень'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'уровня'
  return 'уровней'
}

/** Горизонтальная лента наград за уровни — мини battle pass */
export function RewardTrack({ level }: RewardTrackProps) {
  const { rewards, nextIndex } = rewardsWithState(level)
  const reduceMotion = useReducedMotion()
  const focusRef = useRef<HTMLDivElement>(null)

  // при маунте подкручиваем ленту к текущей позиции героя
  useEffect(() => {
    focusRef.current?.scrollIntoView({
      behavior: 'auto',
      inline: 'center',
      block: 'nearest',
    })
  }, [])

  const toNext = nextIndex >= 0 ? rewards[nextIndex].level - level : 0
  // куда крутить ленту: к следующей цели, а если всё собрано — к концу
  const focusIndex = nextIndex >= 0 ? nextIndex : rewards.length - 1

  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-sm font-extrabold uppercase text-mist">
          Трек героя
        </h2>
        <p className="font-display text-[0.65rem] font-semibold text-mist">
          {nextIndex >= 0
            ? `До следующей награды: ${toNext} ${levelsWord(toNext)}`
            : 'Все награды собраны!'}
        </p>
      </div>

      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-3 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {rewards.map((r, i) => {
          const rarity = RARITIES[r.rarity]
          const isNext = i === nextIndex
          return (
            <div
              key={r.level}
              ref={i === focusIndex ? focusRef : undefined}
              className="relative shrink-0 snap-center"
            >
              {/* подсветка ближайшей цели */}
              {isNext && (
                <motion.div
                  aria-hidden
                  className="pointer-events-none absolute -inset-1.5 rounded-[1.5rem] border-2"
                  style={{ borderColor: rarity.hex }}
                  animate={reduceMotion ? { opacity: 0.8 } : { opacity: [0.25, 0.9, 0.25] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                />
              )}

              <div
                className={`sticker flex h-36 w-28 flex-col items-center justify-between p-2 text-center ${
                  r.unlocked ? 'bg-panel' : 'bg-panel-deep opacity-60 grayscale'
                }`}
                style={r.unlocked ? { borderColor: rarity.hex } : undefined}
              >
                <span className="sticker-sm bg-ink/60 px-2 py-0.5 font-display text-[0.6rem] font-extrabold text-mist">
                  Ур. {r.level}
                </span>

                <span className="text-3xl" aria-hidden>
                  {r.unlocked ? r.emoji : '🔒'}
                </span>

                <p
                  className={`line-clamp-2 text-[0.7rem] font-bold leading-tight ${
                    r.unlocked ? 'text-frost' : 'text-mist'
                  }`}
                >
                  {r.title}
                </p>

                {/* плашка рарности */}
                <span
                  className="sticker-sm w-full px-1 py-0.5 font-display text-[0.55rem] font-extrabold uppercase text-ink"
                  style={{
                    backgroundColor: rarity.hex,
                    boxShadow: '0 2px 0 var(--color-ink)',
                  }}
                >
                  {rarity.label}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
