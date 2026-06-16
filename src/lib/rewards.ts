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

/** Что это за награда — для понятной подписи в подсказке */
export type RewardKind = 'sticker' | 'cosmetic' | 'title' | 'pet'

export const REWARD_KINDS: Record<RewardKind, string> = {
  sticker: 'Стикер',
  cosmetic: 'Косметика аватара',
  title: 'Титул героя',
  pet: 'Питомец лобби',
}

export interface Reward {
  /** Уровень, на котором награда открывается */
  level: number
  emoji: string
  title: string
  rarity: Rarity
  kind: RewardKind
  /** Что даёт награда — текст подсказки */
  description: string
}

/** Трек героя: чаще в начале, реже к концу — чтобы старт ощущался щедрым */
export const REWARDS: Reward[] = [
  { level: 2, emoji: '🎉', title: 'Стикер «Погнали!»', rarity: 'common', kind: 'sticker', description: 'Праздничный стикер для профиля — за первые шаги героя.' },
  { level: 3, emoji: '🧢', title: 'Кепка новобранца', rarity: 'common', kind: 'cosmetic', description: 'Первый головной убор для аватара.' },
  { level: 4, emoji: '🖼️', title: 'Рамка аватара «Неон»', rarity: 'rare', kind: 'cosmetic', description: 'Светящаяся рамка вокруг твоего персонажа.' },
  { level: 5, emoji: '⏰', title: 'Титул «Укротитель будильника»', rarity: 'rare', kind: 'title', description: 'Титул рядом с именем — для тех, кто справляется с утром.' },
  { level: 6, emoji: '🧃', title: 'Стикер «Сок мотивации»', rarity: 'common', kind: 'sticker', description: 'Заряженный стикер для коллекции.' },
  { level: 8, emoji: '🧥', title: 'Худи «Полуночный гриндер»', rarity: 'epic', kind: 'cosmetic', description: 'Новый скин одежды для аватара.' },
  { level: 10, emoji: '🌌', title: 'Фон лобби «Звездопад»', rarity: 'epic', kind: 'cosmetic', description: 'Анимированный фон главного экрана.' },
  { level: 12, emoji: '🥋', title: 'Титул «Сенсей повседневности»', rarity: 'rare', kind: 'title', description: 'Титул мастера рутины рядом с именем.' },
  { level: 14, emoji: '😎', title: 'Стикер «Изи катка»', rarity: 'common', kind: 'sticker', description: 'Стикер для тех, кому всё нипочём.' },
  { level: 16, emoji: '🏆', title: 'Рамка аватара «Золотое сечение»', rarity: 'epic', kind: 'cosmetic', description: 'Золотая рамка вокруг персонажа.' },
  { level: 18, emoji: '🐉', title: 'Питомец лобби: дракончик', rarity: 'epic', kind: 'pet', description: 'Дракончик поселится рядом с аватаром на дашборде.' },
  { level: 21, emoji: '🕶️', title: 'Титул «Босс своей жизни»', rarity: 'epic', kind: 'title', description: 'Дерзкий титул для уверенных в себе.' },
  { level: 25, emoji: '👑', title: 'Аура «Сияние ачивера»', rarity: 'legendary', kind: 'cosmetic', description: 'Легендарное свечение вокруг персонажа.' },
  { level: 30, emoji: '🚀', title: 'Скин «Космогерой»', rarity: 'legendary', kind: 'cosmetic', description: 'Полный космический образ — вершина трека.' },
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
