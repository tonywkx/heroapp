import { lazy, Suspense } from 'react'
import { useReducedMotion } from 'framer-motion'
import type { AvatarProps } from './avatar-shared'
import { Avatar2D } from './Avatar2D'

export type { AvatarMood, AvatarGender } from './avatar-shared'

/* 3D грузим лениво — three.js не утяжеляет основной бандл, тянется только при показе */
const Avatar3D = lazy(() => import('./Avatar3D'))

/**
 * Персонаж игрока — чёрный ящик. Сейчас внутри 3D-чиби (react-three-fiber);
 * на время загрузки и при prefers-reduced-motion показываем лёгкий SVG-вариант.
 * Интерфейс (mood, gender, size) стабилен.
 */
export function Avatar(props: AvatarProps) {
  const reduce = useReducedMotion()
  if (reduce) return <Avatar2D {...props} />
  return (
    <Suspense fallback={<Avatar2D {...props} />}>
      <Avatar3D {...props} />
    </Suspense>
  )
}
