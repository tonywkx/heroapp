import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isSupabaseConfigured = Boolean(url && anonKey)

/* При отсутствии ключей клиент не создаём — приложение покажет экран настройки */
export const supabase = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: {
        /* PKCE: токен возвращается как ?code=… (не #access_token), обменивается
           отдельным запросом. Не зависит от cross-site cookie — иначе Safari
           с «Prevent Cross-Site Tracking» вешает возврат после Google OAuth. */
        flowType: 'pkce',
      },
    })
  : null!
