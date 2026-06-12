import { useEffect } from 'react'
import { isSupabaseConfigured } from './lib/supabase'
import { useAuth } from './store/auth'
import { AuthScreen } from './components/AuthScreen'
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

  return <Dashboard key={session.user.id} />
}
