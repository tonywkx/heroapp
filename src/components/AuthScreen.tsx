import { useState } from 'react'
import { Card } from './ui/Card'
import { Button } from './ui/Button'
import { Input } from './ui/Input'
import { Avatar } from './Avatar'
import type { AvatarGender } from './Avatar'
import { GenderPicker } from './GenderPicker'
import { useAuth } from '../store/auth'

type Mode = 'signin' | 'signup'

export function AuthScreen() {
  const { signIn, signUp, signInWithGoogle } = useAuth()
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

  async function google() {
    setBusy(true)
    setError(null)
    setNotice(null)
    /* при успехе браузер уходит на Google — управление сюда уже не вернётся */
    const result = await signInWithGoogle()
    if (result.kind === 'error') {
      setError(result.message)
      setBusy(false)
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
              <GenderPicker value={gender} onChange={setGender} />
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

          <div className="flex items-center gap-3 py-1">
            <span className="h-px flex-1 bg-mist/25" />
            <span className="font-display text-xs font-extrabold uppercase text-mist">
              или
            </span>
            <span className="h-px flex-1 bg-mist/25" />
          </div>

          <Button variant="ghost" size="lg" disabled={busy} onClick={google}>
            <span className="flex items-center justify-center gap-2">
              <GoogleLogo />
              Войти через Google
            </span>
          </Button>
        </div>
      </Card>
    </div>
  )
}

/** Фирменный многоцветный логотип Google (inline-SVG, без зависимостей) */
function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8a12 12 0 1 1 7.9-21l5.7-5.7A20 20 0 1 0 24 44a20 20 0 0 0 19.6-23.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8A12 12 0 0 1 24 12c3 0 5.8 1.2 7.9 3l5.7-5.7A20 20 0 0 0 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A12 12 0 0 1 12.7 28l-6.5 5A20 20 0 0 0 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C36.9 41.4 44 36 44 24c0-1.2-.1-2.4-.4-3.5z"
      />
    </svg>
  )
}
