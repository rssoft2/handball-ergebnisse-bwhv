// Favoriten (Ligen, Vereine, Mannschaften) – pro Gerät/Browser in localStorage.
// Kein Backend: die Daten liegen ausschließlich lokal vor.

import { DEFAULT_BEZIRK } from '../config.js'

export const FAVORITES_STORAGE_KEY = 'h4a:favorites:v1'

export const EMPTY_FAVORITES = { leagues: [], clubs: [], teams: [] }

const key = (value) => String(value ?? '').trim().toLowerCase()

// Alte Favoriten ohne Bezirk stammen aus der Zeit vor der Bezirksauswahl.
function storedRegion(value) {
  if (value === undefined || value === null) return DEFAULT_BEZIRK
  return String(value).trim()
}

function leagueSource(value) {
  return String(value ?? '').trim() === 'hn' ? 'hn' : 'h4a'
}

function leagueKey(id, source) {
  return `${leagueSource(source)}:${String(id ?? '').trim()}`
}

function asArray(value) {
  return Array.isArray(value) ? value : []
}

// Robust gegen kaputte/ältere Einträge: nur brauchbare Objekte behalten, deduplizieren.

// Verschiebt einen Verein innerhalb von favorites.clubs um delta (-1 = hoch, +1 = runter).
// Gibt ein neues Favoriten-Objekt zurück; bei ungültiger ID oder am Rand bleibt das Original.
export function moveClub(favorites, clubId, delta) {
  const clubs = asArray(favorites?.clubs)
  const id = String(clubId ?? '').trim()
  const index = clubs.findIndex((club) => String(club?.clubId ?? '').trim() === id)
  const target = index + delta
  if (index === -1 || target < 0 || target >= clubs.length) return favorites
  const next = [...clubs]
  ;[next[index], next[target]] = [next[target], next[index]]
  return { ...favorites, clubs: next }
}

// Neue Vereine werden am Ende der clubs-Liste angehängt.
function appendClub(favorites, clubId, clubName, region) {
  const existing = favorites.clubs.some((c) => String(c.clubId) === String(clubId))
  if (existing) return favorites
  return {
    ...favorites,
    clubs: [...favorites.clubs, { clubId, clubName, region: storedRegion(region) }],
  }
}

// Robust gegen kaputte/ältere Einträge: nur brauchbare Objekte behalten, deduplizieren.
function normalize(raw) {
  const data = raw && typeof raw === 'object' ? raw : {}

  const leagues = []
  const leagueIds = new Set()
  for (const item of asArray(data.leagues)) {
    const id = String(item?.id ?? '').trim()
    const source = leagueSource(item?.source)
    const lk = leagueKey(id, source)
    if (!id || leagueIds.has(lk)) continue
    leagueIds.add(lk)
    leagues.push({
      id,
      name: String(item?.name ?? '').trim(),
      level: String(item?.level ?? '').trim(),
      sname: String(item?.sname ?? '').trim(),
      section: String(item?.section ?? '').trim(),
      ageGroup: String(item?.ageGroup ?? '').trim(),
      region: storedRegion(item?.region),
      source,
      phaseId: String(item?.phaseId ?? '').trim(),
    })
  }

  const clubs = []
  const clubIds = new Set()
  for (const item of asArray(data.clubs)) {
    const clubId = String(item?.clubId ?? '').trim()
    const clubName = String(item?.clubName ?? '').trim()
    if (!clubId || !clubName || clubIds.has(clubId)) continue
    clubIds.add(clubId)
    clubs.push({ clubId, clubName, region: storedRegion(item?.region) })
  }

  const teams = []
  const teamKeys = new Set()
  for (const item of asArray(data.teams)) {
    const name = String(item?.name ?? '').trim()
    if (!name) continue
    const leagueId = String(item?.leagueId ?? '').trim()
    const dedupe = `${leagueId}:${key(name)}`
    if (teamKeys.has(dedupe)) continue
    teamKeys.add(dedupe)
    teams.push({
      name,
      leagueId,
      leagueName: String(item?.leagueName ?? '').trim(),
      leagueLevel: String(item?.leagueLevel ?? '').trim(),
      section: String(item?.section ?? '').trim(),
      ageGroup: String(item?.ageGroup ?? '').trim(),
      region: storedRegion(item?.region),
    })
  }

  return { leagues, clubs, teams }
}

export function loadFavorites() {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY)
    if (!raw) return { ...EMPTY_FAVORITES }
    return normalize(JSON.parse(raw))
  } catch {
    return { ...EMPTY_FAVORITES }
  }
}

const CACHE_PREFIXES = ['h4a:cache:', 'h4a:report:', 'h4a:leaguestats:']

