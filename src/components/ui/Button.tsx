import type { ButtonHTMLAttributes } from 'react'
import { motion } from 'framer-motion'

const variants = {
  primary: 'bg-sunburst text-ink',
  success: 'bg-volt text-ink',
  danger: 'bg-blaze text-ink',
  ghost: 'bg-panel text-frost',
} as const

type ButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'onAnimationStart' | 'onDragStart' | 'onDragEnd' | 'onDrag'
> & {
  variant?: keyof typeof variants
  size?: 'md' | 'lg'
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  ...rest
}: ButtonProps) {
  return (
    <motion.button
      whileTap={{ y: 3, boxShadow: '0 1px 0 var(--color-ink)' }}
      className={`sticker-sm gloss font-display font-extrabold uppercase tracking-wide cursor-pointer select-none disabled:opacity-50 disabled:cursor-default ${
        size === 'lg' ? 'px-6 py-3.5 text-base' : 'px-4 py-2 text-sm'
      } ${variants[variant]} ${className}`}
      {...rest}
    />
  )
}
