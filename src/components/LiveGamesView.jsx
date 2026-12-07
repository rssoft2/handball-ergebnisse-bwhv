import { useMemo, useState } from 'react'
import StateMessage from './StateMessage.jsx'
import MatchCard from './MatchCard.jsx'

// Übersicht aller derzeit laufenden Spiele (Startseiten-Tab "Live").
export default function LiveGamesView({ games, status, error, onRetry, favoriteTeams, onOpenLive, onOpenLeague, onOpenGym }) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const list = games ?? []
    const q = query.trim().toLowerCase()
    if (!q) return list
    return list.filter((game) => {
      const hay = `${game.home ?? ''} ${game.guest ?? ''} ${game.leagueName ?? ''}`.toLowerCase()
      return hay.includes(q)
    })
  }, [games, query])

  if (status === 'loading' && !games) return <StateMessage status="loading" />
  if (status === 'error') return <StateMessage status="error" error={error} onRetry={onRetry} />

  if (!games || games.length === 0) {
    return <StateMessage emptyText="Derzeit ist kein Spiel live." />
  }

  return (
    <div className="space-y-2.5">
      <div className="relative">
        <svg
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.3-4.3" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Team oder Liga suchen"
          className="w-full rounded-xl border border-line bg-surface py-2.5 pl-9 pr-10 text-sm text-ink outline-none transition placeholder:text-faint focus:border-accent focus:ring-2 focus:ring-accentsoft"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Suche löschen"
            title="Löschen"
            className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-faint transition hover:bg-surface2 hover:text-ink active:scale-90"
          >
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
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        ) : null}
      </div>

      <p className="px-1 text-xs text-muted">
        {filtered.length === 1 ? 'Derzeit ist 1 Spiel live.' : `Derzeit sind ${filtered.length} Spiele live.`}
      </p>

      {filtered.length === 0 ? (
        <p className="px-1 text-sm text-muted">Kein Live-Spiel passt zur Suche.</p>
      ) : (
        filtered.map((game) => (
          <MatchCard
            key={game.id}
            game={game}
            favoriteTeams={favoriteTeams}
            onOpenLive={onOpenLive}
            onOpenLeague={onOpenLeague}
            onOpenGym={onOpenGym}
          />
        ))
      )}
    </div>
  )
}
