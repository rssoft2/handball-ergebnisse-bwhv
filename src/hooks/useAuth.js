import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase, supabaseConfigError } from '../lib/supabaseClient.js'

function authMessage(error) {
  const msg = String(error?.message || '').toLowerCase()
  if (!msg) return 'Unbekannter Fehler bei der Anmeldung.'
  if (msg.includes('invalid login credentials')) return 'E-Mail oder Passwort ist falsch.'
  if (msg.includes('email not confirmed')) return 'Bitte bestätige zuerst deine E-Mail-Adresse.'
  if (msg.includes('user already registered')) return 'Für diese E-Mail existiert bereits ein Konto.'
  if (msg.includes('password should be at least')) return 'Das Passwort ist zu kurz.'
  if (msg.includes('signup requires a valid password')) return 'Bitte ein Passwort eingeben.'
  if (msg.includes('unable to validate email address')) return 'Bitte eine gültige E-Mail-Adresse eingeben.'
  if (msg.includes('rate limit') || msg.includes('too many requests')) return 'Zu viele Versuche. Bitte kurz warten.'
  if (msg.includes('same password')) return 'Das neue Passwort muss sich vom alten unterscheiden.'
  return error.message || 'Unbekannter Fehler bei der Anmeldung.'
}

export function useAuth() {
  const [session, setSession] = useState(null)
  const [status, setStatus] = useState(supabase ? 'loading' : 'error')
  const [error, setError] = useState(supabaseConfigError || '')
  const [recovery, setRecovery] = useState(false)

  useEffect(() => {
    if (!supabase) return undefined
    let active = true

    async function load() {
      const { data, error: sessionError } = await supabase.auth.getSession()
      if (!active) return
      if (sessionError) {
        setError(authMessage(sessionError))
        setStatus('unauthenticated')
        return
      }
      setSession(data.session ?? null)
      setStatus(data.session ? 'authenticated' : 'unauthenticated')
    }

    load()

    const { data: sub } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      if (event === 'SIGNED_OUT') setRecovery(false)
      setSession(nextSession ?? null)
      setStatus(nextSession ? 'authenticated' : 'unauthenticated')
    })

    return () => {
      active = false
      sub?.subscription?.unsubscribe()
    }
  }, [])

  const clearError = useCallback(() => setError(''), [])

  const signIn = useCallback(async (email, password) => {
    if (!supabase) return { error: supabaseConfigError }
    setError('')
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    if (signInError) {
      const message = authMessage(signInError)
      setError(message)
      return { error: message }
    }
    return { error: '' }
  }, [])

  const signUp = useCallback(async (email, password) => {
    if (!supabase) return { error: supabaseConfigError }
    setError('')
    const emailRedirectTo = new URL(import.meta.env.BASE_URL || '/', window.location.origin).toString()
    console.log('Redirect URL for email confirmation:', emailRedirectTo)
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo },
    })
    if (signUpError) {
      const message = authMessage(signUpError)
      setError(message)
      return { error: message, needsConfirmation: false }
    }
    const needsConfirmation = !data.session
    return { error: '', needsConfirmation }
  }, [])

  const requestPasswordReset = useCallback(async (email) => {
    if (!supabase) return { error: supabaseConfigError }
    setError('')
    const redirectTo = new URL(import.meta.env.BASE_URL || '/', window.location.origin).toString()
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
    if (resetError) {
      const message = authMessage(resetError)
      setError(message)
      return { error: message }
    }
    return { error: '' }
  }, [])

  const updatePassword = useCallback(async (password) => {
    if (!supabase) return { error: supabaseConfigError }
    setError('')
    const { error: updateError } = await supabase.auth.updateUser({ password })
    if (updateError) {
      const message = authMessage(updateError)
      setError(message)
      return { error: message }
    }
    setRecovery(false)
    return { error: '' }
  }, [])

  const signOut = useCallback(async () => {
    if (!supabase) return
    setError('')
    const { error: signOutError } = await supabase.auth.signOut()
    if (signOutError) setError(authMessage(signOutError))
    setRecovery(false)
  }, [])

  const value = useMemo(
    () => ({
      status,
      session,
      user: session?.user ?? null,
      error,
      recovery,
      clearError,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updatePassword,
    }),
    [status, session, error, recovery, clearError, signIn, signUp, signOut, requestPasswordReset, updatePassword],
  )

  return value
}