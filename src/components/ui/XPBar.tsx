import { motion } from 'framer-motion'
import { PALETTE } from '../../lib/palette'

interface XPBarProps {
  value: number
  max: number
  /** hex заливки; по умолчанию золото XP */
  hex?: string
  /** Высота бара */
  size?: 'sm' | 'md'
  showLabel?: boolean
}

/** Глянцевая «колба» прогресса — фирменный элемент heroapp */
export function XPBar({
  value,
  max,
  hex = PALETTE.sunburst,
  size = 'md',
  showLabel = true,
}: XPBarProps) {
  const pct = Math.min(100, (value / max) * 100)
  return (
    <div className="w-full">
      <div
        className={`sticker-sm gloss bg-ink/60 ${size === 'md' ? 'h-7' : 'h-4'}`}
        role="progressbar"
        aria-valuenow={value}
        aria-valuemax={max}
      >
        <motion.div
          className="h-full rounded-full"
          style={{ background: `linear-gradient(180deg, ${hex}, ${hex}cc)` }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ type: 'spring', stiffness: 60, damping: 15 }}
        />
      </div>
      {showLabel && (
        <p className="mt-1 text-right font-display text-xs font-semibold text-mist">
          {value} / {max} XP
        </p>
      )}
    </div>
  )
}
