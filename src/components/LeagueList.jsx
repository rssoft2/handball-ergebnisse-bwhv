import { useEffect, useMemo, useState } from 'react'
import { searchGyms, searchTeams } from '../api/h4a.js'
import { listCachedLeagueStats } from '../api/leagueStats.js'
import { BEZIRKE, HANDBALLNET_LEAGUES, HELP_GUIDE, HELP_SECTIONS, ORG } from '../config.js'
import { normalizeTeamName } from '../utils/teams.js'
import FavoriteStar from './FavoriteStar.jsx'
import FavoritesView from './FavoritesView.jsx'
import LiveGamesView from './LiveGamesView.jsx'
import SpielwocheView from './SpielwocheView.jsx'
import StateMessage from './StateMessage.jsx'

function ChevronRight() {
  return (
    <svg
      className="h-5 w-5 shrink-0 text-faint"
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
  )
}

function sameClub(team, club) {
  if (team.clubId) return String(team.clubId) === String(club.clubId)
  return normalizeTeamName(team.clubName || team.teamName) === normalizeTeamName(club.clubName)
}

function LeagueRow({ league, onSelect, starred, onToggleStar }) {
  const isHn = league?.source === 'hn'
  return (
    <div className="flex items-center gap-1 rounded-lg px-1 transition hover:bg-surface2">
      <button
        type="button"
        onClick={() => onSelect(league)}
        className="flex min-w-0 flex-1 items-center gap-3 px-2 py-2.5 text-left active:scale-[0.99]"
      >
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-ink">
            {league.name || league.sname}
          </div>
          {league.level || isHn ? (
            <div className="truncate text-xs text-muted">{isHn ? 'Bundesliga' : league.level}</div>
          ) : null}
        </div>
        <ChevronRight />
      </button>
      <FavoriteStar
        active={starred}
        label={league.name || league.sname || 'Liga'}
        onToggle={() => onToggleStar(league)}
      />
    </div>
  )
}

function ClubRow({ club, starred, onToggleStar }) {
  return (
    <div className="flex items-center gap-1 rounded-lg px-1 transition hover:bg-surface2">
      <div className="flex min-w-0 flex-1 items-center gap-3 px-2 py-2.5">
        <div className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
          {club.clubName}
        </div>
      </div>
      <FavoriteStar active={starred} label={club.clubName} onToggle={() => onToggleStar(club)} />
    </div>
  )
}

function TeamRow({ team, onSelect, starred, onToggleStar }) {
  return (
    <div className="flex items-center gap-1 rounded-lg px-1 transition hover:bg-surface2">
      <button
        type="button"
        onClick={() => onSelect({ id: team.leagueId, source: 'h4a' })}
        className="flex min-w-0 flex-1 items-center gap-3 px-2 py-2.5 text-left active:scale-[0.99]"
      >
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-ink">{team.teamName}</div>
          <div className="truncate text-xs text-muted">{team.leagueName}</div>
        </div>
        <ChevronRight />
      </button>
      <FavoriteStar
        active={starred}
        label={team.teamName}
        onToggle={() => onToggleStar(team)}
      />
    </div>
  )
}

function GymRow({ gym, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect?.(gym)}
      className="flex w-full min-w-0 items-center gap-3 rounded-lg px-2 py-2.5 text-left transition hover:bg-surface2 active:scale-[0.99]"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface2 text-muted">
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
          <path d="M3 21h18" />
          <path d="M5 21V8l7-4 7 4v13" />
          <path d="M9 21v-6h6v6" />
        </svg>
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-ink">{gym.name}</div>
        <div className="truncate text-xs text-muted">
          {[gym.postal, gym.town].filter(Boolean).join(' ')}
        </div>
      </div>
      <ChevronRight />
    </button>
  )
}

function PlayerRow({ player, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(player)}
      className="flex w-full min-w-0 items-center gap-3 rounded-lg px-2 py-2.5 text-left transition hover:bg-surface2 active:scale-[0.99]"
    >
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-ink">{player.name}</div>
        <div className="truncate text-xs text-muted">
          {[player.team, player.leagueName].filter(Boolean).join(' · ')}
        </div>
      </div>
      <ChevronRight />
    </button>
  )
}

function GroupHeading({ children }) {
  return (
    <h2 className="mb-2 px-1 font-head text-xs font-semibold uppercase tracking-[0.06em] text-muted">
      {children}
    </h2>
  )
}

