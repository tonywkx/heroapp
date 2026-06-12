import type { HTMLAttributes } from 'react'

type CardProps = HTMLAttributes<HTMLDivElement> & {
  /** Вложенная, более тёмная поверхность */
  deep?: boolean
}

export function Card({ deep, className = '', ...rest }: CardProps) {
  return (
    <div
      className={`sticker p-4 ${deep ? 'bg-panel-deep' : 'bg-panel'} ${className}`}
      {...rest}
    />
  )
}
