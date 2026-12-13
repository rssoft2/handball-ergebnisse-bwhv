// handball.net liefert die Form englisch (W/L/D) – auf die App-Codes S/N/U abbilden.
const FORM_MAP = { W: 'S', L: 'N', D: 'U' }

// Die vorab erzeugten JSON-Dateien nutzen `guest` statt `away` und lassen einige
// Felder weg, die `MatchCard`/`scheduleForTeam` erwarten. Hier auf die Form von
// `fetchLeague` angleichen (Spiele in live/played/upcoming).
function normalizeGame(game) {
  return {
    ...game,
    id: String(game?.id ?? ''),
    away: game?.away ?? game?.guest ?? '',
    homeGoals: game?.homeGoals ?? null,
    awayGoals: game?.awayGoals ?? null,
    homeHalftime: game?.homeHalftime ?? null,
    awayHalftime: game?.awayHalftime ?? null,
    reportId: game?.reportId ?? '',
    token: game?.token ?? '',
    status: game?.status ?? (game?.done ? 'finished' : 'upcoming'),
  }
}

export function normalizeHandballNetLeague(json) {
  const league = json ?? {}
  return {
    ...league,
    meta: league.meta ?? {},
    standings: league.standings ?? [],
    formByTeam: Object.fromEntries(
      Object.entries(league.formByTeam ?? {}).map(([team, form]) => [
        team,
        (form ?? []).map((result) => FORM_MAP[result] ?? result),
      ]),
    ),
    teamNameMap: league.teamNameMap ?? {},
    live: (league.live ?? []).map(normalizeGame),
    played: (league.played ?? []).map(normalizeGame),
    upcoming: (league.upcoming ?? []).map(normalizeGame),
  }
}

export async function fetchHandballNetLeague(tournamentId, phaseId, force = false) {
  const id = String(tournamentId ?? '').trim()
  const phase = String(phaseId ?? '').trim()
  if (!id || !phase) throw new Error('handball.net-Liga unvollständig.')
  const url = `./handballnet/${encodeURIComponent(id)}-${encodeURIComponent(phase)}.json${force ? `?t=${Date.now()}` : ''}`
  const res = await fetch(url, { headers: { Accept: 'application/json' }, cache: force ? 'no-store' : 'default' })
  if (!res.ok) throw new Error(`handball.net-Daten nicht verfügbar (${res.status}).`)
  return normalizeHandballNetLeague(await res.json())
}
