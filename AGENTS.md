# AGENTS.md

## What this is

Mobile-first German web app for BWHV (org `216`) with a Bezirk selector (default Schwarzwald-Rhein, `246`). No backend — browser calls the public handball4all JSON API directly. Spielberichte come via `r.jina.ai` (CORS-friendly text). **HSG Ettlingen** is highlighted everywhere.

## Commands

- `npm run dev` — Vite dev server (exposed on LAN)
- `npm run build` — production build to `dist/` (`vite build`)
- `npm run preview` — preview build
- `npm run qr` — print QR for optional URL (`npm run qr -- "<url>"` / `APP_URL`), otherwise LAN; write `misc/app-qr.png` (gitignored)
- Tests: `npx vitest run` (Vitest + RTL). Setup in `src/test/setup.js`, fixtures in `src/test/fixtures*.js`.

Git: Do not push without approval!

Do not use "grep" or "tail" or "head" or "awk" or any other bash commands, use the equivalent PowerShell or Windows commands.

**PowerShell**: use `;` not `&&`. `grep`/`tail` may be unavailable — use `Select-String`/`Get-Content | Select-Object -Last/ -First`. Verify via dev/UI and `npm run build`; `npx vitest run` for UI tests.

## Stack

React 19 + Vite 8 (`base: './'`), Tailwind CSS v4 via `@tailwindcss/vite` (no
`tailwind.config`; theme lives in `src/index.css`). Plain JS/JSX (no TypeScript). State
is local React state + a tiny cache; no router (screens via state, league in URL `?cl=`, Bezirk in `?bz=`).

## Structure

- `src/config.js` — `API_BASE`, `ORG`, `DEFAULT_BEZIRK`/`BEZIRKE`, cache TTLs (+ `LEAGUE_STATS_*`), `REPORT_BASE`/`REPORT_PROXY_BASE`, zeitliche Statuslogik
- `src/api/h4a.js` — all HTTP + normalization + cache + age/section grouping
- `src/api/reports.js` — Spielberichte: Text über Jina holen + parsen (Meta, Spielerstatistik, Spielverlauf)
- `src/api/reportStore.js` — dauerhafter IndexedDB-Cache für Spielberichte (geparst + Rohtext, Parser-Version, localStorage-Migration)
- `src/api/leagueStats.js` — Liga-/Team-Statistik: Berichte laden + Tore/Strafen aggregieren (`fetchLeagueStats`, `aggregateScorers`, `aggregatePenalties`, `filterPlayersByTeam`)
- `src/api/live.js` — Live-Ticker: `if_ticker_data.php` abfragen + normalisieren
- `src/hooks/useAsync.js` — generic async loader (`{status,data,error,reload}`)
- `src/hooks/useReports.js` — Vorladen/Parsen der Berichte (Queue, Fortschritt, `ensure`)
- `src/hooks/useLive.js` — Live-Ticker laden + alle 15 s aktualisieren (nur bei sichtbarem Tab)
- `src/hooks/useLiveGames.js` — laufende Spiele laden + alle 30 s aktualisieren (Live-Tab, nur bei sichtbarem Tab)
- `src/hooks/useScheduleWeek.js` — Wochenspiele (`fetchScheduleByDate`) + Wochen-Navigation (Spielwoche-Tab)
- `src/hooks/useLeagueStats.js` — Tore/Strafen einer Liga oder eines Teams (nur bei sichtbarem Screen)
- `src/hooks/useGymResin.js` — Haftmittel-Regel (`wax`) einer Halle laden (Cache/Queue)
- `src/utils/format.js` — date helpers (`parseGameDate`, `startOfDaysAgo`, …)
- `src/utils/bezirk.js` — Bezirk aus URL/localStorage lesen, speichern und Label auflösen
- `src/utils/spieltag.js` — Wochen-Auswahl + Gruppierung (`weekOf`, `gamesInRange`, `groupByDay`, `dayLabel`, `weekLabel`)
- `src/utils/teams.js` — favorite matching (`isFavoriteTeam`, `normalizeTeamName`, `isSubsequence`)
- `src/utils/teamSchedule.js` — Spielplan eines Teams aus den Liga-Spielen filtern (`scheduleForTeam`, `teamMatches`)
- `src/utils/ics.js` — Team-Spielplan als iCalendar (`.ics`) erzeugen (`buildTeamCalendarIcs`, `teamCalendarFilename`)
- `src/utils/download.js` — Datei-Download über Blob und `<a download>`
- `src/utils/resin.js` — Haftmittel-Regel (`wax`) klassifizieren (`resinStatus`)
- `src/components/` — Header, LeagueList, LeagueDetail, StandingsTable, TeamScheduleScreen, MatchList/MatchCard, StateMessage, LiveGamesView, SpielwocheView, LiveScreen, PlayerStats, ReportHeader/ReportStatsScreen/ReportTimelineScreen, LeagueStatsScreen, ResinBadge
- `src/App.jsx` — wiring: screen state, URL `?cl=` + `?bz=`, theme state, data loading, Bericht-Navigation
- `scripts/qr.mjs` — QR code generator (optional URL via Argument/`APP_URL`, Ausgabe `misc/app-qr.png`)
- `.github/workflows/deploy.yml` — GitHub Pages deploy
- `misc/` — reference screenshots (7meter design)

