import { useState } from 'react'
import { Card } from './ui/Card'
import { Button } from './ui/Button'
import { Input } from './ui/Input'
import { Avatar } from './Avatar'
import type { AvatarGender } from './avatar-shared'
import { useAuth } from '../store/auth'

type Mode = 'signin' | 'signup'

const GENDERS: { id: AvatarGender; label: string }[] = [
  { id: 'female', label: 'Девушка' },
  { id: 'male', label: 'Парень' },
  { id: 'neutral', label: 'Неважно' },
]

export function AuthScreen() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<Mode>('signin')
  const [name, setName] = useState('')
  const [gender, setGender] = useState<AvatarGender>('neutral')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const canSubmit =
    email.trim() && password.length >= 6 && (mode === 'signin' || name.trim())

  function switchMode(next: Mode) {
    setMode(next)
    setError(null)
    setNotice(null)
  }

  async function submit() {
    setBusy(true)
    setError(null)
    setNotice(null)
    const result =
      mode === 'signin'
        ? await signIn(email.trim(), password)
        : await signUp(name.trim(), gender, email.trim(), password)
    setBusy(false)
    if (result.kind === 'confirm') {
      setNotice('Почти готово! Подтверди почту по ссылке из письма и войди.')
      setMode('signin')
    } else if (result.kind === 'error') {
      setError(result.message)
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-4 py-10">
      <div className="text-center">
        {/* при регистрации превью реагирует на выбранный пол */}
        <Avatar mood="happy" gender={mode === 'signup' ? gender : 'neutral'} size={150} />
        <h1 className="mt-3 font-display text-2xl font-black lowercase tracking-wide">
          heroapp
        </h1>
        <p className="font-bold text-mist">Прокачай себя как персонажа</p>
      </div>

      <Card>
        <div className="mb-4 grid grid-cols-2 gap-2">
          {(
            [
              { id: 'signin', label: 'Вход' },
              { id: 'signup', label: 'Регистрация' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => switchMode(t.id)}
              aria-pressed={mode === t.id}
              className={`sticker-sm cursor-pointer px-2 py-2 font-display text-xs font-extrabold uppercase ${
                mode === t.id ? 'bg-sunburst text-ink' : 'bg-panel-deep text-frost'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3">
          {mode === 'signup' && (
            <>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Имя героя"
                maxLength={30}
              />
              <div className="grid grid-cols-3 gap-2">
                {GENDERS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGender(g.id)}
                    aria-pressed={gender === g.id}
                    className={`sticker-sm cursor-pointer px-2 py-2 font-display text-xs font-extrabold ${
                      gender === g.id ? 'bg-grape text-ink' : 'bg-panel-deep text-frost'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </>
          )}
          <Input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Почта"
            type="email"
            autoComplete="email"
          />
          <Input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && canSubmit && submit()}
            placeholder="Пароль (от 6 символов)"
            type="password"
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
          />

          {error && (
            <p className="sticker-sm bg-blaze/20 px-3 py-2 text-sm font-bold text-blaze">
              {error}
            </p>
          )}
          {notice && (
            <p className="sticker-sm bg-volt/15 px-3 py-2 text-sm font-bold text-volt">
              {notice}
            </p>
          )}

          <Button size="lg" disabled={!canSubmit || busy} onClick={submit}>
            {busy ? '…' : mode === 'signin' ? 'Войти' : 'Создать героя'}
          </Button>
        </div>
      </Card>
    </div>
  )
}
