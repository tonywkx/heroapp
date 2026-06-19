import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { RARITIES, REWARD_KINDS, rewardsWithState } from '../lib/rewards'
import { isCosmetic } from '../lib/cosmetics'
import { totalXpForLevel } from '../lib/stats'
import { useQuests } from '../store/quests'

interface RewardTrackProps {
  level: number
  totalXp: number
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
export function RewardTrack({ level, totalXp }: RewardTrackProps) {
  const { rewards, nextIndex } = rewardsWithState(level)
  const equipped = useQuests((s) => s.equipped)
  const setEquipped = useQuests((s) => s.setEquipped)
  const reduceMotion = useReducedMotion()
  const trackRef = useRef<HTMLDivElement>(null)
  const focusRef = useRef<HTMLDivElement>(null)
  /** какая карточка раскрыта (наведение/тап) */
  const [openLevel, setOpenLevel] = useState<number | null>(null)

  // при маунте подкручиваем ТОЛЬКО саму ленту к текущей позиции героя.
  // scrollIntoView прокручивал бы всю страницу к этому блоку — не используем.
  useEffect(() => {
    const track = trackRef.current
    const card = focusRef.current
    if (!track || !card) return
    track.scrollLeft = card.offsetLeft - track.clientWidth / 2 + card.clientWidth / 2
  }, [])

  const toNext = nextIndex >= 0 ? rewards[nextIndex].level - level : 0
  // сколько XP осталось до ближайшей награды
  const xpToNext =
    nextIndex >= 0 ? totalXpForLevel(rewards[nextIndex].level) - totalXp : 0
  // куда крутить ленту: к следующей цели, а если всё собрано — к концу
  const focusIndex = nextIndex >= 0 ? nextIndex : rewards.length - 1

  return (
    <section>
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-sm font-extrabold uppercase text-mist">
          Трек героя
        </h2>
        <p className="font-display text-[0.65rem] font-semibold text-mist">
          {nextIndex >= 0
            ? `${toNext} ${levelsWord(toNext)} · ещё ${xpToNext} XP`
            : 'Все награды собраны!'}
        </p>
      </div>

      {/* как работает трек */}
      <p className="mb-2 text-xs font-semibold text-mist/80">
        Выполняй квесты → копи XP → повышай уровень. Каждый уровень открывает награду.
      </p>

      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-3 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {rewards.map((r, i) => {
          const rarity = RARITIES[r.rarity]
          const isNext = i === nextIndex
          const open = openLevel === r.level
          /* косметику можно надеть, когда она открыта */
          const wearable = r.unlocked && isCosmetic(r)
          const worn = wearable && equipped[r.slot] === r.id
          return (
            <div
              key={r.level}
              ref={i === focusIndex ? focusRef : undefined}
              className="relative shrink-0 snap-center"
              onMouseEnter={() => setOpenLevel(r.level)}
              onMouseLeave={() => setOpenLevel((cur) => (cur === r.level ? null : cur))}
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

              <button
                type="button"
                /* тап раскрывает подсказку на мобильном */
                onClick={() => setOpenLevel((cur) => (cur === r.level ? null : r.level))}
                aria-expanded={open}
                aria-label={`${r.title}. ${
                  r.unlocked ? 'Получено' : `Откроется на уровне ${r.level}`
                }`}
                className={`sticker flex h-40 w-28 cursor-pointer flex-col items-center justify-between p-2 text-center ${
                  r.unlocked ? 'bg-panel' : 'bg-panel-deep opacity-60 grayscale'
                }`}
                style={r.unlocked ? { borderColor: rarity.hex } : undefined}
              >
                {/* статус: надето / получено / нужный уровень */}
                <span
                  className={`sticker-sm px-2 py-0.5 font-display text-[0.6rem] font-extrabold ${
                    worn
                      ? 'bg-sunburst text-ink'
                      : r.unlocked
                        ? 'bg-volt text-ink'
                        : 'bg-ink/60 text-mist'
                  }`}
                >
                  {worn ? '★ Надето' : r.unlocked ? '✓ Открыто' : `Ур. ${r.level}`}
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
              </button>

              {/* надеть/снять прямо на карточке — для открытой косметики, без тапа по подсказке */}
              {wearable && (
                <motion.button
                  type="button"
                  onClick={() => setEquipped(r.slot, worn ? null : r.id)}
                  whileTap={{ y: 2, boxShadow: '0 1px 0 var(--color-ink)' }}
                  aria-label={worn ? `Снять: ${r.title}` : `Надеть: ${r.title}`}
                  className={`sticker-sm mt-2 w-full cursor-pointer px-2 py-1 font-display text-[0.65rem] font-extrabold uppercase ${
                    worn ? 'bg-panel text-frost' : 'bg-volt text-ink'
                  }`}
                >
                  {worn ? 'Снять' : 'Надеть'}
                </motion.button>
              )}

              {/* подсказка: что это и как получить */}
              <AnimatePresence>
                {open && (
                  <motion.div
                    role="tooltip"
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.15 }}
                    className="sticker absolute bottom-full left-1/2 z-20 mb-2 w-44 -translate-x-1/2 bg-panel-deep p-3 text-left"
                  >
                    <p className="font-display text-[0.6rem] font-extrabold uppercase" style={{ color: rarity.hex }}>
                      {REWARD_KINDS[r.kind]} · {rarity.label}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-frost">{r.description}</p>
                    {/* надеть/снять — кнопка на самой карточке; здесь только статус */}
                    {!wearable && (
                      <p className="mt-2 text-[0.7rem] font-bold text-mist">
                        {r.unlocked
                          ? '✓ Уже у тебя'
                          : `🔒 Открой уровень ${r.level}, чтобы получить`}
                      </p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
    </section>
  )
}