## Data / API (handball4all)

Base: `https://spo.handball4all.de/service/if_g_json.php`, response is an array; use `data[0]`.

- `cmd=po&og=<org>` → statewide leagues (`content.classes`), incl. `gClassLevelName`, `gClassGender`, `gClassAGsDesc`
- `cmd=po&og=<org>&o=<region>` → regional leagues
- `cmd=po&do=YYYY-MM-DD&og=216` → week schedule (statewide), grouped by `content.classes[]` with `games[]`
- `cmd=po&do=YYYY-MM-DD&o=<region>&og=216` → week schedule for the region (disjoint from statewide – both needed)
- `cmd=ps&og=<org>&cl=<league>&ca=1` → standings (`content.score`) + games (`content.futureGames.games`)
- `cmd=cs&og=<org>&cs=<text>` → club search (`searchResult.list`, `{id,lname}`, max 50)
- `cmd=pcu&og=<org>&c=<clubId>` → club page (`content.classes[].games`, grouped by league; je Liga die Partien des **aktuellen Spieltags**)
- `cmd=gi&og=<org>&g=<gymId>` → Hallen-Details (`gymnasiumInfo.wax` = Haftmittel-Regelung, dazu Name/Ort). CORS offen; Spiele verweisen über `gGymnasiumID` auf die Halle.
- `cmd=gs&og=<org>&gs=<text>` → Hallensuche (`searchResult.list`, `{id,lname,postal,town,no}`, max 50)
- `cmd=pgy&og=<org>&g=<gymId>&do=<dateIso>` → Hallen-Spielplan einer Woche (`content.gList[].games` je Liga-Gruppe; `head.name` = Halle, `menu.dt.list` = Wochen). Liga dort nur als Kurzname (`gClassSname`, `gClassLname` leer); der Langname wird in der UI über die geladene Liga-Liste aufgelöst.

`fetchBwhvLeagues` merges statewide + selected Bezirk (`DEFAULT_BEZIRK` 246; Bezirke aus
`BEZIRKE`: 221, 226, 231, 236, 241, 246, 251, 256), drops leagues without a section
(`sectionOf`: Inklusion/Sonstige excluded), and sorts by section → age → level → name.
`fetchClassList` ergänzt `region` (`''` = landesweit).
Standings rows include `pointsPlus`/`pointsMinus` (shown as `plus:minus`). Games have
**names only** (no team ids) plus `gHomePoints`/`gGuestPoints`. `normalizeLeague` splits
into `live`, `played` (done, newest first) and `upcoming`. `teamNameMap` ordnet die
Kurznamen der Spiele den Langnamen der Tabelle zu (`Kurzname → Langname`, JSON-taugliches
Objekt; Basis für Form und Team-Spielplan). Spiele tragen `dateObj` als
**Zeitstempel (Zahl)**, damit er die JSON-Zwischenspeicherung übersteht (sonst `Date` →
String → `getTime`-Crash). Spiele enthalten die Halle (`gymId`, `venue`, `street`, `postal`,
`town` aus `gGymnasium*`); `MatchCard` zeigt die vollständige Adresse als Google-Maps-Link
(Navigation). Cache prefix `h4a:cache:v8`;
theme persisted under `h4a:theme`. All UI text is German.

