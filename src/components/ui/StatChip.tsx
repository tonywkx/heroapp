import type { StatId } from '../../lib/stats'
import { STATS } from '../../lib/stats'

interface StatChipProps {
  stat: StatId
  /** Показывать только эмодзи и код, без названия */
  compact?: boolean
}

/** Цветная плашка стата — вешается на квесты и карточки */
export function StatChip({ stat, compact }: StatChipProps) {
  const def = STATS[stat]
  return (
    <span
      className="sticker-sm inline-flex items-center gap-1 px-2 py-0.5 font-display text-xs font-extrabold text-ink"
      style={{ backgroundColor: def.hex, boxShadow: '0 2px 0 var(--color-ink)' }}
    >
      <span>{def.emoji}</span>
      <span>{def.code}</span>
      {!compact && <span className="font-body font-bold">· {def.label}</span>}
    </span>
  )
}
