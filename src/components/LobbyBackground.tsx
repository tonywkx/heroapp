import { motion, useReducedMotion } from 'framer-motion'
import { PALETTE } from '../lib/palette'

interface LobbyBackgroundProps {
  /** id надетого фона (bg-starfall / bg-cosmos) или null */
  id: string | null
}

/** Точки звездопада — статичная раскладка, мерцают по-разному */
const STARS = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 47) % 100,
  top: (i * 73) % 100,
  size: 1.5 + ((i * 7) % 3),
  delay: (i % 5) * 0.4,
}))

/**
 * Анимированный фон лобби за всем дашбордом. Рисуется только при надетом фоне;
 * по дефолту экран не меняется. fixed + -z-10 — позади контента, не ловит клики.
 */
export function LobbyBackground({ id }: LobbyBackgroundProps) {
  const reduce = useReducedMotion()
  if (!id) return null

  const tint = id === 'bg-cosmos' ? PALETTE.grape : PALETTE.sky
  const starColor = id === 'bg-cosmos' ? PALETTE.sunburst : PALETTE.frost

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* мягкое цветное свечение по верху экрана */}
      <div
        className="absolute inset-x-0 top-0 h-2/3 opacity-40"
        style={{
          background: `radial-gradient(120% 80% at 50% 0%, ${tint}55 0%, transparent 70%)`,
        }}
      />
      {/* звёзды/искры */}
      {STARS.map((s, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full"
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: s.size,
            height: s.size,
            backgroundColor: starColor,
          }}
          initial={false}
          animate={reduce ? { opacity: 0.5 } : { opacity: [0.15, 0.9, 0.15] }}
          transition={{
            duration: 2.6,
            repeat: Infinity,
            delay: s.delay,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  )
}
