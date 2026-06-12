import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Button } from './ui/Button'
import { LevelBadge } from './ui/LevelBadge'
import { STAT_LIST, levelFromXp, titleForLevel } from '../lib/stats'
import { useQuests } from '../store/quests'

const RAY_COUNT = 10
const CONFETTI_COUNT = 26
const CONFETTI_PALETTE = STAT_LIST.map((s) => s.hex)

interface ConfettiPiece {
  id: number
  hex: string
  /** Конечный сдвиг разлёта от центра, px */
  dx: number
  dy: number
  size: number
  rotate: number
  delay: number
  duration: number
}

function makeConfetti(): ConfettiPiece[] {
  return Array.from({ length: CONFETTI_COUNT }, (_, i) => {
    const angle = Math.random() * Math.PI * 2
    const dist = 100 + Math.random() * 200
    return {
      id: i,
      hex: CONFETTI_PALETTE[i % CONFETTI_PALETTE.length],
      dx: Math.cos(angle) * dist,
      dy: Math.sin(angle) * dist - 60,
      size: 7 + Math.random() * 6,
      rotate: (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 420),
      delay: Math.random() * 0.25,
      duration: 1.4 + Math.random() * 0.8,
    }
  })
}

/** Полноэкранное празднование нового уровня. Сам следит за totalXp — пропсов нет. */
export function LevelUpOverlay() {
  const totalXp = useQuests((s) => s.totalXp)
  const loading = useQuests((s) => s.loading)
  const level = levelFromXp(totalXp).level

  const prevLevel = useRef<number | null>(null)
  const [shown, setShown] = useState<number | null>(null)

  useEffect(() => {
    /* пока стор грузится, totalXp ещё «не настоящий» — сравнивать не с чем */
    if (loading) {
      prevLevel.current = null
      return
    }
    if (prevLevel.current !== null && level > prevLevel.current) setShown(level)
    prevLevel.current = level
  }, [level, loading])

  /* Escape + блокировка скролла, пока оверлей открыт */
  useEffect(() => {
    if (shown === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShown(null)
    }
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [shown])

  const reduceMotion = useMemo(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )
  const confetti = useMemo(
    () => (shown !== null && !reduceMotion ? makeConfetti() : []),
    [shown, reduceMotion],
  )

  const close = () => setShown(null)

  return (
    <AnimatePresence>
      {shown !== null && (
        <motion.div
          className="fixed inset-0 z-[60]"
          role="dialog"
          aria-modal="true"
          aria-label="Новый уровень"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-ink/80" onClick={close} />

          {!reduceMotion && (
            <>
              {/* Лучи из центра */}
              <div className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 120, damping: 18 }}
                >
                  <motion.div
                    className="relative h-0 w-0"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
                  >
                    {Array.from({ length: RAY_COUNT }, (_, i) => (
                      <div
                        key={i}
                        className="absolute left-0 top-0 h-[75vmax] w-9 origin-top bg-gradient-to-b from-sunburst/30 via-sunburst/10 to-transparent"
                        style={{
                          transform: `translateX(-50%) rotate(${(360 / RAY_COUNT) * i}deg)`,
                        }}
                      />
                    ))}
                  </motion.div>
                </motion.div>
              </div>

              {/* Конфетти: разлёт из центра, потом падение с вращением */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                {confetti.map((p) => (
                  <motion.div
                    key={p.id}
                    className="absolute left-1/2 top-[45%] rounded-sm"
                    style={{ width: p.size, height: p.size, backgroundColor: p.hex }}
                    initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                    animate={{
                      x: [0, p.dx, p.dx * 1.15],
                      y: [0, p.dy, p.dy + 480],
                      rotate: p.rotate,
                      opacity: [1, 1, 0],
                    }}
                    transition={{
                      duration: p.duration,
                      delay: p.delay,
                      times: [0, 0.35, 1],
                      ease: 'easeOut',
                    }}
                  />
                ))}
              </div>
            </>
          )}

          <div className="pointer-events-none absolute inset-0 grid place-items-center p-6">
            <motion.div
              className="pointer-events-auto flex flex-col items-center gap-4 text-center"
              initial={
                reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0, rotate: -18 }
              }
              animate={
                reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, rotate: 0 }
              }
              exit={{ opacity: 0 }}
              transition={
                reduceMotion
                  ? { duration: 0.2 }
                  : { type: 'spring', stiffness: 260, damping: 15, delay: 0.1 }
              }
            >
              <LevelBadge level={shown} size="lg" />
              <div>
                <div className="font-display text-2xl font-black uppercase text-sunburst">
                  Новый уровень!
                </div>
                <div className="mt-1 font-display text-sm font-extrabold uppercase text-frost">
                  {titleForLevel(shown)}
                </div>
              </div>
              <Button size="lg" onClick={close}>
                Дальше!
              </Button>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
