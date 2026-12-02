import AuthScreen from './AuthScreen.jsx'
import { useAuth } from '../hooks/useAuth.js'

function Spinner() {
  return (
    <svg className="h-5 w-5 animate-spin text-faint" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  )
}

export default function AuthGate({ children }) {
  const auth = useAuth()

  if (auth.status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg px-4 text-muted">
        <Spinner />
        <span className="ml-3">Anmeldung wird geprüft …</span>
      </div>
    )
  }

  if (auth.status === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg px-4 text-ink">
        <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 text-center">
          <h1 className="font-head text-lg font-semibold">Anmeldung nicht verfügbar</h1>
          <p className="mt-2 text-sm text-muted">{auth.error || 'Supabase ist nicht korrekt konfiguriert.'}</p>
        </div>
      </div>
    )
  }

  if (auth.status !== 'authenticated' || auth.recovery) {
    return <AuthScreen auth={auth} />
  }

  return typeof children === 'function' ? children(auth) : children
}