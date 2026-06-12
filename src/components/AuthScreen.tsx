import { useState } from 'react'
import { Card } from './ui/Card'
import { Button } from './ui/Button'
import { Avatar } from './Avatar'
import { useAuth } from '../store/auth'

type Mode = 'signin' | 'signup'

const inputClass =
  'sticker-sm w-full bg-panel-deep px-3 py-2.5 font-bold text-frost placeholder:text-mist/60 outline-none focus:border-grape'

export function AuthScreen() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<Mode>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const canSubmit =
    email.trim() && password.length >= 6 && (mode === 'signin' || name.trim())

  async function submit() {
    setBusy(true)
    setError(null)
    setNotice(null)
    const err =
      mode === 'signin'
        ? await signIn(email.trim(), password)
        : await signUp(name.trim(), email.trim(), password)
    setBusy(false)
    if (err === 'CONFIRM_EMAIL') {
      setNotice('Почти готово! Подтверди почту по ссылке из письма и войди.')
      setMode('signin')
    } else if (err) {
      setError(err)
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-4 py-10">
      <div className="text-center">
        <Avatar mood="happy" size={150} />
        <h1 className="mt-3 font-display text-2xl font-black uppercase tracking-wide">
          GameLife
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
              onClick={() => {
                setMode(t.id)
                setError(null)
              }}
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
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Имя героя"
              maxLength={30}
              className={inputClass}
            />
          )}
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Почта"
            type="email"
            autoComplete="email"
            className={inputClass}
          />
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && canSubmit && submit()}
            placeholder="Пароль (от 6 символов)"
            type="password"
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            className={inputClass}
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