function Card({ children }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface p-1 shadow-sm">
      {children}
    </div>
  )
}

function HelpView() {
  const [showMore, setShowMore] = useState(false)
  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-line bg-surface p-3 shadow-sm">
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <h2 className="font-head text-sm font-bold text-ink">Hilfe</h2>
          <span className="text-xs text-muted">Bedienungsanleitung</span>
        </div>
        <ol className="space-y-2">
          {HELP_GUIDE.map((step, index) => (
            <li key={step} className="flex gap-3 text-sm text-ink">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accentsoft text-[11px] font-bold text-accent">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="px-1">
        <button
          type="button"
          onClick={() => setShowMore((open) => !open)}
          aria-expanded={showMore}
          className="text-sm font-semibold text-accent transition hover:underline"
        >
          {showMore ? 'Weniger' : 'Mehr...'}
        </button>
      </div>

      {showMore ? (
        <section>
          <div className="mb-2 px-1">
            <h3 className="font-head text-sm font-bold text-ink">Alle Funktionen im Überblick</h3>
          </div>
          <div className="space-y-3">
            {HELP_SECTIONS.map((section) => (
              <div
                key={section.title}
                className="rounded-2xl border border-line bg-surface p-3 shadow-sm"
              >
                <h4 className="font-head text-xs font-semibold uppercase tracking-[0.06em] text-accent">
                  {section.title}
                </h4>
                <ul className="mt-2 space-y-1.5">
                  {section.items.map((item) => (
                    <li key={item} className="flex gap-2 text-sm text-ink">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-faint" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}

function Tabs({ tab, onChange, liveCount }) {
  const items = [
    { id: 'browse', label: 'Auswahl' },
    { id: 'live', label: 'Live', count: liveCount },
    { id: 'spielwoche', label: 'Woche' },
    { id: 'favorites', label: 'Favoriten' },
  ]
  const tabClass = (id) =>
    `flex items-center justify-center gap-1 rounded-lg px-1.5 py-2 text-[13px] font-semibold transition ${
      tab === id ? 'bg-accentsoft text-accent' : 'text-muted hover:bg-surface2 hover:text-ink'
    }`
  return (
    <div className="flex gap-1 rounded-xl border border-line bg-surface p-1">
      <div className="grid min-w-0 flex-1 grid-cols-4 gap-1">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={tabClass(item.id)}
          >
            {item.id === 'live' ? (
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  item.count ? 'bg-live' : 'bg-faint'
                }`}
              />
            ) : null}
            {item.label}
            {item.id === 'live' && item.count ? (
              <span className="rounded-full bg-live px-1.5 text-[10px] font-bold tabular-nums text-liveink">
                {item.count}
              </span>
            ) : null}
          </button>
        ))}
      </div>
      <button
        type="button"
        aria-label="Hilfe"
        title="Hilfe"
        onClick={() => onChange('help')}
        className={`flex w-10 shrink-0 items-center justify-center rounded-lg text-[15px] font-bold transition ${
          tab === 'help' ? 'bg-accentsoft text-accent' : 'text-muted hover:bg-surface2 hover:text-ink'
        }`}
      >
        ?
      </button>
    </div>
  )
}

export default function LeagueList({
  leagues,
  status,
  error,
  onSelect,
  onRetry,
  tab,
  onTabChange,
  bezirk,
  onBezirkChange,
  favorites,
  favoriteTeams,
  liveGames,
  liveStatus,
  liveError,
  onRetryLive,
  onOpenLive,
  weekStatus,
  weekData,
  weekError,
  onRetryWeek,
  weekStart,
  weeks,
  onSelectWeek,
  onPrevWeek,
  onNextWeek,
  onOpenReport,
  onOpenLeague,
  onOpenGym,
  onOpenPlayer,
  onSelectHandballNet,
  isLeagueFavorite,
  isClubFavorite,
  isTeamFavorite,
  toggleLeague,
  toggleClub,
  toggleTeam,
  onMoveClub,
}) {
  const [query, setQuery] = useState('')
  const [openGroups, setOpenGroups] = useState(() => new Set())

  const groups = useMemo(() => {
    const map = new Map()
    for (const league of leagues) {
      if (!map.has(league.section)) map.set(league.section, [])
      map.get(league.section).push(league)
    }
    return [...map.entries()]
  }, [leagues])

  const q = query.trim().toLowerCase()
  const leagueResults = useMemo(() => {
    if (!q) return null
    return leagues.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.sname.toLowerCase().includes(q) ||
        l.level.toLowerCase().includes(q) ||
        l.ageGroup.toLowerCase().includes(q) ||
        l.section.toLowerCase().includes(q),
    )
  }, [leagues, q])

  const leagueById = useMemo(
    () => new Map(leagues.map((league) => [String(league.id), league])),
    [leagues],
  )

  const playerResults = useMemo(() => {
    if (q.length < 2) return []
    const stats = listCachedLeagueStats(ORG)
    const byKey = new Map()
    for (const entry of stats) {
      const league = leagueById.get(String(entry.leagueId))
      const leagueName = league?.name || league?.sname || ''
      for (const p of entry.scorers || []) {
        if (!String(p.name || '').toLowerCase().includes(q)) continue
        const key = `${normalizeTeamName(p.name)}|${normalizeTeamName(p.team)}|${entry.leagueId}`
        const prev = byKey.get(key)
        if (!prev || (p.goals || 0) > (prev.goals || 0)) {
          byKey.set(key, {
            name: p.name,
            team: p.team,
            goals: p.goals || 0,
            leagueId: entry.leagueId,
            leagueName,
          })
        }
      }
    }
    return [...byKey.values()]
      .sort((a, b) => b.goals - a.goals || a.name.localeCompare(b.name, 'de'))
      .slice(0, 20)
  }, [q, leagueById])

  // Mannschaften über Vereine suchen: Suchbegriff → Vereine (`cs`) → deren
  // Mannschaften samt Liga (`pcu`). Kurz entprellt, Ergebnisse nach dem Laden.
  const [teamState, setTeamState] = useState({
    status: 'idle',
    clubs: [],
    teams: [],
    throttled: false,
  })

  // Hallen über `gs` suchen (ein einzelner, leichter Aufruf).
  const [gymState, setGymState] = useState({ status: 'idle', gyms: [] })

  // `cs` kennt keinen Bezirksfilter. Die Treffer daher lokal auf Ligen des
  // gewählten Bezirks und landesweite Ligen nachfiltern.
  const regionOfLeague = (leagueId) => {
    const league = leagueById.get(String(leagueId))
    if (!league) return ''
    return league.region || ''
  }
  const inScope = (leagueId) => {
    const league = leagueById.get(String(leagueId))
    // Unbekannte Ligen gehören nicht zum geladenen Bezirk; landesweite Ligen
    // haben eine leere `region` und sind immer enthalten.
    if (!league) return false
    return !league.region || league.region === bezirk
  }
  const visibleTeams = useMemo(
    () => teamState.teams.filter((team) => inScope(team.leagueId)),
    [teamState.teams, leagueById, bezirk],
  )
  const visibleClubs = useMemo(
    () => teamState.clubs.filter((club) => visibleTeams.some((team) => sameClub(team, club))),
    [teamState.clubs, visibleTeams],
  )
  const regionOfClub = (club) => {
    const team = visibleTeams.find((item) => sameClub(item, club))
    return team ? regionOfLeague(team.leagueId) || bezirk : bezirk
  }

  useEffect(() => {
    if (q.length < 2) {
      setTeamState({ status: 'idle', clubs: [], teams: [], throttled: false })
      setGymState({ status: 'idle', gyms: [] })
      return
    }
    let active = true
    setTeamState({ status: 'loading', clubs: [], teams: [], throttled: false })
    setGymState({ status: 'loading', gyms: [] })
    const timer = setTimeout(async () => {
      // Zuerst die leichte Hallensuche, dann die (aufwendigere) Vereinssuche –
      // so entstehen keine parallelen Anfrage-Bursts.
      try {
        const gyms = await searchGyms(ORG, q)
        if (active) setGymState({ status: 'ready', gyms: gyms.slice(0, 12) })
      } catch {
        if (active) setGymState({ status: 'error', gyms: [] })
      }
      try {
        const { clubs, teams, throttled } = await searchTeams(ORG, q)
        if (active) {
          setTeamState({
            status: 'ready',
            clubs: clubs.slice(0, 12),
            teams: teams.slice(0, 80),
            throttled,
          })
        }
      } catch {
        if (active) setTeamState({ status: 'error', clubs: [], teams: [], throttled: false })
      }
    }, 350)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [q])

  function toggle(group) {
    setOpenGroups((prev) => {
      const next = new Set(prev)
      if (next.has(group)) next.delete(group)
      else next.add(group)
      return next
    })
  }

  return (
    <div className="space-y-3">
      <Tabs tab={tab} onChange={onTabChange} liveCount={liveGames?.length ?? 0} />

      {tab === 'help' ? (
        <HelpView />
      ) : tab === 'favorites' ? (
        <FavoritesView
          favorites={favorites}
          leagues={leagues}
          onSelect={(l) =>
            l?.source === 'hn' ? onSelectHandballNet?.(l) : onSelect?.(l?.id ?? l)
          }
          onToggleLeague={toggleLeague}
          onToggleClub={toggleClub}
           onToggleTeam={toggleTeam}
           onMoveClub={onMoveClub}
        />
      ) : tab === 'live' ? (
        <LiveGamesView
          games={liveGames}
          status={liveStatus}
          error={liveError}
          onRetry={onRetryLive}
          favoriteTeams={favoriteTeams}
          onOpenLive={onOpenLive}
          onOpenLeague={onOpenLeague}
          onOpenGym={onOpenGym}
        />
      ) : tab === 'spielwoche' ? (
        <SpielwocheView
          clubs={favorites.clubs}
          teams={favorites.teams}
          status={weekStatus}
          data={weekData}
          error={weekError}
          onRetry={onRetryWeek}
          weekStart={weekStart}
          weeks={weeks}
          onSelectWeek={onSelectWeek}
          onPrevWeek={onPrevWeek}
          onNextWeek={onNextWeek}
          onOpenReport={onOpenReport}
          onOpenLive={onOpenLive}
          onOpenLeague={onOpenLeague}
          onOpenGym={onOpenGym}
        />
      ) : (
        <>
          <div className="flex items-center gap-2">
            <label
              htmlFor="bezirk-select"
              className="shrink-0 text-xs font-semibold uppercase tracking-[0.06em] text-muted"
            >
              Bezirk
            </label>
            <div className="relative min-w-0 flex-1">
              <select
                id="bezirk-select"
                value={bezirk}
                onChange={(event) => onBezirkChange(event.target.value)}
                className="w-full appearance-none rounded-xl border border-line bg-surface py-2 pl-3 pr-9 text-sm text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accentsoft"
              >
                {BEZIRKE.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
              <svg
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </div>
          </div>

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
              placeholder="Liga, Verein, Mannschaft, Spieler oder Halle suchen (z. B. Ettlingen, Müller)"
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

          {status === 'loading' && leagues.length === 0 ? (
            <StateMessage status="loading" />
          ) : status === 'error' ? (
            <StateMessage status="error" error={error} onRetry={onRetry} />
          ) : leagueResults ? (
            <div className="space-y-4">
              <div>
                <GroupHeading>Ligen</GroupHeading>
                {leagueResults.length === 0 ? (
                  <p className="px-1 text-sm text-muted">Keine passende Liga.</p>
                ) : (
                  <Card>
                    {leagueResults.map((league) => (
                      <LeagueRow
                        key={league.source === 'hn' ? `hn-${league.id}-${league.phaseId}` : league.id}
                        league={league}
                        onSelect={(l) => (l?.source === 'hn' ? onSelectHandballNet?.(l) : onSelect?.(l?.id ?? l))}
                        starred={isLeagueFavorite(league.id, league.source || 'h4a')}
                        onToggleStar={(l) => toggleLeague({ ...l, source: l.source || 'h4a' })}
                      />
                    ))}
                  </Card>
                )}
              </div>

              <div>
                <GroupHeading>Vereine</GroupHeading>
                {teamState.status === 'error' ||
                (teamState.throttled && teamState.clubs.length === 0) ? (
                  <p className="px-1 text-sm text-muted">
                    Handball4all drosselt gerade die Anfragen. Bitte einen Moment warten und
                    erneut suchen.
                  </p>
                ) : visibleClubs.length > 0 ? (
                  <Card>
                    {visibleClubs.map((club) => (
                      <ClubRow
                        key={club.clubId}
                        club={club}
                        starred={isClubFavorite(club.clubName)}
                        onToggleStar={(value) =>
                          toggleClub({ ...value, region: regionOfClub(value) })
                        }
                      />
                    ))}
                  </Card>
                ) : teamState.status === 'loading' ? (
                  <StateMessage status="loading" />
                ) : (
                  <p className="px-1 text-sm text-muted">Kein passender Verein.</p>
                )}
              </div>

              <div>
                <GroupHeading>Mannschaften</GroupHeading>
                {teamState.status === 'error' ||
                (teamState.throttled && teamState.teams.length === 0) ? (
                  <p className="px-1 text-sm text-muted">
                    Handball4all drosselt gerade die Anfragen. Bitte einen Moment warten und
                    erneut suchen.
                  </p>
                ) : visibleTeams.length > 0 ? (
                  <div className="space-y-2">
                    <Card>
                      {visibleTeams.map((team) => (
                        <TeamRow
                          key={`${team.leagueId}:${team.teamName}`}
                          team={team}
                          onSelect={onSelect}
                          starred={isTeamFavorite(team.teamName, team.leagueId)}
                          onToggleStar={(value) =>
                            toggleTeam({ ...value, region: regionOfLeague(value.leagueId) })
                          }
                        />
                      ))}
                    </Card>
                    {teamState.throttled ? (
                      <p className="px-1 text-xs text-faint">
                        Es konnten evtl. nicht alle Mannschaften geladen werden.
                      </p>
                    ) : null}
                  </div>
                ) : teamState.status === 'loading' ? (
                  <StateMessage status="loading" />
                ) : (
                  <p className="px-1 text-sm text-muted">Keine passende Mannschaft.</p>
                )}
              </div>

              {q.length >= 2 ? (
                <div>
                  <GroupHeading>Spieler (aus heruntergeladenen Statistiken)</GroupHeading>
                  {playerResults.length > 0 ? (
                    <Card>
                      {playerResults.map((player) => (
                        <PlayerRow
                          key={`${player.leagueId}:${normalizeTeamName(player.name)}:${normalizeTeamName(player.team)}`}
                          player={player}
                          onSelect={onOpenPlayer}
                        />
                      ))}
                    </Card>
                  ) : (
                    <p className="px-1 text-sm text-muted">
                      Kein passender Spieler in lokal geladenen Statistiken.
                    </p>
                  )}
                </div>
              ) : null}

              <div>
                <GroupHeading>Hallen</GroupHeading>
                {gymState.status === 'error' ? (
                  <p className="px-1 text-sm text-muted">
                    Handball4all drosselt gerade die Anfragen. Bitte einen Moment warten und
                    erneut suchen.
                  </p>
                ) : gymState.gyms.length > 0 ? (
                  <Card>
                    {gymState.gyms.map((gym) => (
                      <GymRow key={gym.gymId} gym={gym} onSelect={onOpenGym} />
                    ))}
                  </Card>
                ) : gymState.status === 'loading' ? (
                  <StateMessage status="loading" />
                ) : (
                  <p className="px-1 text-sm text-muted">Keine passende Halle.</p>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {groups.map(([group, items]) => {
                const open = openGroups.has(group)
                return (
                  <div
                    key={group}
                    className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => toggle(group)}
                      className="flex w-full items-center gap-2 px-3 py-3 text-left transition hover:bg-surface2"
                    >
                      <svg
                        className={`h-4 w-4 shrink-0 text-faint transition-transform ${open ? 'rotate-90' : ''}`}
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
                      <span className="flex-1 font-head text-xs font-semibold uppercase tracking-[0.06em] text-accent">
                        {group}
                      </span>
                      <span className="rounded-full bg-surface2 px-2 py-0.5 text-xs font-medium tabular-nums text-muted">
                        {items.length}
                      </span>
                    </button>

                    {open ? (
                      <div className="border-t border-line p-1">
                        {items.map((league) => (
                          <LeagueRow
                            key={league.source === 'hn' ? `hn-${league.id}-${league.phaseId}` : league.id}
                            league={league}
                            onSelect={(l) =>
                              l?.source === 'hn' ? onSelectHandballNet?.(l) : onSelect?.(l?.id ?? l)
                            }
                            starred={isLeagueFavorite(league.id, league.source || 'h4a')}
                            onToggleStar={(l) => toggleLeague({ ...l, source: l.source || 'h4a' })}
                          />
                        ))}
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
