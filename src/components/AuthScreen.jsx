import { useEffect, useRef, useState } from 'react'

async function storePasswordCredential(email, password) {
  if (typeof window === 'undefined' || !window.PasswordCredential || !navigator.credentials?.store) return
  try {
    const cred = new window.PasswordCredential({ id: email.trim(), password, name: email.trim() })
    await navigator.credentials.store(cred)
  } catch {
    /* Browser/Passwortmanager nicht verfügbar */
  }
}

async function getPasswordCredential() {
  if (typeof window === 'undefined' || !window.PasswordCredential || !navigator.credentials?.get) return null
  try {
    const cred = await navigator.credentials.get({ password: true, mediation: 'optional' })
    if (cred?.type === 'password') return cred
  } catch {
    /* kein gespeichertes Credential */
  }
  return null
}

function Spinner() {
  return (
    <svg className="h-5 w-5 animate-spin text-faint" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  )
}

function EyeIcon({ open }) {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {open ? (
        <>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
          <circle cx="12" cy="12" r="3" />
        </>
      ) : (
        <>
          <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94" />
          <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19" />
          <path d="M1 1l22 22" />
        </>
      )}
    </svg>
  )
}

function Field({ label, type = 'text', value, onChange, autoComplete, name, inputMode, autoCapitalize, spellCheck }) {
  const id = name || autoComplete || label
  const [revealed, setRevealed] = useState(false)
  const isPassword = type === 'password'
  const inputType = isPassword && revealed ? 'text' : type
  return (
    <div className="text-sm">
      <label htmlFor={id} className="mb-1 block text-muted">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name || autoComplete}
          type={inputType}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          inputMode={inputMode}
          autoCapitalize={autoCapitalize}
          spellCheck={spellCheck}
          required
          className={`w-full rounded-xl border border-line bg-bg px-3 py-2 text-ink outline-none transition focus:border-accent ${
            isPassword ? 'pr-11' : ''
          }`}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            aria-label={revealed ? 'Passwort verbergen' : 'Passwort anzeigen'}
            title={revealed ? 'Passwort verbergen' : 'Passwort anzeigen'}
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-muted transition hover:text-ink"
          >
            <EyeIcon open={revealed} />
          </button>
        ) : null}
      </div>
    </div>
  )
}

export default function AuthScreen({ auth }) {
  const [mode, setMode] = useState(auth.recovery ? 'reset' : 'signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const activeRef = useRef(true)

  useEffect(() => {
    activeRef.current = true
    return () => {
      activeRef.current = false
    }
  }, [])

  useEffect(() => {
    if (auth.recovery) setMode('reset')
  }, [auth.recovery])

  useEffect(() => {
    auth.clearError()
  }, [mode, auth.clearError])

  useEffect(() => {
    if (mode !== 'signin' || email || password) return
    let cancelled = false
    getPasswordCredential().then((cred) => {
      if (cancelled || !cred) return
      setEmail(cred.id || '')
      if (cred.password) setPassword(cred.password)
    })
    return () => {
      cancelled = true
    }
  }, [mode, email, password])

  async function submit(e) {
    e.preventDefault()
    if (busy) return
    setNotice('')
    auth.clearError()

    if ((mode === 'signup' || mode === 'reset') && password !== confirm) {
      setNotice('Die Passwörter stimmen nicht überein.')
      return
    }

    setBusy(true)
    try {
      if (mode === 'signin') {
        const result = await auth.signIn(email.trim(), password)
        if (!result?.error) await storePasswordCredential(email, password)
      } else if (mode === 'signup') {
        const result = await auth.signUp(email.trim(), password)
        if (!result.error) await storePasswordCredential(email, password)
        if (!result.error && result.needsConfirmation) {
          setNotice('Bestätigungs-E-Mail gesendet. Bitte bestätige deine Adresse und melde dich dann an. Schau auch in deinen Spam-Ordner, falls die E-Mail nicht ankommt.')
          setMode('signin')
          setPassword('')
          setConfirm('')
        }
      } else if (mode === 'forgot') {
        const result = await auth.requestPasswordReset(email.trim())
        if (!result.error) setNotice('E-Mail zum Zurücksetzen gesendet. Bitte prüfe dein Postfach.')
      } else if (mode === 'reset') {
        const result = await auth.updatePassword(password)
        if (!result.error) {
          await storePasswordCredential(email || auth.user?.email || '', password)
          setNotice('Passwort aktualisiert.')
          setPassword('')
          setConfirm('')
        }
      }
    } finally {
      if (activeRef.current) setBusy(false)
    }
  }

  const title =
    mode === 'signup' ? 'Konto erstellen'
    : mode === 'forgot' ? 'Passwort zurücksetzen'
    : mode === 'reset' ? 'Neues Passwort setzen'
    : 'Anmelden'

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4 text-ink">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6">
        <h1 className="font-head text-lg font-semibold">{title}</h1>
        <p className="mt-1 text-sm text-muted">Handball-Ergebnisse Baden-Württemberg</p>

        <form className="mt-5 space-y-3" onSubmit={submit} method="post" autoComplete="on">
          {mode !== 'reset' ? (
            <Field
              label="E-Mail"
              name="username"
              type="email"
              value={email}
              onChange={setEmail}
              autoComplete="username"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
            />
          ) : null}
          {mode !== 'forgot' ? (
            <Field
              label={mode === 'reset' ? 'Neues Passwort' : 'Passwort'}
              name={mode === 'signin' ? 'password' : 'new-password'}
              type="password"
              value={password}
              onChange={setPassword}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            />
          ) : null}
          {mode === 'signup' || mode === 'reset' ? (
            <Field
              label="Passwort bestätigen"
              name="password-confirm"
              type="password"
              value={confirm}
              onChange={setConfirm}
              autoComplete="new-password"
            />
          ) : null}

          {auth.error ? <p className="text-sm text-red-500">{auth.error}</p> : null}
          {notice ? <p className="text-sm text-accent">{notice}</p> : null}

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2 font-semibold text-accentink transition hover:opacity-90 disabled:opacity-60"
          >
            {busy ? <Spinner /> : null}
            {mode === 'signup' ? 'Konto erstellen'
              : mode === 'forgot' ? 'Link senden'
              : mode === 'reset' ? 'Passwort speichern'
              : 'Anmelden'}
          </button>
        </form>

        <div className="mt-4 space-y-2 text-center text-sm text-muted">
          {mode === 'signin' ? (
            <>
              <button type="button" className="block w-full hover:text-ink" onClick={() => setMode('forgot')}>Passwort vergessen?</button>
              <button type="button" className="block w-full hover:text-ink" onClick={() => setMode('signup')}>Noch kein Konto? Registrieren</button>
            </>
          ) : null}
          {mode === 'signup' ? (
            <button type="button" className="block w-full hover:text-ink" onClick={() => setMode('signin')}>Bereits ein Konto? Anmelden</button>
          ) : null}
          {mode === 'forgot' ? (
            <button type="button" className="block w-full hover:text-ink" onClick={() => setMode('signin')}>Zurück zur Anmeldung</button>
          ) : null}
        </div>
      </div>
    </div>
  )
}