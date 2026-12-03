import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import Header from './Header.jsx'

function srcs(container) {
  return [...container.querySelectorAll('img')].map((img) => img.getAttribute('src'))
}

describe('Header', () => {
  it('zeigt das Club-Logo auf der Teamseite', () => {
    const { container } = render(
      <Header meta={{ name: 'HSG Ettlingen', logoName: 'HSG Ettlingen' }} />,
    )

    expect(srcs(container)).toEqual([
      `${import.meta.env.BASE_URL}logos/clubs/hsg-ettlingen.svg`,
    ])
  })

  it('beh�lt das App-Icon, wenn kein Club-Logo vorhanden ist', () => {
    const { container } = render(
      <Header meta={{ name: 'MTG Wangen', logoName: 'MTG Wangen' }} />,
    )

    expect(srcs(container)).toEqual([`${import.meta.env.BASE_URL}icons/icon-64.png`])
  })

  it('fragt vor dem Logout nach und ruft onSignOut bei Bestätigung auf', async () => {
    const user = userEvent.setup()
    const onSignOut = vi.fn()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<Header meta={{ name: 'Test' }} onSignOut={onSignOut} userLabel="a@b.de" />)
    await user.click(screen.getByRole('button', { name: 'Abmelden' }))
    expect(confirm).toHaveBeenCalledOnce()
    expect(onSignOut).toHaveBeenCalledOnce()
    confirm.mockRestore()
  })

  it('meldet sich bei Abbruch nicht ab', async () => {
    const user = userEvent.setup()
    const onSignOut = vi.fn()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<Header meta={{ name: 'Test' }} onSignOut={onSignOut} userLabel="a@b.de" />)
    await user.click(screen.getByRole('button', { name: 'Abmelden' }))
    expect(confirm).toHaveBeenCalledOnce()
    expect(onSignOut).not.toHaveBeenCalled()
    confirm.mockRestore()
  })
})
