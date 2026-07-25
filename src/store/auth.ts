import { create } from 'zustand'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

/** Результат входа/регистрации: ok — успех; confirm — нужно подтвердить почту; error — текст ошибки */
export type AuthResult =
  | { kind: 'ok' }
  | { kind: 'confirm' }
  | { kind: 'error'; message: string }

interface AuthState {
  session: Session | null
  /** true после первой проверки сессии — до этого показываем сплэш */
  ready: boolean
  init: () => void
  signIn: (email: string, password: string) => Promise<AuthResult>
  signUp: (
    name: string,
    gender: string,
    email: string,
    password: string,
  ) => Promise<AuthResult>
  /** Вход через Google. Уводит на страницу провайдера, сессия появится после возврата. */
  signInWithGoogle: () => Promise<AuthResult>
  signOut: () => Promise<void>
}

/** Id текущего пользователя. Бросает, если сессии нет — вызывать только под гейтом авторизации. */
export function currentUserId(): string {
  const session = useAuth.getState().session
  if (!session) throw new Error('Нет активной сессии')
  return session.user.id
}

let initialized = false

export const useAuth = create<AuthState>((set) => ({
  session: null,
  ready: false,

  init: () => {
    if (initialized) return
    initialized = true
    /* .catch обязателен: при недоступном/битом URL getSession() может отклониться,
       и без него ready навсегда останется false — приложение зависнет на сплэше */
    supabase.auth
      .getSession()
      .then(({ data }) => set({ session: data.session, ready: true }))
      .catch(() => set({ session: null, ready: true }))
    supabase.auth.onAuthStateChange((_event, session) => {
      /* setTimeout обязателен: синхронный set() заставляет React выполнить эффекты
         (и запросы к БД) внутри колбэка, который держит auth-блокировку supabase-js —
         запросы ждут её освобождения, и приложение виснет на «Загружаем твой мир» */
      setTimeout(() => set({ session, ready: true }), 0)
    })
  },

  signIn: async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error ? { kind: 'error', message: error.message } : { kind: 'ok' }
  },

  signUp: async (name, gender, email, password) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      /* onboarded:true — пол/имя собраны формой; триггер проставит флаг, онбординг не нужен */
      options: { data: { name, gender, onboarded: true } },
    })
    if (error) return { kind: 'error', message: error.message }
    /* включено подтверждение почты — сессии ещё нет */
    if (!data.session) return { kind: 'confirm' }
    return { kind: 'ok' }
  },

  signInWithGoogle: async () => {
    /* redirectTo = текущий origin: сам разрулит localhost и прод; роутера нет,
       supabase-js подхватит токен из URL при возврате (detectSessionInUrl) */
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    return error ? { kind: 'error', message: error.message } : { kind: 'ok' }
  },

  signOut: async () => {
    await supabase.auth.signOut()
  },
}))
