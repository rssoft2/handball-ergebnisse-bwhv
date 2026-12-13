import fs from 'node:fs/promises'
import path from 'node:path'

// Einzige Quelle für die handball.net-Ligen (auch von der App genutzt),
// damit Anzeige und erzeugte JSONs nicht auseinanderlaufen.
import { HANDBALLNET_LEAGUES as LEAGUES } from '../src/config.js'

const BASE = 'https://www.handball.net'
const OUT_DIR = path.resolve('public/handballnet')
// handball.net setzt is_live teils schon deutlich vor Anpfiff - nur im Spielzeitfenster als live werten.
const LIVE_EARLY_MS = 5 * 60 * 1000
const LIVE_MAX_MS = 3 * 60 * 60 * 1000

function trim(v) { return v == null ? '' : String(v).trim() }
function num(v) { const n = Number(v); return Number.isFinite(n) ? n : 0 }

async function fetchText(url) {
  const res = await fetch(url, { headers: { 'user-agent': 'handball-ergebnisse-bwhv-bot/1.0', accept: 'text/html,*/*' } })
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
  return await res.text()
}

async function getClientToken() {
  const html = await fetchText(`${BASE}/`)
  const m = html.match(/name="client-token"\s+content="([^"]+)"/i)
  if (!m) throw new Error('client-token nicht gefunden')
  return m[1]
}

