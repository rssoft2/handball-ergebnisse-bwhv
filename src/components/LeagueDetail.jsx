import { useState } from 'react'
import StateMessage from './StateMessage.jsx'
import StandingsTable from './StandingsTable.jsx'
import MatchList from './MatchList.jsx'
import { startOfDaysAgo } from '../utils/format.js'

const byDateDesc = (a, b) => (b.dateObj ?? 0) - (a.dateObj ?? 0)

function Section({ title, subtitle, children, collapsible = false, open = true, onToggle }) {
  const head = (
    <div className="mb-3 flex items-baseline justify-between gap-2 px-1">
      <div className="flex items-center gap-2">
        {collapsible ? (
          <svg
            className={`h-3.5 w-3.5 shrink-0 text-faint transition-transform ${open ? 'rotate-90' : ''}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 18l6-6-6-6" />
          </svg>
        ) : null}
        <h2 className="font-head text-base font-bold text-ink">{title}</h2>
      </div>
      {subtitle ? <span className="text-xs text-muted">{subtitle}</span> : null}
    </div>
  )
  return (
    <section>
      {collapsible ? (
        <button type="button" onClick={onToggle} aria-expanded={open} className="w-full text-left">
          {head}
        </button>
      ) : (
        head
      )}
      {(!collapsible || open) ? children : null}
    </section>
  )
}

function StatsButton({ title, hint, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-4 py-3 text-left shadow-sm transition hover:bg-surface2 active:scale-[0.99]"
    >
      <span className="font-head text-sm font-semibold text-ink">{title}</span>
      <span className="shrink-0 text-xs text-muted">{hint}</span>
    </button>
  )
}

export default function LeagueDetail({
  data,
  status,
  error,
  onReload,
  favoriteTeams,
  onOpenReport,
  onOpenLive,
  onOpenStats,
  onOpenTeam,
  onOpenGym,
}) {
  const [recentOpen, setRecentOpen] = useState(false)

  if (status === 'loading' && !data) {
    return <StateMessage status="loading" />
  }

  if (status === 'error') {
    return <StateMessage status="error" error={error} onRetry={onReload} />
  }

  if (!data) return null

  // Neueste Spiele oben, älteste unten.
  const current = [...data.live, ...data.played].sort(byDateDesc)
  const since = startOfDaysAgo(7).getTime()
  const recent = current.filter((game) => game.dateObj != null && game.dateObj >= since)

  return (
    <div className="space-y-8">
      {onOpenStats ? (
        <StatsButton title="Liga-Statistik" hint="Tore & Strafen ›" onClick={onOpenStats} />
      ) : null}

      <Section
        title="Letzte Spiele"
        subtitle={data.live.length > 0 ? `${data.live.length} live` : undefined}
        collapsible
        open={recentOpen}
        onToggle={() => setRecentOpen((open) => !open)}
      >
        <MatchList
          games={current}
          initialGames={recent}
          favoriteTeams={favoriteTeams}
          onOpenReport={onOpenReport}
          onOpenLive={onOpenLive}
          onOpenGym={onOpenGym}
          emptyText="Noch keine Spiele gespielt."
        />
      </Section>

      <Section title="Tabelle" subtitle={data.source === 'handballnet' ? data.meta?.updated : undefined}>
        {data.standings.length > 0 ? (
          <StandingsTable
            rows={data.standings}
            favoriteTeams={favoriteTeams}
            formByTeam={data.formByTeam}
            onSelectTeam={onOpenTeam}
          />
        ) : (
          <StateMessage emptyText="Keine Tabelle verfügbar." />
        )}
      </Section>

      <Section title="Kommende Spiele">
        <MatchList
          games={data.upcoming}
          favoriteTeams={favoriteTeams}
          emptyText="Keine kommenden Spiele angesetzt."
          initialLimit={5}
          onOpenGym={onOpenGym}
        />
      </Section>

      {data.meta.updated && data.source !== 'handballnet' ? (
        <p className="text-center text-xs text-faint">{data.meta.updated}</p>
      ) : null}
    </div>
  )
}
