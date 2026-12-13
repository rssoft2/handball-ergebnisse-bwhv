import { useEffect, useMemo, useRef, useState } from 'react'
import { APP_VERSION, BEZIRK_PARAM, ORG, DEFAULT_BEZIRK, HANDBALLNET_LEAGUES, HANDBALLNET_POLL_MS } from './config.js'
import { fetchBwhvLeagues, fetchLeague, sectionRank } from './api/h4a.js'
import { fetchHandballNetLeague } from './api/handballnet.js'
import { useAsync } from './hooks/useAsync.js'
import { useFavorites } from './hooks/useFavorites.js'
import { useReports } from './hooks/useReports.js'
import { useLiveGames } from './hooks/useLiveGames.js'
import { useScheduleWeek } from './hooks/useScheduleWeek.js'
import { useLeagueStats } from './hooks/useLeagueStats.js'
import { startOfDaysAgo } from './utils/format.js'
import Header from './components/Header.jsx'
import LeagueList from './components/LeagueList.jsx'
import LeagueDetail from './components/LeagueDetail.jsx'
import ReportStatsScreen from './components/ReportStatsScreen.jsx'
import ReportTimelineScreen from './components/ReportTimelineScreen.jsx'
import LiveScreen from './components/LiveScreen.jsx'
import LeagueStatsScreen from './components/LeagueStatsScreen.jsx'
import TeamScheduleScreen from './components/TeamScheduleScreen.jsx'
import GymScheduleScreen from './components/GymScheduleScreen.jsx'
import { mondayIsoOf } from './utils/spieltag.js'
import {
  bezirkLabel,
  readBezirkFromUrl,
  readStoredBezirk,
  storeBezirk,
} from './utils/bezirk.js'
import {
  isHandballNetSource,
  readPhaseFromUrl,
  readSourceFromUrl,
} from './utils/hn.js'

function readLeagueFromUrl() {
  return new URLSearchParams(window.location.search).get('cl') || ''
}