### Live-Ticker
Live-Spiele tragen in der API `live: true` sowie `gToken`/`gAppid`; die Antwort enthält
`head.live` als Poll-Intervall in Sekunden (> 0 solange live). `normalizeGame` legt
`live`, `token`, `appid` offen. Die Ticker-Daten kommen **CORS-freigegeben**
(`access-control-allow-origin: *`) per POST mit leerem Body:

`https://spo.handball4all.de/service/if_ticker_data.php?token=<gToken>&cmd=<cmd>`

- `cmd=getGameInfo` → Envelope (`status` 0 = ok, 3 = keine Daten) **plus** Spielobjekt:
  `class_lname`, `home_lname`, `guest_lname`, `datetime` (`YYYY-MM-DD HH:mm:ss`),
  `gym_name`/`gym_town`, `report.refereeA/B`, `status`/`status_description`.
- `cmd=getAllGameInfo` → `team_home`/`team_guest.team_members[]` (`player_no`, `prename`, `name`).
- `cmd=getAllTickerMessages` → **Array**; je Eintrag `game_time` (Sekunden), `message`
  (deutscher Text), `home_score`, `guest_score`.

Offizielle Seite: **direkt** `ticker/index.html?token=` verlinken (Dojo-App, kein
`X-Frame-Options`). `ticker.html?token=&appid=` ist nur eine Demo-Hülle, die per JS
`document.location.replace("ticker.php?"+search)` macht; `ticker.php` → 302
`ticker/index.html?token=`. Der Umweg ist unzuverlässig (leere Query → `?token=`), daher
`TICKER_PAGE_BASE` = `ticker/index.html`. Der offizielle Ticker pollt selbst alle 15 s (max. 10×).

## Conventions

- Use **semantic tokens** (`bg-surface`, `text-ink`, `text-muted`, `border-line`,
  `text-accent`, `bg-favbg` …) defined in `src/index.css`; don't hardcode slate/white.
  Light + dark (navy) switch automatically via `data-theme` on `<html>`.
- Favor `tabular-nums`; sections use `max-w-3xl mx-auto px-4`.
- Comments in German, sparse. Don't add comments unless they earn their place.
- Reuse `useAsync`; keep API/normalization in `api/h4a.js`, not components.
- Favorite-team highlight is the amber token (`--fav-*`) across table and cards.
- Fonts: Space Grotesk (headings), Hanken Grotesk (body). Design oriented on 7meter.app (not 1:1).

## Current state / decisions

- Screens: **LeagueList** (Tabs **Auswahl** / **Live** / **Spielwoche** / **Favoriten**; Auswahl = landesweit +
  gewählter Bezirk, Standard 246, Selector nur im Auswahl-Tab; gruppiert nach Männer / Männliche
  Jugenden / Frauen / Weibliche Jugenden / Gemischte Jugenden / Minis, durchsuchbar, alle Sektionen
  zugeklappt) → **LeagueDetail** (eine Seite: Letzte Spiele,
  Tabelle, Kommende Spiele). Letzte Spiele **absteigend** (neueste oben), initial nur die
  letzten 7 Tage, Rest per „Alle anzeigen". Tabelle mit `plus:minus`-Punkten und **Form** (letzte 5, S/U/N).
