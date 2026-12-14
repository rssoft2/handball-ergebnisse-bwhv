// App-Version (Anzeige im Footer)
export const APP_VERSION = '1.28.0'

export const API_BASE = 'https://spo.handball4all.de/service/if_g_json.php'

export const ORG = '216'

// Bezirke des BWHV (aus `menu.org.list` der `po`-Antwort), auswählbar in der App.
// Landesweite Ligen kommen zusätzlich immer aus `og=216` ohne `o`.
export const DEFAULT_BEZIRK = '246'
export const BEZIRKE = [
  { id: '221', label: 'Bodensee-Neckar' },
  { id: '226', label: 'Neckar-Alb' },
  { id: '231', label: 'Neckar-Franken' },
  { id: '236', label: 'Oberschwaben-Ostalb' },
  { id: '241', label: 'Rhein-Neckar' },
  { id: '246', label: 'Schwarzwald-Rhein' },
  { id: '251', label: 'Stuttgart-Rems-Murr' },
  { id: '256', label: 'Südbaden' },
]
export const BEZIRK_PARAM = 'bz'
export const BEZIRK_STORAGE_KEY = 'h4a:bezirk'

// Daten werden für diese Dauer zwischengespeichert
export const CACHE_TTL_MS = 5 * 60 * 1000

// handball.net (Handball360) - wenige feste Ligen, Daten per GitHub Action als JSON erzeugt.
export const HANDBALLNET_LEAGUES = [
  { id: '6595', phaseId: '14056', seasonId: '2627', name: '3. Liga Männer - Süd', section: 'Männer' },
  { id: '9518', phaseId: '14032', seasonId: '2627', name: 'Jugendbundesliga A-Jugend männlich - 1. Liga Süd', section: 'Männliche Jugenden' },
  { id: '9518', phaseId: '14034', seasonId: '2627', name: 'Jugendbundesliga A-Jugend männlich - 2. Liga Süd', section: 'Männliche Jugenden' },
  { id: '9520', phaseId: '14045', seasonId: '2627', name: 'Jugendbundesliga B-Jugend männlich - Vorrunde 7', section: 'Männliche Jugenden' },
  { id: '9519', phaseId: '14038', seasonId: '2627', name: 'Jugendbundesliga A-Jugend weiblich - Vorrunde 4', section: 'Weibliche Jugenden' },
  { id: '9521', phaseId: '14052', seasonId: '2627', name: 'Jugendbundesliga B-Jugend weiblich - Vorrunde 6', section: 'Weibliche Jugenden' },
  { id: '6596', phaseId: '14060', seasonId: '2627', name: '3. Liga Frauen - Süd', section: 'Frauen' },
]
export const HANDBALLNET_DATA_BASE = './handballnet'
// Die JSON-Snapshots werden per Cron neu erzeugt/redeployt. Der offene Liga-
// Screen fragt sie deshalb regelmäßig neu ab (nur bei sichtbarem Tab).
export const HANDBALLNET_POLL_MS = 60 * 1000

// Team-Suche: Vereins-Suche und Vereinsseiten ändern sich selten.
export const CLUB_SEARCH_TTL_MS = 10 * 60 * 1000
export const CLUB_TEAMS_TTL_MS = 24 * 60 * 60 * 1000

// Hallen-Details (Haftmittel-Regelung) ändern sich selten.
export const GYM_TTL_MS = 7 * 24 * 60 * 60 * 1000

// Hallensuche (`gs`): Namen/Orte ändern sich selten.
export const GYM_SEARCH_TTL_MS = 10 * 60 * 1000

// Pro Suche: höchstens so viele Vereine auflösen; Pause zwischen den Aufrufen,
// um die Drosselung der API (429) zu vermeiden.
export const MAX_CLUBS_PER_SEARCH = 8
export const CLUB_FETCH_INTERVAL_MS = 600

// Die API erlaubt nur wenige Anfragen pro Zeitfenster (sonst 429). Bei einer
// Drosselung wird mit wachsendem Abstand erneut versucht.
export const THROTTLE_RETRIES = 3
export const THROTTLE_BACKOFF_MS = 1500

// Kleine Pause zwischen aufeinanderfolgenden API-Aufrufen, damit keine
// Anfrage-Bursts entstehen (die API drosselt sonst schnell).
export const REQUEST_GAP_MS = 500

// Live-Ticker: Live-Spiele der API tragen gToken/gAppid. Die Ticker-Daten
// kommen CORS-freigegeben (access-control-allow-origin: *) von if_ticker_data.php.
export const TICKER_DATA_BASE = 'https://spo.handball4all.de/service/if_ticker_data.php'

