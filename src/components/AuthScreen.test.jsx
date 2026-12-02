import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import AuthScreen from './AuthScreen.jsx'

function makeAuth(overrides = {}) {
  return {
    error: '',
    recovery: false,
    clearError: vi.fn(),
    signIn: vi.fn(async () => ({ error: '' })),
    signUp: vi.fn(async () => ({ error: '', needsConfirmation: true })),
    requestPasswordReset: vi.fn(async () => ({ error: '' })),
    updatePassword: vi.fn(async () => ({ error: '' })),
    ...overrides,
  }
}

describe('AuthScreen', () => {
  it('meldet sich an', async () => {
    const user = userEvent.setup()
    const auth = makeAuth()
    render(<AuthScreen auth={auth} />)
    await user.type(screen.getByLabelText('E-Mail'), 'test@example.com')
    await user.type(screen.getByLabelText('Passwort'), 'secret123')
    await user.click(screen.getByRole('button', { name: 'Anmelden' }))
    expect(auth.signIn).toHaveBeenCalledWith('test@example.com', 'secret123')
  })

  it('zeigt Confirm-Hinweis nach Registrierung', async () => {
    const user = userEvent.setup()
    const auth = makeAuth()
    render(<AuthScreen auth={auth} />)
    await user.click(screen.getByRole('button', { name: 'Noch kein Konto? Registrieren' }))
    await user.type(screen.getByLabelText('E-Mail'), 'new@example.com')
    await user.type(screen.getByLabelText('Passwort'), 'secret123')
    await user.type(screen.getByLabelText(/Passwort bestätigen/), 'secret123')
    await user.click(screen.getByRole('button', { name: 'Konto erstellen' }))
    expect(auth.signUp).toHaveBeenCalled()
    expect(screen.getByText(/Bestätigungs-E-Mail gesendet/)).toBeInTheDocument()
  })

  it('gibt den Button nach falschem Passwort wieder frei', async () => {
    const user = userEvent.setup()
    const auth = makeAuth({
      signIn: vi.fn(async () => ({ error: 'E-Mail oder Passwort ist falsch.' })),
    })
    render(<AuthScreen auth={auth} />)
    await user.type(screen.getByLabelText('E-Mail'), 'test@example.com')
    await user.type(screen.getByLabelText('Passwort'), 'falsch')
    const button = screen.getByRole('button', { name: 'Anmelden' })
    await user.click(button)
    expect(button).toBeEnabled()
    await user.click(button)
    expect(auth.signIn).toHaveBeenCalledTimes(2)
  })

  it('blendet das Passwort ein und aus', async () => {
    const user = userEvent.setup()
    render(<AuthScreen auth={makeAuth()} />)
    const input = screen.getByLabelText('Passwort')
    expect(input).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Passwort anzeigen' }))
    expect(input).toHaveAttribute('type', 'text')
    await user.click(screen.getByRole('button', { name: 'Passwort verbergen' }))
    expect(input).toHaveAttribute('type', 'password')
  })

  it('sendet Passwort-Reset', async () => {
    const user = userEvent.setup()
    const auth = makeAuth()
    render(<AuthScreen auth={auth} />)
    await user.click(screen.getByRole('button', { name: 'Passwort vergessen?' }))
    await user.type(screen.getByLabelText('E-Mail'), 'reset@example.com')
    await user.click(screen.getByRole('button', { name: 'Link senden' }))
    expect(auth.requestPasswordReset).toHaveBeenCalledWith('reset@example.com')
  })
})