- **Team-Spielplan**: Klick auf einen Teamnamen in der Tabelle öffnet `TeamScheduleScreen`
  (Header: Teamname, Zurück zur Liga) mit „Kommende Spiele" (live + upcoming) und „Ergebnisse".
  `scheduleForTeam` filtert die Spiele der aktuellen Liga über `teamNameMap` (Spiele nutzen
  Kurznamen, die Tabelle Langnamen), dedupliziert per `gID` und sortiert. Kein zusätzlicher
  API-Call; der Screen kann von dort Bericht/Live-Ticker öffnen und kehrt dorthin zurück.
  Button „Team-Statistik" öffnet den Statistik-Screen (`teamStatsNav`) mit Teamname +
  Wappen im Header; die Tabs Tore/Strafen liegen im Screen. Zurück führt zum Team-Spielplan.
  Button „Kalender exportieren" lädt den Spielplan als `.ics` (`utils/ics.js`) für den
  einmaligen Import auf iPhone/Android herunter (`utils/download.js`). Enthalten sind alle
  Spiele (live/kommend/vergangen) **ohne Ergebnisse**, je 90 Minuten, mit Ort, Liga und
  Heim-/Gastteam; Zeitzone `Europe/Berlin` inklusive `VTIMEZONE`. Der Event-Titel trägt das
  Liga-Kürzel voran (`[mb-BL-SR] Heim – Gast`), sofern die Liga eines hat.
- **Haftmittel**: `normalizeGame` legt `gymId` offen. `useGymResin` lädt `gymnasiumInfo.wax`
  lazy über `cmd=gi`, cached unter `gym:<org>:<id>` (`GYM_TTL_MS`, 7 Tage) und reiht Anfragen
  nacheinander mit `REQUEST_GAP_MS` ein. `resinStatus` klassifiziert den Freitext heuristisch:
  `allowed` / `limited` (Auflagen, Ausnahmen, Alters-/Ligabeschränkungen) / `forbidden`;
  unklare oder fehlende Regeln ergeben **kein** Icon. `ResinBadge` zeichnet nur die
  Tropfen-Outline in 16 px (grün/amber/rot, ohne Innensymbol); er sitzt in der oberen Zeile
  von `MatchCard` und neben dem Spielort im `ReportHeader`. Hover/Fokus zeigt einen Tooltip
  mit Status und Originaltext.
