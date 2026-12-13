import { HANDBALLNET_LEAGUES } from "../config.js"

export function readSourceFromUrl() {
  return new URLSearchParams(window.location.search).get("src") || ""
}

export function readPhaseFromUrl() {
  return new URLSearchParams(window.location.search).get("ph") || ""
}

export function isHandballNetSource(src) {
  return src === "hn"
}

export function handballNetLeagueById(id) {
  return HANDBALLNET_LEAGUES.find((l) => String(l.id) === String(id)) || null
}

export function handballNetLeagueMeta(id) {
  const l = handballNetLeagueById(id)
  if (!l) return null
  return { ...l, source: "hn" }
}
