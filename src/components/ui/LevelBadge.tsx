import { PALETTE } from '../../lib/palette'

interface LevelBadgeProps {
  level: number
  size?: 'md' | 'lg'
}

/** Шестиугольный жетон уровня в золоте */
export function LevelBadge({ level, size = 'md' }: LevelBadgeProps) {
  const px = size === 'lg' ? 88 : 56
  return (
    <div
      className="relative grid place-items-center drop-shadow-[0_4px_0_var(--color-ink)]"
      style={{ width: px, height: px }}
      aria-label={`Уровень ${level}`}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0">
        <polygon
          points="50,3 93,27 93,73 50,97 7,73 7,27"
          fill={PALETTE.sunburst}
          stroke={PALETTE.ink}
          strokeWidth="6"
        />
        <polygon
          points="50,12 85,32 85,50 15,50 15,32"
          fill={PALETTE.sunburstLight}
          opacity="0.7"
        />
      </svg>
      <div className="relative text-center leading-none text-ink">
        <div className="font-display text-[0.5rem] font-extrabold uppercase">lvl</div>
        <div className={`font-display font-black ${size === 'lg' ? 'text-3xl' : 'text-lg'}`}>
          {level}
        </div>
      </div>
    </div>
  )
}