- **Favoriten** (Ligen, Vereine, Mannschaften) **pro Gerät** in `localStorage` unter
  `h4a:favorites:v1` — kein Backend/Login, nicht geräteübergreifend. `src/utils/favorites.js`
  (pure: `load/save/toggle` + `isLeagueFavorite`/`isClubFavorite`/`isTeamFavorite`/
  `favoriteTeamNames`), `src/hooks/useFavorites.js` (State, Persistenz, Cross-Tab via
  `storage`-Event). Stern-Toggle (`FavoriteStar`) an Liga-Zeilen, Verein-/Team-Treffern und für
  die aktuelle Liga im Header. Favoriten-Tab (`FavoritesView`) listet Ligen / Vereine (aufklappbar
  → lädt `fetchClubTeams` lazy) / Mannschaften. Eine Mannschaft ist über **Name + Liga**
  identifiziert (derselbe Name, z. B. „HSG Ettlingen", kommt in vielen Ligen vor –
  ohne die Liga würden alle diese Zeilen einen Stern bekommen). Hervorhebung in Tabelle/Spielen über
  `favoriteTeamNames` (Teamnamen **und** Vereinsnamen). `isFavoriteTeam` (`utils/teams.js`) matcht erst
  per Teilstring, sonst per normalisiertem Teilsequenz-Abgleich in beide Richtungen (Kurzname im Spiel
  vs. Langname im Favoriten, z. B. „SG PF/Eutingen" ↔ „SG Pforzheim/Eutingen"); Team-Nummern
  („… 2") werden getrennt verglichen, ein Vereinsfavorit **ohne** Nummer deckt alle Mannschaften ab.
  `normalizeTeamName`/`isSubsequence` liegen dort und werden auch von `api/h4a.js` (Vereins-/
  Mannschaftszuordnung) genutzt. Kein Standard-Favorit (leerer Start), kein Export.
  Favoriten speichern zusätzlich `region` (leer = landesweit) und Sortiermetadaten (`sname`,
  `section`, `ageGroup`, `leagueLevel`); alte Einträge ohne `region` werden beim Laden auf
  `DEFAULT_BEZIRK` (`246`) migriert. Damit bleiben Favoriten aus allen Bezirken in der Spielwoche
  sichtbar und Vereins-Mannschaften auch ohne geladene Liga-Liste stabil sortiert.
- Deep-Link einer Liga via `?cl=<id>`, Bezirk in `?bz=<id>` (Default 246, lokal gespeichert);
  Zurück-Button im Header.
- **Spielberichte** (Statistik + Verlauf als eigene Screens): Die PDF-URL
  (`REPORT_BASE`, `sGID`) setzt **kein CORS** → im Browser nicht direkt ladbar. Der Text kommt
  über **r.jina.ai** (`REPORT_PROXY_BASE + REPORT_BASE + sGID`, CORS-frei, ~2,5 s) mit Header
  **`X-Return-Format: text`** – dadurch hat jede PDF-Zeile eine eigene Textzeile (im Default-
  Markdown sind die Spalten verschoben). `api/reports.js`:
  - Meta aus „Übersicht Spieldaten" (Spielklasse, Nr., Datum/Zeit, Ort, Heim–Gast, Endstand, Sieger).
  - **Mannschaftsliste** → Spieler je Team (Nr., Name, Tore, `7m/ Tore` wie `2/1` =
    **Versuche/verwandelte**, zweite Zahl). Nur Zeilen mit
    **Zahl in der Nr.-Spalte** sind Spieler, Buchstaben (A–E) sind Trainer/Betreuer (werden übersprungen).
  - **Spielverlauf** (`hh:mm:ss  mm:ss  [Stand]  Aktion`) → Events: `Tor durch` / `7m-Tor durch` /
    `7m, KEIN Tor durch`; `Auszeit …`; Karten `Verwarnung für` (gelb), `2-min Strafe für` (»2«-Karte),
    `Disqualifikation für` (rot), `Disqualifikation mit Bericht für` (blau). Karten werden über
    Team-Kürzel + Nr./Name den Spielern der Mannschaftsliste zugeordnet (Offizielle ohne Nr. fallen weg).
  - **40. Tor**: `milestones` markiert je Mannschaft den Spieler des 40. Tores (nicht des
    Spiels insgesamt; `teamGoalRank` je Seite). Hervorhebung in Statistik + Verlauf. Meist leer.
  Die Team-Summen der Mannschaftsliste entsprechen dem Endstand. `ReportCards.jsx` rendert die Karten
  (gelb/rot/blau als farbige Rechtecke, 2 Min als invertierte Karte mit »2'«). Die **3. Hinausstellung**
  ist automatisch rot (der Bericht loggt dann zusätzlich eine Disqualifikation zur selben Zeit →
  `applyCardRules` fasst beide zu einer roten Karte zusammen). Spielverlauf wird **umgekehrt** gezeigt
  (Spielende oben, Spielanfang unten). `useReports` lädt die sichtbaren
  „Letzten Spiele" (7 Tage) im Hintergrund sequenziell vor; Berichte liegen dauerhaft in
  IndexedDB (`h4a-reports`: parsed + Rohtext + Parser-Version, kein TTL), `ensure(sGID)`
  lädt on demand. Buttons **Statistik**/**Verlauf** (+ PDF) an `MatchCard`; Screens via `App`-State
  `reportNav`, Header-Zurück zur Liga.
- **Liga-/Team-Statistik (Tore + Strafen)**: `api/leagueStats.js` →
  `fetchLeagueStats(org, league, {onProgress, force, teamName})` zieht `fetchLeague` (gecacht).
  Ohne `teamName` werden alle `played`-Spiele mit `reportId` geladen, mit `teamName` nur die
  Spiele des Teams über `scheduleForTeam`/`teamMatches`. Berichte kommen **sequenziell** über
  `getReport`; Cache-Treffer aus IndexedDB überspringen die `LEAGUE_STATS_GAP_MS`-Pause. `aggregateScorers` summiert
  je Spieler Tore, 7m-Treffer, Spiele und Karten; nur Spieler mit `goals>0`, sortiert Tore↓ /
  Feld↓ / Name. `aggregatePenalties` zählt Gelb/2 Min/Rot/Blau, nur Spieler mit mindestens einer
  Karte, sortiert Gesamt↓ / 2 Min↓ / Rot↓ / Gelb↓ / Name. Direkte rote Karten zählen in
  Rot und Gesamt doppelt; indirekte rote Karten (3. Zeitstrafe) einfach. Spieler werden je Team **nur
  nach Name** zusammengefasst (Rückennummern wechseln zwischen Spielen), angezeigt wird die
  häufigste Nummer. 7m-Treffer aus der Spalte „7m/ Tore" = **Versuche/verwandelte** → zweite
  Zahl. `filterPlayersByTeam` entfernt bei Team-Statistik die Gegner.
  Nur **vollständige** Durchläufe (keine fehlgeschlagenen Berichte) werden gecacht:
  `h4a:leaguestats:v4:${org}:${league}` bzw. `...:team:${normalizedTeam}` mit Signatur =
  sGID-Liste, TTL `LEAGUE_STATS_TTL_MS`. Berichte sind unveränderlich und werden dauerhaft in
  IndexedDB gespeichert (kein TTL); `REPORT_PARSER_VERSION` erlaubt Reparse aus dem Rohtext.
  Screen `LeagueStatsScreen` (App-States `statsNav`/`teamStatsNav` = `scorers`/`penalties`;
  erreichbar über „Liga-Statistik" in `LeagueDetail` bzw. „Team-Statistik" in
  `TeamScheduleScreen`) zeigt Tabs **Tore / Strafen**, Fortschrittsbalken und die jeweilige
  Tabelle (Tore: Rang/Nr./Spieler/Team/Sp/Tore/T-Sp/Feld/7m; Strafen: Rang/Nr./Spieler/Team/Sp/
  Ges./2 Min/Rot/Gelb/Blau). In der Team-Statistik entfällt die Team-Spalte;
  `totalGames`/`withReport` und „Basis x/y Spiele" sind teambezogen. Favoriten-Team wird nur in
  der Liga-Ansicht hervorgehoben. `useLeagueStats` lädt nur bei sichtbarem Screen und verwirft
  laufende Ergebnisse beim Verlassen (kein Polling).
- **Hallen-Spielplan**: alle Spiele einer Halle in einer Kalenderwoche (`GymScheduleScreen`,
  App-State `gymNav = { gymId, name, weekStart }`). `fetchGymSchedule` ruft `cmd=pgy` mit `do`
  auf, normalisiert `content.gList[].games` (Liga-Kurzname aus `gClassSname`) und
  liefert `{ gym, games, weeks }`; den vollständigen Liga-Namen setzt `GymScheduleScreen`
  aus der von `App` übergebenen Liga-Liste (`leagues`), sonst bleibt der Kurzname.
  Cache `gymschedule:${org}:${id}:${iso}` (`SCHEDULE_TTL_MS`).
  `useGymSchedule` (Mount pro Halle via `key`) lädt die Startwoche (`initialWeekStart`) und
  blättert ±7 Tage. Erreichbar über die **Hallensuche im zentralen Suchfeld** (`searchGyms` →
  `cmd=gs`, Cache `gymsearch:…`, `GYM_SEARCH_TTL_MS`; eigene Gruppe „Hallen") und über ein
  **Hallen-Icon neben dem Spielort** in `MatchCard`. Beim Öffnen wird die Woche des Spiels
  verwendet; Bericht/Live öffnen sich darüber und kehren per Zurück zur Halle zurück.
- **Live-Tab** (Startseite): listet alle laufenden Spiele landesweit + gewählten Bezirk.
  `fetchLiveGames(org, bezirk)` zieht die `po`-Übersichten beider Bereiche, sammelt Spiele mit
  `live === true` (inkl. Liga-Info), dedupliziert per `gID` und sortiert (Sektion → Alter → Level
  → Liga → Zeit). `useLiveGames` lädt + aktualisiert alle 30 s (`LIVE_LIST_POLL_MS`, Cache-TTL
  `LIVE_LIST_TTL_MS`), nur solange der Tab sichtbar ist. `LiveGamesView` zeigt Anzahl +
  `MatchCard` je Spiel (Karte zeigt den Liga-Namen); Tabs zeigen die Live-Anzahl als Badge.
  `head.live` der API ist **immer 0** – die Anzahl kommt aus `game.live`.
- **Live-Ticker**: Ein Live-Spiel (`game.live && game.token`) zeigt an der `MatchCard` einen
  roten **Live-Ticker**-Button → `LiveScreen` (App-State `liveNav`). `useLive(token)` lädt den
  Snapshot und aktualisiert ihn alle 15 s (`LIVE_POLL_MS`). `api/live.js` klassifiziert die
  Nachrichten per Präfix (`classifyMessage`: Tor / 7m / 7m-Wurf / Verwarnung / 2-min / Disq. /
  Auszeit / Spielstand / Spielzeit). Kopf: Liga, LIVE-Badge, Teams, Stand + Spielzeit (aus der
  letzten Aktion); Liste **neueste Aktion oben**; Karten via `CardMark`; „Spielstand"- und
  Uhr-Meldungen („Spielzeit gestoppt/gestartet", `kind: 'clock'`) werden ausgeblendet.
  Die Roh­nachrichten nennen die Teams „Heimmannschaft"/„Gastmannschaft". `classifyMessage` erkennt den Typ, `buildActions`
  formatiert die Anzeige einheitlich und baut dabei **Spielerstatistik** auf: `formatMessage` →
  „<Aktion> für <Heim|Gast> durch die Nummer <nr> <Name>" (Aktionen: `Tor`, `7m Tor`, `Verwarnung`,
  `2-min Strafe`, `Disqualifikation`, `Disqualifikation mit Bericht`; `Auszeit für Heim/Gast`;
  `7m-Wurf für Gast: Kein Treffer`). Nummer via `/Nummer\s+(\d+)/`, Seite aus „Heim-/Gastmannschaft".
  **Achtung**: Karten nennen die Nummer **vor** dem Team („… für die Nummer 7 der Heimmannschaft"),
  verworfene 7m haben **keine** Nummer. `buildActions` zählt Tore (goal + 7m-Tor) je Spieler,
  7m-Tore, Karten und markiert das 40. Tor je Mannschaft (`milestones`, `isMilestone` /
  `milestoneRank` an der Aktion); Team-Tore = Summe. Der **Ticker** hebt beide Aktionen mit
  „40. Tor“ hervor. `resolvePlayerNames` entfällt (steckt jetzt in `buildActions`). Der
  Live-Screen hat zwei Tabs **Ticker** / **Aufstellung**: `Lineup` zeigt je Team dieselbe
  Statistik-Tabelle wie der Spielbericht über die gemeinsame Komponente `PlayerStats.jsx`
  (`TeamStats`, inkl. `milestoneFor`; auch von `ReportStatsScreen` genutzt), Spieler aus
  `teams.home/away.players`. `normalizeTeam` filtert
  Offizielle (Buchstaben als `player_no`) heraus und sortiert nach Nummer.
- **Spielwoche** (Startseiten-Tab): alle Spiele der Favoriten-Vereine einer Kalenderwoche
  (Mo–So, `SpielwocheView`), je Verein **und Tag** auf-/zuklappbar (gleicher Header mit Chevrons).
  Wochen-Navigation per Pfeilen und Dropdown (Optionen aus `menu.dt.list` der API, `weeks` im Hook).
  `fetchScheduleByDate(org, regions, dateIso)` lädt `cmd=po&do=<dateIso>` **landesweit und** mit
  `o=<region>` für **jeden Bezirk, in dem Favoriten liegen**, nacheinander (`REQUEST_GAP_MS`) und
  führt alle Listen per `gID` zusammen – die Antworten sind disjunkt (landesweite Ligen fehlen in
  den Regional-Antworten und umgekehrt; nur zusammen ergibt sich z. B. der komplette Vereinsspieltag).
  `regions` ist eine Liste (sortiert, dedupliziert); der Cache-Key ist
  `week:${org}:${regions.join('+') || 'all'}:${dateIso}`. `useScheduleWeek` hält den Montag
  (`weekStart`), blättert ±7 Tage und lädt nur bei sichtbarem Spielwoche-Tab. Cache
  `SCHEDULE_TTL_MS` 5 min.
- Suche im LeagueList filtert Ligen, Vereine **und** Mannschaften (search-as-you-type; Vereine
  mit `id`=ClubID, Teams mit Liga-Label). Mannschaften kommen über die API-Suche:
  `cmd=cs&cs=<text>` (Vereinssuche, bis 50 Treffer mit `id`=ClubID) → je Verein
  `cmd=pcu&c=<clubId>` (alle Spiele nach Liga gruppiert) → daraus die eigenen Mannschaften
  (Abgleich des Kurznamens aus den Spielen mit dem Vereinsnamen via `isSubsequence`).
  **Merkregel**: der Suchtext steht im Parameter, der wie der Befehl heißt (`cs=<text>`).
  `searchTeams` in `api/h4a.js`; max. `MAX_CLUBS_PER_SEARCH` Vereine je Suche, ~0,6 s Pause,
  Vereine 10 min / Vereinsteams 24 h gecacht. `fetchClubTeams` ist exportiert (für Favoriten).
  `cs`/`gs` ignorieren `o`; Vereins- und Mannschaftstreffer werden daher lokal auf Ligen des
  gewählten Bezirks plus landesweite Ligen nachgefiltert (max. `MAX_CLUBS_PER_SEARCH` Vereine,
  Unknown-Leagues fallen raus; Hallen bleiben unabhängig).
  **Rate-Limit**: die API drosselt sehr schnell (429/401 oder Body
  `{ "error": "Too many requests" }`). Deshalb wiederholt `getJson` gedrosselte Aufrufe
  automatisch mit Backoff (`THROTTLE_RETRIES`/`THROTTLE_BACKOFF_MS`); erst danach bricht die
  Suche ab („drosselt gerade … bitte warten"). Gegen Drosselung zusätzlich: Polling nur bei
  sichtbarem Tab (Tab-Kontext), `fetchLiveGames` ruft die beiden `po`-Übersichten **nacheinander**
  mit `REQUEST_GAP_MS`-Pause auf (kein Burst), und `fetchLiveSnapshot` cacht Steckbrief/Kader
  (`baseCache`), sodass beim Polling nur noch `getAllTickerMessages` anfällt.
- **Auth (Supabase)**: E-Mail+Passwort statt KeyGate. `src/lib/supabaseClient.js`,
  `src/hooks/useAuth.js`, `src/components/AuthGate.jsx`, `src/components/AuthScreen.jsx`.
  Login, Registrierung mit E-Mail-Bestätigung, Passwort-Reset, Logout; kein anonymer Zugriff.
  Favoriten bleiben lokal pro Gerät. Redirect-URL via `appRedirectUrl()` (`src/utils/redirect.js`)
  aus `window.location` inkl. Unterpfad (z. B. `https://rssoft2.github.io/handball-ergebnisse-bwhv/`),
  optional per `VITE_SITE_URL` überschreibbar. Env: `VITE_SUPABASE_URL`,
  `VITE_SUPABASE_PUBLISHABLE_KEY`; `.env.local` gitignored, `.env.example` committed.
  `index.html` hat `noindex`.
- Dark/Light-Toggle im Header (`data-theme`, `h4a:theme`); flackerfreies Init-Script in `index.html`.
- PWA: `public/manifest.webmanifest` + Icons unter `public/icons/` (aus `misc/app-icon.png`
  generiert), iOS-Metas in `index.html`, Safe-Area in `index.css`. Kein Service Worker.
- Git: `main`, remote `origin` = `https://github.com/rssoft2/handball-ergebnisse-bwhv`.
- Hosting: **GitHub Pages** via Actions → https://rssoft2.github.io/handball-ergebnisse-bwhv/

