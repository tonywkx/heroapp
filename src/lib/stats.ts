export type StatId = 'str' | 'int' | 'mnd' | 'cha' | 'gld'

export interface StatDef {
  id: StatId
  /** Короткий игровой код */
  code: string
  /** Название на русском */
  label: string
  emoji: string
  /** Имя цвета из палитры (tailwind-токен) */
  color: string
  /** hex для SVG/градиентов, где tailwind-классы не работают */
  hex: string
  description: string
}

export const STATS: Record<StatId, StatDef> = {
  str: {
    id: 'str',
    code: 'STR',
    label: 'Здоровье',
    emoji: '💪',
    color: 'blaze',
    hex: '#ff4f7b',
    description: 'Спорт, сон, еда',
  },
  int: {
    id: 'int',
    code: 'INT',
    label: 'Развитие',
    emoji: '🧠',
    color: 'sky',
    hex: '#3fc1ff',
    description: 'Учёба, чтение, работа',
  },
  mnd: {
    id: 'mnd',
    code: 'MND',
    label: 'Гармония',
    emoji: '✨',
    color: 'grape',
    hex: '#c168ff',
    description: 'Медитация, отдых, настроение',
  },
  cha: {
    id: 'cha',
    code: 'CHA',
    label: 'Общение',
    emoji: '🤝',
    color: 'volt',
    hex: '#2dffb3',
    description: 'Встречи, звонки, близкие',
  },
  gld: {
    id: 'gld',
    code: 'GLD',
    label: 'Деньги',
    emoji: '💰',
    color: 'tang',
    hex: '#ff9440',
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
