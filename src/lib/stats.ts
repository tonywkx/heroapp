import { PALETTE } from './palette'

export type StatId = 'str' | 'int' | 'mnd' | 'cha' | 'gld'

export interface StatDef {
  id: StatId
  /** Название на русском */
  label: string
  emoji: string
  /** hex для SVG/градиентов, где tailwind-классы не работают */
  hex: string
  description: string
}

export const STATS: Record<StatId, StatDef> = {
  str: {
    id: 'str',
    label: 'Здоровье',
    emoji: '💪',
    hex: PALETTE.blaze,
    description: 'Спорт, сон, еда',
  },
  int: {
    id: 'int',
    label: 'Развитие',
    emoji: '🧠',
    hex: PALETTE.sky,
    description: 'Учёба, чтение, работа',
  },
  mnd: {
    id: 'mnd',
    label: 'Гармония',
    emoji: '✨',
    hex: PALETTE.grape,
    description: 'Медитация, отдых, настроение',
  },
  cha: {
    id: 'cha',
    label: 'Общение',
    emoji: '🤝',
    hex: PALETTE.volt,
    description: 'Встречи, звонки, близкие',
  },
  gld: {
    id: 'gld',
    label: 'Деньги',
    emoji: '💰',
    hex: PALETTE.tang,
    description: 'Финансы, работа над доходом, быт',
  },
}

export const STAT_LIST = Object.values(STATS)

/** XP, необходимый для перехода с уровня level на следующий */
export function xpForLevel(level: number): number {
  return Math.round(100 * Math.pow(level, 1.5))
}

/** Игровой титул героя по уровню */
const TITLES: Array<[number, string]> = [
  [1, 'Новичок'],
  [3, 'Искатель приключений'],
  [5, 'Боец рутины'],
  [8, 'Герой будней'],
  [12, 'Гроза дедлайнов'],
  [18, 'Легенда района'],
  [25, 'Властелин жизни'],
]

export function titleForLevel(level: number): string {
  let title = TITLES[0][1]
  for (const [min, t] of TITLES) {
    if (level >= min) title = t
  }
  return title
}

/** Уровень и прогресс внутри уровня по суммарному XP */
export function levelFromXp(totalXp: number): {
  level: number
  intoLevel: number
  needed: number
} {
  let level = 1
  let rest = totalXp
  while (rest >= xpForLevel(level)) {
    rest -= xpForLevel(level)
    level += 1
  }
  return { level, intoLevel: rest, needed: xpForLevel(level) }
}

/** Суммарный XP, нужный чтобы достичь начала уровня `level` (ур.1 = 0 XP) */
export function totalXpForLevel(level: number): number {
  let sum = 0
  for (let l = 1; l < level; l++) sum += xpForLevel(l)
  return sum
}
