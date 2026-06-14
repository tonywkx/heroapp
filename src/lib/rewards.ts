import { PALETTE } from './palette'

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary'

export interface RarityDef {
  id: Rarity
  /** Название на русском */
  label: string
  /** hex токена палитры — для обводок/ленточек, где tailwind-классы не работают */
  hex: string
}

export const RARITIES: Record<Rarity, RarityDef> = {
  common: { id: 'common', label: 'Обычная', hex: PALETTE.mist },
  rare: { id: 'rare', label: 'Редкая', hex: PALETTE.sky },
  epic: { id: 'epic', label: 'Эпик', hex: PALETTE.grape },
  legendary: { id: 'legendary', label: 'Легендарка', hex: PALETTE.sunburst },
}

export interface Reward {
  /** Уровень, на котором награда открывается */
  level: number
  emoji: string
  title: string
  rarity: Rarity
}

/** Трек героя: чаще в начале, реже к концу — чтобы старт ощущался щедрым */
export const REWARDS: Reward[] = [
  { level: 2, emoji: '🎉', title: 'Стикер «Погнали!»', rarity: 'common' },
  { level: 3, emoji: '🧢', title: 'Кепка новобранца', rarity: 'common' },
  { level: 4, emoji: '🖼️', title: 'Рамка аватара «Неон»', rarity: 'rare' },
  { level: 5, emoji: '⏰', title: 'Титул «Укротитель будильника»', rarity: 'rare' },
  { level: 6, emoji: '🧃', title: 'Стикер «Сок мотивации»', rarity: 'common' },
  { level: 8, emoji: '🧥', title: 'Худи «Полуночный гриндер»', rarity: 'epic' },
  { level: 10, emoji: '🌌', title: 'Фон лобби «Звездопад»', rarity: 'epic' },
  { level: 12, emoji: '🥋', title: 'Титул «Сенсей повседневности»', rarity: 'rare' },
  { level: 14, emoji: '😎', title: 'Стикер «Изи катка»', rarity: 'common' },
  { level: 16, emoji: '🏆', title: 'Рамка аватара «Золотое сечение»', rarity: 'epic' },
  { level: 18, emoji: '🐉', title: 'Питомец лобби: дракончик', rarity: 'epic' },
  { level: 21, emoji: '🕶️', title: 'Титул «Босс своей жизни»', rarity: 'epic' },
  { level: 25, emoji: '👑', title: 'Аура «Сияние ачивера»', rarity: 'legendary' },
  { level: 30, emoji: '🚀', title: 'Скин «Космогерой»', rarity: 'legendary' },
]

export interface RewardState extends Reward {
  unlocked: boolean
}

/**
 * Награды с флагом открытости по текущему уровню.
 * nextIndex — индекс ближайшей ещё закрытой награды (-1, если всё собрано).
 */
export function rewardsWithState(level: number): {
  rewards: RewardState[]
  nextIndex: number
} {
  const rewards = REWARDS.map((r) => ({ ...r, unlocked: level >= r.level }))
  return { rewards, nextIndex: rewards.findIndex((r) => !r.unlocked) }
}
