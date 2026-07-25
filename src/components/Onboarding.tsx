import { useState } from 'react'
import { Card } from './ui/Card'
import { Button } from './ui/Button'
import { Input } from './ui/Input'
import { Avatar } from './Avatar'
import type { AvatarGender } from './Avatar'
import { GenderPicker } from './GenderPicker'
import { useAuth } from '../store/auth'
import { useQuests } from '../store/quests'

/** Имя из аккаунта провайдера (Google кладёт его в user_metadata). Пустая строка, если нет. */
function nameFromSession(meta: Record<string, unknown> | undefined): string {
  const raw = meta?.name ?? meta?.full_name
  return typeof raw === 'string' ? raw.slice(0, 30) : ''
}

/** Экран после первого входа через OAuth: выбрать пол и имя героя (их провайдер не даёт). */
export function Onboarding() {
  const session = useAuth((s) => s.session)
  const completeOnboarding = useQuests((s) => s.completeOnboarding)

  const [name, setName] = useState(() => nameFromSession(session?.user.user_metadata))
  const [gender, setGender] = useState<AvatarGender>('neutral')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const canSubmit = name.trim().length > 0

  async function submit() {
    setBusy(true)
    setError(null)
    const ok = await completeOnboarding(name.trim(), gender)
    setBusy(false)
    if (!ok) setError('Не удалось сохранить. Проверь связь и попробуй ещё раз.')
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-4 py-10">
      <div className="text-center">
        {/* превью реагирует на выбранный пол */}
        <Avatar mood="happy" gender={gender} size={150} />
        <h1 className="mt-3 font-display text-2xl font-black lowercase tracking-wide">
          познакомимся?
        </h1>
        <p className="font-bold text-mist">Каким будет твой герой</p>
      </div>

      <Card>
        <div className="flex flex-col gap-3">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Имя героя"
            maxLength={30}
          />
          <GenderPicker value={gender} onChange={setGender} />

          {error && (
            <p className="sticker-sm bg-blaze/20 px-3 py-2 text-sm font-bold text-blaze">
              {error}
            </p>
          )}

          <Button size="lg" disabled={!canSubmit || busy} onClick={submit}>
            {busy ? '…' : 'Поехали'}
          </Button>
        </div>
      </Card>
    </div>
  )
}