// Offizielle Ticker-Seite (Dojo-App) zum Verlinken/Öffnen in neuem Tab. Direkt die
// Zielseite verwenden: `ticker.html` ist nur eine Demo-Hülle, die per JS auf
// `ticker.php` weiterleitet (dort 302 → `ticker/index.html`). Der Umweg ist
// unzuverlässig; `ticker.php?token=` landet am Ende genau hier.
export const TICKER_PAGE_BASE = 'https://spo.handball4all.de/service/ticker/index.html'

// Der offizielle Ticker fragt selbst alle 15 s nach neuen Nachrichten.
export const LIVE_POLL_MS = 15000

// Übersicht aller laufenden Spiele (Live-Tab der Startseite): kurz cachen und
// aktualisieren, solange der Tab sichtbar ist. Nicht zu häufig pollen – die
// `po`-Übersicht ist schwer und die API drosselt schnell.
export const LIVE_LIST_POLL_MS = 30000
export const LIVE_LIST_TTL_MS = 20000

// Basis-Link zu den öffentlichen Spielberichten (PDF). Die URL erlaubt kein
// CORS, deshalb wird der Bericht im Browser über einen Textdienst geladen.
export const REPORT_BASE = 'https://spo.handball4all.de/misc/sboPublicReports.php?sGID='

// CORS-fähiger Dienst, der das PDF in Text umwandelt (r.jina.ai/<url>).
export const REPORT_PROXY_BASE = 'https://r.jina.ai/'

// Liga-/Team-Statistik (Tore + Strafen): aggregiert alle Berichte einer Liga.
// Ergebnis wird signaturbasiert (Anzahl beendeter Spiele) zwischengespeichert.
export const LEAGUE_STATS_TTL_MS = 7 * 24 * 60 * 60 * 1000
// Zusätzliche Pause zwischen den Berichtsaufrufen (der Textdienst drosselt).
export const LEAGUE_STATS_GAP_MS = 400

// Wochenplan (Spielwoche): `po&do=`-Aufrufe (landesweit + Region) liefern alle
// Spiele einer Woche. Kurz cachen, weil Scores/Live sich ändern.
export const SCHEDULE_TTL_MS = 5 * 60 * 1000

export const HELP_SECTIONS = [
  {
    title: 'Ligen & Spiele',
    items: [
      'Bezirk wählen (Standard: Schwarzwald-Rhein) und Liga suchen/öffnen.',
      'Tabelle mit Formkurve, letzte und kommende Spiele je Liga.',
      'Team antippen: kompletter Spielplan des Teams (Heim/Auswärts) und Kalender-Export (.ics).',
      'Bundesliga-Ligen sind in der Auswahl mit „Bundesliga“ markiert.',
    ],
  },
  {
    title: 'Live & Woche',
    items: [
      'Live: laufende Spiele mit Live-Ticker.',
      'Woche: alle Spiele deiner Favoriten-Vereine pro Woche (Mo-So), Wochenwechsel per Pfeilen.',
    ],
  },
  {
    title: 'Berichte & Statistik',
    items: [
      'Beendete Spiele: Spielbericht (PDF) sowie Statistik und Verlauf.',
      'Liga- und Team-Statistik: Torschützen und Strafen (Tore, 7m, Karten).',
      'Spieler-Suche: findet Spieler aus bereits geladenen Statistiken.',
    ],
  },
  {
    title: 'Hallen & Favoriten',
    items: [
      'Halle antippen: Hallen-Spielplan; Hallensuche im Suchfeld. Haftmittel-Hinweis, sofern bekannt.',
      'Sterne vergeben für Ligen, Vereine und Teams - sie landen unter „Favoriten“ (sortierbar).',
      '„Tabelle“/Navigation springt direkt zur Liga eines Spiels.',
    ],
  },
  {
    title: 'Anzeige & Teilen',
    items: [
      'Dark-/Light-Design umschalten, Ansicht aktualisieren.',
      '„Stand: …“ zeigt die Aktualität (bei Bundesliga-Ligen neben der Tabelle).',
      'Teilen/Deep-Link: Liga-Links lassen sich direkt öffnen.',
    ],
  },
]

export const HELP_GUIDE = [
  'Bezirk oben wählen, dann in der Suche Liga, Verein, Mannschaft, Spieler oder Halle finden.',
  'Liga öffnen: Tabelle, Form und Spiele ansehen. Teamname antippen für den Team-Spielplan (inkl. Kalender-Export).',
  'Mit dem Stern Ligen/Vereine/Teams merken und im Favoriten-Tab wiederfinden.',
  '„Live“ zeigt alle laufenden Partien, „Woche“ die Spielwoche deiner Favoriten.',
  'Bei beendeten Spielen „Statistik“/„Verlauf“ oder „PDF“ öffnen; bei laufenden Spielen den Live-Ticker.',
]