function cachedKeys() {
  const keys = []
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i)
      if (key && CACHE_PREFIXES.some((prefix) => key.startsWith(prefix))) keys.push(key)
    }
  } catch {
    /* localStorage nicht verfügbar */
  }
  return keys
}

function cacheTime(key) {
  try {
    return Number(JSON.parse(window.localStorage.getItem(key))?.t) || 0
  } catch {
    return 0
  }
}

export function saveFavorites(favorites) {
  let value
  try {
    value = JSON.stringify(favorites)
  } catch {
    return false
  }

  const write = () => window.localStorage.setItem(FAVORITES_STORAGE_KEY, value)

  try {
    write()
    return true
  } catch {
    // Bei vollem Speicher zuerst alte API-Caches opfern; Favoriten, Theme und
    // Zugangsschlüssel bleiben erhalten.
    for (const key of cachedKeys().sort((a, b) => cacheTime(a) - cacheTime(b))) {
      try {
        window.localStorage.removeItem(key)
      } catch {
        /* ignorieren */
      }
      try {
        write()
        return true
      } catch {
        /* weiter aufräumen */
      }
    }
    return false
  }
}

/* ------------------------------------------------------------------ */
/* Prüfen                                                              */
/* ------------------------------------------------------------------ */

export function isLeagueFavorite(favorites, leagueId, source = 'h4a') {
  const id = String(leagueId ?? '').trim()
  const src = leagueSource(source)
  return Boolean(id) && favorites.leagues.some((item) => item.id === id && leagueSource(item.source) === src)
}

export function isClubFavorite(favorites, clubName) {
  const needle = key(clubName)
  if (!needle) return false
  return favorites.clubs.some((item) => key(item.clubName) === needle)
}

// Mannschaften werden über Name UND Liga identifiziert: derselbe Name kann in
// mehreren Ligen vorkommen (z.B. die erste Mannschaft jeder Altersklasse).
export function isTeamFavorite(favorites, teamName, leagueId) {
  const needle = key(teamName)
  if (!needle) return false
  const lid = String(leagueId ?? '').trim()
  return favorites.teams.some((item) => key(item.name) === needle && item.leagueId === lid)
}

// Für die Hervorhebung in Tabelle und Spielen: Teamnamen aus Mannschafts-
// UND Vereins-Favoriten (Verein deckt seine Mannschaften mit ab).
export function favoriteTeamNames(favorites) {
  return [
    ...favorites.teams.map((team) => team.name),
    ...favorites.clubs.map((club) => club.clubName),
  ].filter(Boolean)
}

/* ------------------------------------------------------------------ */
/* Umschalten                                                          */
/* ------------------------------------------------------------------ */

export function toggleLeague(favorites, league) {
  const id = String(league?.id ?? '').trim()
  const source = leagueSource(league?.source)
  if (!id) return favorites
  if (isLeagueFavorite(favorites, id, source)) {
    return {
      ...favorites,
      leagues: favorites.leagues.filter((item) => !(item.id === id && leagueSource(item.source) === source)),
    }
  }
  return {
    ...favorites,
    leagues: [
      {
        id,
        name: String(league.name ?? '').trim(),
        level: String(league.level ?? '').trim(),
        sname: String(league.sname ?? '').trim(),
        section: String(league.section ?? '').trim(),
        ageGroup: String(league.ageGroup ?? '').trim(),
        region: storedRegion(league.region),
        source,
        phaseId: String(league.phaseId ?? '').trim(),
      },
      ...favorites.leagues,
    ],
  }
}

export function toggleClub(favorites, club) {
  const clubId = String(club?.clubId ?? '').trim()
  const clubName = String(club?.clubName ?? '').trim()
  if (!clubId || !clubName) return favorites
  const exists = favorites.clubs.some((item) => item.clubId === clubId)
  if (exists) {
    return { ...favorites, clubs: favorites.clubs.filter((item) => item.clubId !== clubId) }
  }
  return appendClub(favorites, clubId, clubName, club.region)
}

export function toggleTeam(favorites, team) {
  const name = String(team?.name ?? team?.teamName ?? '').trim()
  if (!name) return favorites
  const leagueId = String(team?.leagueId ?? '').trim()
  if (isTeamFavorite(favorites, name, leagueId)) {
    return {
      ...favorites,
      teams: favorites.teams.filter(
        (item) => !(key(item.name) === key(name) && item.leagueId === leagueId),
      ),
    }
  }
  return {
    ...favorites,
    teams: [
      {
        name,
        leagueId,
        leagueName: String(team?.leagueName ?? '').trim(),
        leagueLevel: String(team?.leagueLevel ?? '').trim(),
        section: String(team?.section ?? '').trim(),
        ageGroup: String(team?.ageGroup ?? '').trim(),
        region: storedRegion(team?.region),
      },
      ...favorites.teams,
    ],
  }
}
