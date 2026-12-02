import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import AuthGate from './AuthGate.jsx'

const mockUseAuth = vi.fn()
vi.mock('../hooks/useAuth.js', () => ({ useAuth: () => mockUseAuth() }))
vi.mock('./AuthScreen.jsx', () => ({ default: () => <div>AuthScreen</div> }))

describe('AuthGate', () => {
  it('zeigt Ladezustand', () => {
    mockUseAuth.mockReturnValue({ status: 'loading', error: '', recovery: false })
    render(<AuthGate><div>App</div></AuthGate>)
    expect(screen.getByText(/Anmeldung wird geprüft/)).toBeInTheDocument()
  })

  it('zeigt AuthScreen bei unauthenticated', () => {
    mockUseAuth.mockReturnValue({ status: 'unauthenticated', error: '', recovery: false })
    render(<AuthGate><div>App</div></AuthGate>)
    expect(screen.getByText('AuthScreen')).toBeInTheDocument()
  })

  it('rendert Kinder bei authenticated', () => {
    mockUseAuth.mockReturnValue({ status: 'authenticated', error: '', recovery: false, user: { email: 'a@b.de' } })
    render(<AuthGate>{(auth) => <div>{auth.user.email}</div>}</AuthGate>)
    expect(screen.getByText('a@b.de')).toBeInTheDocument()
  })
})