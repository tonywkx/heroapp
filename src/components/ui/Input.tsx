import type { InputHTMLAttributes } from 'react'

type InputProps = InputHTMLAttributes<HTMLInputElement>

/** Текстовое поле в стиле дизайн-системы (стикер + фокус-обводка grape) */
export function Input({ className = '', ...rest }: InputProps) {
  return (
    <input
      className={`sticker-sm w-full bg-panel-deep px-3 py-2.5 font-bold text-frost placeholder:text-mist/60 outline-none focus:border-grape ${className}`}
      {...rest}
    />
  )
}