async function apiGet(token, pathname, params = {}) {
  const url = new URL(`${BASE}${pathname}`)
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))
  }
  const res = await fetch(url, {
    headers: {
      accept: 'application/json',
      'user-agent': 'Mozilla/5.0',
      origin: BASE,
      referer: `${BASE}/`,
      'x-client-token': token,
    },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
  return await res.json()
}

function parseIso(iso) {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
}

function formatDateParts(date) {
  if (!date) return { date: '', time: '', weekday: '', dateObj: null }
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const yyyy = date.getFullYear()
  const hh = String(date.getHours()).padStart(2, '0')
  const min = String(date.getMinutes()).padStart(2, '0')
  const weekdays = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']
  return {
    date: `${dd}.${mm}.${String(yyyy).slice(-2)}`,
    time: `${hh}:${min}`,
    weekday: weekdays[date.getDay()] || '',
    dateObj: date.getTime(),
  }
}

function statusOf(match, kickoff) {
  const st = match?.status || {}
  const hasResult = match?.result?.local != null && match?.result?.visitor != null
  const when = kickoff ? kickoff.getTime() : null
  const now = Date.now()
  if (st.is_finished) return 'finished'
  if (st.is_live) {
    if (when == null) return 'live'
    if (now < when - LIVE_EARLY_MS) return 'upcoming' // is_live zu früh gesetzt
    if (now <= when + LIVE_MAX_MS) return 'live'
    // Fenster überschritten: nur mit echtem Ergebnis als beendet werten (kein 0:0-Platzhalter)
    return hasResult && num(match.result.local) + num(match.result.visitor) > 0 ? 'finished' : 'upcoming'
  }
  if (hasResult) return 'finished'
  return 'upcoming'
}

function normalizeMatch(match) {
  const when = parseIso(match.date)
  const dp = formatDateParts(when)
  const st = statusOf(match, when)
  const homeGoals = match?.result?.local ?? null
  const awayGoals = match?.result?.visitor ?? null
  const done = st === 'finished' && homeGoals != null && awayGoals != null
  return {
    id: String(match.id ?? ''),
    round: num(match.round),
    date: dp.date,
    weekday: dp.weekday,
    time: dp.time,
    dateObj: dp.dateObj,
    home: trim(match?.local?.name),
    guest: trim(match?.visitor?.name),
    homeGoals: done ? num(homeGoals) : (homeGoals == null ? null : num(homeGoals)),
    awayGoals: done ? num(awayGoals) : (awayGoals == null ? null : num(awayGoals)),
    homeHalftime: match?.result?.halftime?.local ?? null,
    awayHalftime: match?.result?.halftime?.visitor ?? null,
    done,
    live: st === 'live',
    status: st,
    reportUrl: trim(match?.report),
    gymId: '',
    venue: trim(match?.field?.installation?.name || match?.field?.name),
    town: trim(match?.field?.installation?.city),
    street: '',
    postal: trim(match?.field?.installation?.postal_code),
  }
}

function normalizeStandings(rows) {
  // API kann Snapshots je Spieltag liefern - nur den neuesten Stand je Team behalten.
  const latest = new Map()
  for (const row of rows || []) {
    const id = String(row?.team?.id ?? row?.team?.name ?? '')
    if (!id) continue
    const prev = latest.get(id)
    const round = num(row.round)
    if (!prev || round >= num(prev.round)) latest.set(id, row)
  }
  const current = [...latest.values()]
  current.sort((a, b) => (num(a.position) || 999) - (num(b.position) || 999) || (num(b.points) - num(a.points)))
  return current.map((row, index) => {
    const goalsFor = num(row.goals_for)
    const goalsAgainst = num(row.goals_against)
    const played = num(row.played)
    const points = num(row.points)
    return {
      rank: num(row.position) || index + 1,
      teamId: String(row?.team?.id ?? ''),
      name: trim(row?.team?.name),
      played,
      won: num(row.won),
      draw: num(row.drawn),
      lost: num(row.lost),
      goalsFor,
      goalsAgainst,
      diff: goalsFor - goalsAgainst,
      pointsPlus: points,
      pointsMinus: Math.max(0, played * 2 - points),
      points,
    }
  })
}

function buildFormByTeam(rows) {
  const form = {}
  for (const row of rows || []) {
    const name = trim(row?.team?.name)
    if (!name) continue
    // API form is recent-first in sample? sample showed W,W,W,W,L with last match being most recent id - keep as recent-first then reverse to old->new
    const results = Array.isArray(row.form) ? row.form.map((f) => trim(f.result)).filter(Boolean) : []
    // API liefert alt -> neu (letztes Spiel am Ende) - Reihenfolge beibehalten.
    form[name] = results.slice(-5)
  }
  return form
}

function buildTeamNameMap(standings) {
  const map = {}
  for (const row of standings) map[row.name] = row.name
  return map
}

async function fetchAllMatches(token, tournamentId, phaseId) {
  const out = []
  let page = 1
  for (;;) {
    const payload = await apiGet(token, '/api/new/matches', {
      tournament_id: tournamentId,
      phase_id: phaseId,
      per_page: 100,
      page,
    })
    const data = Array.isArray(payload?.data) ? payload.data : []
    out.push(...data)
    const last = Number(payload?.pagination?.last_page || 1)
    if (page >= last || data.length === 0) break
    page += 1
  }
  return out
}

async function fetchLeague(token, league) {
  const standingsPayload = await apiGet(token, '/api/new/standings', {
    tournament_id: league.id,
    phase_id: league.phaseId,
  })
  const rows = Array.isArray(standingsPayload?.data) ? standingsPayload.data : []
  const matchesRaw = await fetchAllMatches(token, league.id, league.phaseId)
  const matches = matchesRaw.map(normalizeMatch).filter((m) => m.id)
  const played = matches.filter((m) => m.status === 'finished').sort((a, b) => (b.dateObj ?? 0) - (a.dateObj ?? 0))
  const upcoming = matches.filter((m) => m.status === 'upcoming').sort((a, b) => (a.dateObj ?? 0) - (b.dateObj ?? 0))
  const live = matches.filter((m) => m.status === 'live').sort((a, b) => (a.dateObj ?? 0) - (b.dateObj ?? 0))
  const standings = normalizeStandings(rows)
  const phase = rows[0]?.phase || {}
  const competition = phase?.competition || {}
  return {
    source: 'handballnet',
    generatedAt: new Date().toISOString(),
    meta: {
      name: league.name || trim(competition.name) || `Liga ${league.id}`,
      subtitle: trim(phase.name),
      area: 'handball.net',
      updated: `Stand: ${new Date().toLocaleString('de-DE', { timeZone: 'Europe/Berlin' })}`,
      live: live.length > 0,
      tournamentId: String(league.id),
      phaseId: String(league.phaseId),
      seasonId: String(league.seasonId || ''),
    },
    standings,
    played,
    upcoming,
    live,
    formByTeam: buildFormByTeam(rows),
    teamNameMap: buildTeamNameMap(standings),
  }
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true })
  const token = await getClientToken()
  const manifest = []
  for (const league of LEAGUES) {
    console.log(`Fetching ${league.id}/${league.phaseId} ${league.name}`)
    const data = await fetchLeague(token, league)
    const file = `${league.id}-${league.phaseId}.json`
    await fs.writeFile(path.join(OUT_DIR, file), JSON.stringify(data), 'utf8')
    manifest.push({
      id: league.id,
      phaseId: league.phaseId,
      seasonId: league.seasonId,
      name: league.name,
      section: league.section,
      file,
      updated: data.meta.updated,
    })
  }
  await fs.writeFile(path.join(OUT_DIR, 'index.json'), JSON.stringify({ generatedAt: new Date().toISOString(), leagues: manifest }, null, 2), 'utf8')
  console.log(`Wrote ${manifest.length} leagues to ${OUT_DIR}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
