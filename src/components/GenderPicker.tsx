import type { AvatarGender } from './Avatar'

const GENDERS: { id: AvatarGender; label: string }[] = [
  { id: 'female', label: 'Девушка' },
  { id: 'male', label: 'Парень' },
  { id: 'neutral', label: 'Неважно' },
]

interface GenderPickerProps {
  value: AvatarGender
  onChange: (gender: AvatarGender) => void
}

/** Выбор пола героя (влияет на аватар). Используется в регистрации и онбординге. */
export function GenderPicker({ value, onChange }: GenderPickerProps) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {GENDERS.map((g) => (
        <button
          key={g.id}
          type="button"
          onClick={() => onChange(g.id)}
          aria-pressed={value === g.id}
          className={`sticker-sm cursor-pointer px-2 py-2 font-display text-xs font-extrabold ${
            value === g.id ? 'bg-grape text-ink' : 'bg-panel-deep text-frost'
          }`}
        >
          {g.label}
        </button>
      ))}
    </div>
  )
}
