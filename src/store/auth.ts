import { create } from 'zustand'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

interface AuthState {
  session: Session | null
  /** true после первой проверки сессии — до этого показываем сплэш */
  ready: boolean
  init: () => void
  signIn: (email: string, password: string) => Promise<string | null>
  signUp: (name: string, email: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
}

let initialized = false

export const useAuth = create<AuthState>((set) => ({
  session: null,
  ready: false,

  init: () => {
    if (initialized) return
    initialized = true
    supabase.auth.getSession().then(({ data }) => {
      set({ session: data.session, ready: true })
    })
    supabase.auth.onAuthStateChange((_event, session) => {
      /* setTimeout обязателен: синхронный set() заставляет React выполнить эффекты
         (и запросы к БД) внутри колбэка, который держит auth-блокировку supabase-js —
         запросы ждут её освобождения, и приложение виснет на «Загружаем твой мир» */
      setTimeout(() => set({ session, ready: true }), 0)
    })
  },

  signIn: async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error ? error.message : null
  },

  signUp: async (name, email, password) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    })
    if (error) return error.message
    /* включено подтверждение почты — сессии ещё нет */
    if (!data.session) return 'CONFIRM_EMAIL'
    return null
  },

  signOut: async () => {
    await supabase.auth.signOut()
  },
}))
