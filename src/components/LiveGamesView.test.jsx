import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import LiveGamesView from './LiveGamesView.jsx'
import { mockGameLive } from '../test/fixtures.js'

const otherGame = {
  ...mockGameLive,
  id: 'g99',
  home: 'SG Nord',
  guest: 'TSV Süd',
  leagueName: 'Bezirksliga Frauen',
  leagueId: '999',
}

describe('LiveGamesView', () => {
  it('shows live count and game cards', () => {
    render(<LiveGamesView games={[mockGameLive]} status="success" onRetry={vi.fn()} />)
    expect(screen.getByText(/Derzeit ist 1 Spiel live/)).toBeInTheDocument()
    expect(screen.getByText('TV Test')).toBeInTheDocument()
  })

  it('shows empty state when no live games', () => {
    render(<LiveGamesView games={[]} status="success" onRetry={vi.fn()} />)
    expect(screen.getByText(/Derzeit ist kein Spiel live/)).toBeInTheDocument()
  })

  it('forwards onOpenLive and onOpenLeague', async () => {
    const user = userEvent.setup()
    const onOpenLive = vi.fn()
    const onOpenLeague = vi.fn()
    render(<LiveGamesView games={[mockGameLive]} status="success" onRetry={vi.fn()} onOpenLive={onOpenLive} onOpenLeague={onOpenLeague} />)
    await user.click(screen.getByRole('button', { name: /Live-Ticker/i }))
    expect(onOpenLive).toHaveBeenCalledWith(mockGameLive)
    await user.click(screen.getByRole('button', { name: 'Tabelle' }))
    expect(onOpenLeague).toHaveBeenCalledWith('124')
  })

  it('filters by team name', async () => {
    const user = userEvent.setup()
    render(<LiveGamesView games={[mockGameLive, otherGame]} status="success" onRetry={vi.fn()} />)
    await user.type(screen.getByRole('searchbox'), 'tv test')
    expect(screen.getByText('TV Test')).toBeInTheDocument()
    expect(screen.queryByText('SG Nord')).not.toBeInTheDocument()
    expect(screen.getByText(/Derzeit ist 1 Spiel live/)).toBeInTheDocument()
  })

  it('filters by league name', async () => {
    const user = userEvent.setup()
    render(<LiveGamesView games={[mockGameLive, otherGame]} status="success" onRetry={vi.fn()} />)
    await user.type(screen.getByRole('searchbox'), 'frauen')
    expect(screen.getByText('SG Nord')).toBeInTheDocument()
    expect(screen.queryByText('TV Test')).not.toBeInTheDocument()
  })

  it('shows no-match message and keeps search visible', async () => {
    const user = userEvent.setup()
    render(<LiveGamesView games={[mockGameLive]} status="success" onRetry={vi.fn()} />)
    await user.type(screen.getByRole('searchbox'), 'nichts')
    expect(screen.getByText('Kein Live-Spiel passt zur Suche.')).toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toHaveValue('nichts')
  })
})
