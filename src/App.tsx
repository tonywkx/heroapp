import { useEffect } from 'react'
import { isSupabaseConfigured } from './lib/supabase'
import { useAuth } from './store/auth'
import { useQuests } from './store/quests'
import { useMood } from './store/mood'
import { AuthScreen } from './components/AuthScreen'
import { Onboarding } from './components/Onboarding'
import { SetupGuide } from './components/SetupGuide'
import { Dashboard } from './pages/Dashboard'
import { Avatar } from './components/Avatar'

export default function App() {
  const { session, ready, init } = useAuth()

  useEffect(() => {
    if (isSupabaseConfigured) init()
  }, [init])

  if (!isSupabaseConfigured) return <SetupGuide />

  if (!ready) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Avatar mood="happy" size={130} />
      </div>
    )
  }

  if (!session) return <AuthScreen />

  /* key по юзеру: при смене аккаунта стор грузится заново для нового профиля */
  return <SignedIn key={session.user.id} />
}

/** Под сессией: грузит профиль и выбирает экран — онбординг (OAuth без пола/имени) или дашборд. */
function SignedIn() {
  const load = useQuests((s) => s.load)
  const clear = useQuests((s) => s.clear)
  const loading = useQuests((s) => s.loading)
  const onboarded = useQuests((s) => s.onboarded)

  useEffect(() => {
    load()
    return () => {
      clear()
      useMood.getState().clear()
    }
  }, [load, clear])

  /* профиль ещё грузится — сплэш (онбординг не мелькает на дефолтном onboarded) */
  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Avatar mood="happy" size={130} />
      </div>
    )
  }

  if (!onboarded) return <Onboarding />

  return <Dashboard />
}
