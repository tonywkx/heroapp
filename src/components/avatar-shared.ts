/** Настроения от подавленного к восторженному (совпадают со шкалой mood 1–5) */
export type AvatarMood = 'drained' | 'down' | 'neutral' | 'happy' | 'hyped'

/** Пол героя — влияет на причёску, силуэт и одежду */
export type AvatarGender = 'female' | 'male' | 'neutral'

export interface AvatarProps {
  mood?: AvatarMood
  gender?: AvatarGender
  size?: number
}

/** Числовой «уровень бодрости» 0..1 — управляет силой реакции-анимации */
export const ENERGY: Record<AvatarMood, number> = {
  drained: 0,
  down: 0.25,
  neutral: 0.5,
  happy: 0.8,
  hyped: 1,
}
