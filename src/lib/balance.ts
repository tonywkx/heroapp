import type { StatId } from './stats'
import { STATS, STAT_LIST } from './stats'

export interface BalanceHint {
  /** Стат, который сильно отстаёт и которому стоит уделить внимание */
  stat: StatId
  /** Мягкий текст-подсказка в игровом тоне */
  message: string
}

/* Порог: подсказку показываем, только когда уже накоплено достаточно XP,
   чтобы перекос был осмысленным, а не шумом первых квестов. */
const MIN_TOTAL_XP = 200

/**
 * Анти-выгорание: ищем заметный перекос билда. Если самый прокачанный стат
 * существенно опережает самый отстающий — мягко предлагаем заняться отстающим.
 * НЕ наказываем (CLAUDE.md): это приглашение, а не штраф. Возвращаем null, если
 * билд достаточно ровный или прогресса ещё мало.
 */
export function balanceHint(statXp: Record<StatId, number>): BalanceHint | null {
  const total = STAT_LIST.reduce((s, st) => s + statXp[st.id], 0)
  if (total < MIN_TOTAL_XP) return null

  const sorted = [...STAT_LIST].sort((a, b) => statXp[a.id] - statXp[b.id])
  const lowest = sorted[0]
  const highest = sorted[sorted.length - 1]

  const max = statXp[highest.id]
  const min = statXp[lowest.id]
  /* перекос: отстающий стат меньше четверти от лидера */
  if (max === 0 || min / max > 0.25) return null

  const def = STATS[lowest.id]
  /* особый случай: отстаёт Гармония (отдых/ментальное здоровье) — мягче и важнее */
  const message =
    lowest.id === 'mnd'
      ? `Ты много пашешь, а «${def.label}» проседает. Запланируй отдых — это тоже прокачка ✨`
      : `Перекос в билде: «${def.label}» отстаёт. Один квест сюда — и баланс ровнее 🎯`

  return { stat: lowest.id, message }
}