function readTheme() {
  const t = document.documentElement.dataset.theme
  if (t === 'light' || t === 'dark') return t
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export default function App({ auth }) {
  const [selected, setSelected] = useState(readLeagueFromUrl)
  const [selectedSource, setSelectedSource] = useState(readSourceFromUrl)
  const [selectedPhase, setSelectedPhase] = useState(readPhaseFromUrl)
  const [bezirk, setBezirk] = useState(
    () => readBezirkFromUrl() || readStoredBezirk() || DEFAULT_BEZIRK,
  )
  const [theme, setTheme] = useState(readTheme)
  const [tab, setTab] = useState('browse')
  const [reportNav, setReportNav] = useState(null)
  const [liveNav, setLiveNav] = useState(null)
  const [leagueFromLive, setLeagueFromLive] = useState(false)
  const [statsNav, setStatsNav] = useState(null)
  const [statsHighlight, setStatsHighlight] = useState(null)
  const [teamNav, setTeamNav] = useState(null)
  const [teamStatsNav, setTeamStatsNav] = useState(null)
  const [gymNav, setGymNav] = useState(null)
  const pendingPlayerRef = useRef(null)
  const favorites = useFavorites()

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    const bar = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
    if (bar) bar.setAttribute('content', theme === 'dark' ? 'black-translucent' : 'default')
    try {
      window.localStorage.setItem('h4a:theme', theme)
    } catch {
      /* localStorage nicht verfügbar */
    }
  }, [theme])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (selected) params.set('cl', selected)
    else params.delete('cl')
    if (selected && isHandballNetSource(selectedSource) && selectedPhase) {
      params.set('src', 'hn')
      params.set('ph', selectedPhase)
    } else {
      params.delete('src')
      params.delete('ph')
    }
    params.set(BEZIRK_PARAM, bezirk)
    const qs = params.toString()
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname)
  }, [selected, selectedSource, selectedPhase, bezirk])

  useEffect(() => {
    storeBezirk(bezirk)
  }, [bezirk])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [selected, reportNav, liveNav, statsNav, teamNav, teamStatsNav, gymNav])

  useEffect(() => {
    setReportNav(null)
    setTeamNav(null)
    setTeamStatsNav(null)
    setGymNav(null)
    const pending = pendingPlayerRef.current
    if (pending) {
      pendingPlayerRef.current = null
      setStatsNav('scorers')
      setStatsHighlight(pending)
    } else {
      setStatsNav(null)
      setStatsHighlight(null)
    }
  }, [selected])

  // Bezirke, in denen Favoriten liegen – für den Spielwoche-Request. Favoriten
  // ohne Bezirk werden von `useFavorites` auf den Standardbezirk migriert.
  const favoriteRegions = useMemo(() => {
    const regions = new Set()
    for (const list of [
      favorites.favorites.leagues,
      favorites.favorites.clubs,
      favorites.favorites.teams,
    ]) {
      for (const item of list ?? []) {
        const region = String(item?.region ?? '').trim()
        if (region) regions.add(region)
      }
    }
    return [...regions].sort()
  }, [favorites.favorites])

  const leaguesData = useAsync(() => fetchBwhvLeagues(ORG, bezirk), [ORG, bezirk])
  const leagues = useMemo(() => {
    // handball.net-Ligen vorne einsortieren, dann stabil nach Sektions-Reihenfolge
    // sortieren: hn bleibt je Sektion oben, die h4a-Reihenfolge bleibt erhalten.
    const merged = [
      ...HANDBALLNET_LEAGUES.map((l) => ({
        sname: '',
        level: '',
        ageGroup: '',
        region: '',
        ...l,
        source: 'hn',
      })),
      ...(leaguesData.data || []),
    ]
    return merged.sort((a, b) => sectionRank(a.section) - sectionRank(b.section))
  }, [leaguesData.data])
  const isHn = isHandballNetSource(selectedSource)

  const handballNetLeagueMeta = (id, phaseId) => {
    const l = HANDBALLNET_LEAGUES.find(
      (entry) =>
        String(entry.id) === String(id) &&
        (!phaseId || String(entry.phaseId) === String(phaseId)),
    )
    if (!l) return null
    return {
      name: l.name,
      sname: l.sname || '',
      level: l.level || '',
      section: l.section || '',
      ageGroup: l.ageGroup || '',
      region: l.region || '',
      source: 'hn',
      phaseId: String(l.phaseId || ''),
    }
  }

  const detail = useAsync(
    async (force) => {
      if (!isHn) return fetchLeague(ORG, selected, force)
      if (!selected || !selectedPhase) return null
      const data = await fetchHandballNetLeague(selected, selectedPhase, force)
      // Titel aus der festen Liste übernehmen – hält Liste und Detail konsistent,
      // auch wenn die vorab erzeugte JSON einen anderen/alten Namen trägt.
      const config = HANDBALLNET_LEAGUES.find(
        (l) => String(l.id) === String(selected) && String(l.phaseId) === String(selectedPhase),
      )
      if (config) data.meta = { ...(data.meta ?? {}), name: config.name }
      return data
    },
    [selected, selectedSource, selectedPhase, isHn],
    Boolean(selected) && (!isHn || Boolean(selectedPhase)),
  )
  // Nur laden/aktualisieren, solange der Live-Tab der Startseite sichtbar ist.
  const liveGames = useLiveGames(
    ORG,
    bezirk,
    tab === 'live' && !selected && !liveNav,
  )

  // Spielwoche: alle Spiele der Favoriten-Vereine (Mo–So), nur laden, wenn der
  // Spielwoche-Tab sichtbar ist.
  const scheduleWeek = useScheduleWeek(ORG, favoriteRegions, {
    enabled:
      tab === 'spielwoche' &&
      !selected &&
      !reportNav &&
      !liveNav &&
      ((favorites.favorites.clubs?.length ?? 0) > 0 ||
        (favorites.favorites.teams?.length ?? 0) > 0),
  })

  // Liga-Statistik (Tore + Strafen): alle Berichte der gewählten Liga laden.
  const scorers = useLeagueStats(ORG, selected, Boolean(selected) && Boolean(statsNav) && !isHn)
  // Team-Statistik: nur die Berichte der Spiele des gewählten Teams.
  const teamScorers = useLeagueStats(
    ORG,
    selected,
    Boolean(selected) && Boolean(teamStatsNav) && !isHn,
    teamNav,
  )

  // Die zuletzt gespielten Partien (wie im Liga-Detail sichtbar) im Hintergrund
  // als Berichte vorladen.
  const reportGames = useMemo(() => {
    if (!detail.data) return []
    const since = startOfDaysAgo(7).getTime()
    return [...detail.data.live, ...detail.data.played]
      .filter((g) => g.done && g.reportId && g.dateObj != null && g.dateObj >= since)
      .sort((a, b) => (b.dateObj ?? 0) - (a.dateObj ?? 0))
  }, [detail.data])

  const reports = useReports(reportGames, Boolean(selected))

  // Bericht beim Öffnen sicherstellen (deckt auch Spiele außerhalb der 7 Tage ab).
  useEffect(() => {
    if (reportNav?.game?.reportId) reports.ensure(reportNav.game.reportId)
  }, [reportNav, reports.ensure])

  const openGym = (gym) => {
    if (!gym?.gymId) return
    setReportNav(null)
    setLiveNav(null)
    setStatsNav(null)
    setTeamNav(null)
    setTeamStatsNav(null)
    setGymNav({
      gymId: String(gym.gymId),
      name: gym.name || '',
      weekStart: mondayIsoOf(gym.dateObj ?? Date.now()),
    })
  }

  function selectH4aLeague(idOrLeague) {
    const next = String(idOrLeague?.id ?? idOrLeague ?? '')
    setLeagueFromLive(false)
    setSelectedSource('')
    setSelectedPhase('')
    setSelected(next)
  }

  function selectHnLeague(league) {
    if (!league?.id) return
    setLeagueFromLive(false)
    setSelectedSource('hn')
    setSelectedPhase(String(league.phaseId || ''))
    setSelected(String(league.id))
  }

  function openLeagueFavorite(league) {
    if (!league?.id) return
    if (String(league.source) === 'hn') selectHnLeague(league)
    else selectH4aLeague(league.id)
  }

  const showingDetail = Boolean(selected)
  const inReport = Boolean(reportNav)
  const inLive = Boolean(liveNav) && !leagueFromLive
  const inGym = Boolean(gymNav)
  const inTeamStats = Boolean(selected) && Boolean(teamNav) && Boolean(teamStatsNav)
  const inTeam = Boolean(selected) && Boolean(teamNav) && !inTeamStats
  const inScorers = Boolean(selected) && Boolean(statsNav)
  const statsTab = statsNav || 'scorers'
  const teamStatsTab = teamStatsNav || 'scorers'
  const showingLeagueDetail =
    showingDetail && !inReport && !inLive && !inTeam && !inTeamStats && !inGym && !inScorers

  // Bundesliga-Ligen: offenen Liga-Screen regelmäßig neu laden, solange der Tab
  // sichtbar ist (die JSON-Snapshots werden per Cron neu erzeugt/redeployt).
  useEffect(() => {
    if (!isHn || !selected || !selectedPhase || !showingLeagueDetail) return undefined
    let active = true
    const tick = () => {
      if (active && !document.hidden) detail.refresh()
    }
    const timer = setInterval(tick, HANDBALLNET_POLL_MS)
    document.addEventListener('visibilitychange', tick)
    return () => {
      active = false
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [isHn, selected, selectedPhase, showingLeagueDetail, detail.refresh])
  const statsLabel = statsTab === 'penalties' ? 'Strafen' : 'Torschützen'
  const teamStatsLabel = teamStatsTab === 'penalties' ? 'Strafen' : 'Torschützen'
  const data = detail.data
  const selectedLeague = selected
    ? isHn
      ? handballNetLeagueMeta(selected, selectedPhase)
      : leagues.data?.find((l) => l.id === selected) ??
        favorites.favorites.leagues?.find((l) => l.id === selected) ??
        null
    : null

  const currentLeague = selected
    ? {
        id: String(selected),
        name: data?.meta?.name || selectedLeague?.name || '',
        level: selectedLeague?.level || '',
        sname: selectedLeague?.sname || '',
        section: selectedLeague?.section || '',
        ageGroup: selectedLeague?.ageGroup || '',
        region: selectedLeague?.region ?? '',
        source: isHn ? 'hn' : 'h4a',
        phaseId: isHn ? String(selectedPhase || selectedLeague?.phaseId || '') : '',
      }
    : null

  // Nur im Dev-Server: ?crash=1 erzwingt einen Renderfehler zum Testen der Error Boundary.
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('crash')) {
    throw new Error('Testfehler (Error Boundary)')
  }

  return (
    <div className="min-h-screen bg-bg text-ink">
      <Header
        meta={
          inLive
            ? {
                name: `${liveNav.home} – ${liveNav.away}`,
                subtitle: 'Live-Ticker',
              }
            : inReport
              ? {
                  name: `${reportNav.game.home} – ${reportNav.game.away}`,
                  subtitle: reportNav.kind === 'stats' ? 'Spielerstatistik' : 'Spielverlauf',
                }
              : inGym
                ? { name: gymNav.name || 'Hallen-Spielplan', subtitle: 'Hallen-Spielplan' }
                : inTeamStats
                ? {
                    name: teamNav,
                    logoName: teamNav,
                    subtitle: data?.meta?.name
                      ? `${teamStatsLabel} · ${data.meta.name}`
                      : teamStatsLabel,
                  }
                : inTeam
                  ? {
                      name: teamNav,
                      logoName: teamNav,
                      subtitle: data?.meta?.name ? `Spielplan · ${data.meta.name}` : 'Spielplan',
                    }
                  : inScorers
                    ? {
                        name:
                          data?.meta?.name ||
                          (statsTab === 'penalties' ? 'Strafenstatistik' : 'Torschützenliste'),
                        subtitle: statsLabel,
                      }
                    : showingDetail
                      ? { ...(data?.meta ?? {}), updated: isHn ? data?.meta?.updated : undefined }
                      : {
                          name: 'Handball-Ergebnisse',
                          subtitle: `Baden-Württemberg · Bezirk ${bezirkLabel(bezirk)}`,
                        }
        }
        onBack={
          inLive
            ? () => {
                setLiveNav(null)
                setLeagueFromLive(false)
              }
            : inReport
              ? () => setReportNav(null)
              : inGym
                ? () => setGymNav(null)
                : inTeamStats
                  ? () => setTeamStatsNav(null)
                  : inTeam
                    ? () => setTeamNav(null)
                    : inScorers
                      ? () => {
                          setStatsNav(null)
                          setStatsHighlight(null)
                        }
                      : showingDetail
                        ? () => {
                            if (leagueFromLive && liveNav) {
                              setSelected('')
                              setLeagueFromLive(false)
                              return
                            }
                            setSelected('')
                          }
                        : undefined
        }
        onRefresh={
          inLive || inReport || inGym
            ? undefined
            : inTeamStats
              ? teamScorers.reload
              : inScorers
                ? scorers.reload
                : showingDetail
                  ? detail.reload
                  : undefined
        }
        loading={
          detail.status === 'loading' ||
          (inScorers && scorers.status === 'loading') ||
          (inTeamStats && teamScorers.status === 'loading')
        }
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        starred={
          !inReport && !inLive && !inTeam && !inTeamStats && !inGym && showingDetail
            ? favorites.isLeagueFavorite(selected, isHn ? 'hn' : 'h4a')
            : undefined
        }
        onToggleStar={
          !inReport && !inLive && !inTeam && !inTeamStats && !inGym && showingDetail
            ? () => favorites.toggleLeague(currentLeague)
            : undefined
        }
        starLabel={currentLeague?.name || data?.meta?.name}
        userLabel={auth?.user?.email || ''}
        onSignOut={auth?.signOut}
      />

      <main className="mx-auto max-w-3xl px-4 py-4">
        {inLive ? (
          <LiveScreen
            game={liveNav}
            favoriteTeams={favorites.favoriteTeams}
            onOpenLeague={(leagueId) => {
              if (!leagueId) return
              setLeagueFromLive(true)
              selectH4aLeague(String(leagueId))
            }}
          />
        ) : inReport ? (
          reportNav.kind === 'stats' ? (
            <ReportStatsScreen
              report={reports.get(reportNav.game.reportId)}
              game={reportNav.game}
              favoriteTeams={favorites.favoriteTeams}
            />
          ) : (
            <ReportTimelineScreen
              report={reports.get(reportNav.game.reportId)}
              game={reportNav.game}
              favoriteTeams={favorites.favoriteTeams}
            />
          )
        ) : inGym ? (
          <GymScheduleScreen
            key={`${gymNav.gymId}:${gymNav.weekStart}`}
            gymId={gymNav.gymId}
            gymName={gymNav.name}
            initialWeekStart={gymNav.weekStart}
            leagues={leagues ?? []}
            favoriteTeams={favorites.favoriteTeams}
            onOpenReport={(game, kind, week) => {
              if (week) setGymNav((prev) => (prev ? { ...prev, weekStart: week } : prev))
              setReportNav({ game, kind })
            }}
            onOpenLive={(game, week) => {
              if (week) setGymNav((prev) => (prev ? { ...prev, weekStart: week } : prev))
              setLiveNav(game)
            }}
            onOpenLeague={(leagueId) => {
              if (!leagueId) return
              setGymNav(null)
              selectH4aLeague(String(leagueId))
            }}
            onOpenGym={openGym}
          />
        ) : inTeamStats ? (
          <LeagueStatsScreen
            status={teamScorers.status}
            data={teamScorers.data}
            progress={teamScorers.progress}
            error={teamScorers.error}
            onReload={teamScorers.reload}
            favoriteTeams={favorites.favoriteTeams}
            teamName={teamNav}
            tab={teamStatsTab}
            onTabChange={setTeamStatsNav}
          />
        ) : inTeam ? (
          <TeamScheduleScreen
            data={data}
            teamName={teamNav}
            leagueShortName={selectedLeague?.sname}
            favoriteTeams={favorites.favoriteTeams}
            onOpenReport={(game, kind) => setReportNav({ game, kind })}
            onOpenLive={(game) => setLiveNav(game)}
            onOpenStats={isHn ? undefined : () => setTeamStatsNav('scorers')}
            onOpenGym={openGym}
          />
        ) : inScorers ? (
          <LeagueStatsScreen
            status={scorers.status}
            data={scorers.data}
            progress={scorers.progress}
            error={scorers.error}
            onReload={scorers.reload}
            favoriteTeams={favorites.favoriteTeams}
            tab={statsTab}
            onTabChange={setStatsNav}
            highlightPlayer={statsHighlight}
          />
        ) : showingDetail ? (
          <LeagueDetail
            data={data}
            status={detail.status}
            error={detail.error}
            onReload={detail.reload}
            favoriteTeams={favorites.favoriteTeams}
            onOpenReport={(game, kind) => setReportNav({ game, kind })}
            onOpenLive={(game) => setLiveNav(game)}
            onOpenStats={isHn ? undefined : () => {
              setStatsHighlight(null)
              setStatsNav('scorers')
            }}
            onOpenTeam={(teamName) => {
              setTeamNav(teamName)
              setTeamStatsNav(null)
            }}
            onOpenGym={openGym}
          />
        ) : (
          <LeagueList
            leagues={leagues ?? []}
            status={leagues.status}
            error={leagues.error}
            onSelect={(id) => { selectH4aLeague(id) }}
            onOpenLeague={openLeagueFavorite}
            onSelectHandballNet={selectHnLeague}
            onRetry={leagues.reload}
            tab={tab}
            onTabChange={setTab}
            bezirk={bezirk}
            onBezirkChange={setBezirk}
            favorites={favorites.favorites}
            favoriteTeams={favorites.favoriteTeams}
            liveGames={liveGames.data}
            liveStatus={liveGames.status}
            liveError={liveGames.error}
            onRetryLive={liveGames.reload}
            onOpenLive={(game) => setLiveNav(game)}
            weekStatus={scheduleWeek.status}
            weekData={scheduleWeek.data}
            weekError={scheduleWeek.error}
            onRetryWeek={scheduleWeek.reload}
            weekStart={scheduleWeek.weekStart}
            weeks={scheduleWeek.weeks}
            onSelectWeek={scheduleWeek.setWeek}
            onPrevWeek={scheduleWeek.prevWeek}
            onNextWeek={scheduleWeek.nextWeek}
            onOpenReport={(game, kind) => setReportNav({ game, kind })}
            onOpenLeague={(leagueId) => {
              if (!leagueId) return
              selectH4aLeague(leagueId)
              setTab('spielwoche')
            }}
            onOpenGym={openGym}
            onOpenPlayer={(player) => {
              if (!player?.leagueId) return
              const next = String(player.leagueId)
              const highlight = { name: player.name, team: player.team }
              if (next === String(selected)) {
                setStatsNav('scorers')
                setStatsHighlight(highlight)
                return
              }
              setLeagueFromLive(false)
              setSelectedSource('')
              setSelectedPhase('')
              pendingPlayerRef.current = highlight
              setSelected(next)
            }}
            isLeagueFavorite={favorites.isLeagueFavorite}
            isClubFavorite={favorites.isClubFavorite}
            isTeamFavorite={favorites.isTeamFavorite}
            toggleLeague={favorites.toggleLeague}
            toggleClub={favorites.toggleClub}
            toggleTeam={favorites.toggleTeam}
            onMoveClub={favorites.moveClub}
          />
        )}
      </main>

      <footer className="mx-auto max-w-3xl px-4 py-6 text-center text-xs text-faint">
        Daten: handball4all.de · inoffizielle Ansicht
        <br />© 2026 rssoft2 · v{APP_VERSION} ·{' '}
        <a
          href="mailto:rssoft2@gmail.com"
          className="underline-offset-2 transition hover:text-accent hover:underline"
        >
          Schreibt uns
        </a>
      </footer>
    </div>
  )
}
