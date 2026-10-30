# Stats-Analyst UI — Design

**Date:** 2026-10-29
**Space:** stats-analyst

---

## Intent

A personal betting-research tool for visualizing SofaScore team statistics.
The primary workflow: search for a team → view their recent-match stats → optionally
add an opponent and compare them side by side to spot betting value in an upcoming fixture.

The app also reserves space for probability predictions (e.g., "probability Grêmio
gets >5 corners: 66.3%"), which will be wired up in the next phase.

---

## Goals

- Search any team (club or national team) by name
- View their last N matches with per-game stats and aggregates: corners, yellow cards,
  red cards, possession, shots, fouls, offsides
- Filter stats by venue (All / Home / Away) and recency (All / Last 10 / Last 5)
- From a team's page, add an opponent to get a side-by-side matchup view
- Reserve visually complete placeholder cards for event probability predictions
  on both the team page and the matchup view

## Non-Goals

- No authentication — personal tool
- No bet logging — that's bet-tracker's job
- Probability computation — phase 2; UI placeholder only now
- Historical data beyond SofaScore's API
- Tournament brackets or league tables

## Anti-Goals (would be a failure even if it technically works)

- Overloading the screen with every available SofaScore stat — show the six
  stats that matter for corners/cards betting, nothing else
- Slow search — any perceptible lag between typing and seeing team names kills the tool

---

## Backend (already built)

Flask app at `stats-analyst/backend/`, served on port 5000.

| Endpoint | Description |
|---|---|
| `GET /api/search?q=` | Search teams/entities by name |
| `GET /api/entity/:id/stats?limit=&tournament_id=` | Last N match stats for an entity |
| `GET /api/live` | Football matches currently in progress |
| `GET /api/upcoming?date=` | Upcoming matches for a date |
| `GET /api/tournament/:id/fixtures` | Fixtures for a tournament |

Stats available per match from SofaScore: corners, yellow cards, red cards,
possession (%), shots, shots on target, fouls, offsides.

---

## Frontend (to be built)

New React app at `stats-analyst/frontend/`.

**Stack:**
- React 18 + TypeScript + Vite
- TanStack Query v5 (all data fetching via hooks — no fetch in useEffect)
- CSS Modules + custom design tokens (no UI library)
- `VITE_API_BASE_URL` env var for the Flask backend URL — never hardcode `localhost:5000`
- All API calls through `src/api/client.ts`

---

## Screens

### 1. Search / Home (`/`)

The landing page. Center-aligned search input — prominent, debounced.
As the user types, a dropdown shows matching teams (name + country/type badge).
Clicking a result navigates to `/team/:id`.

Below the search, two small sections (when data is available):
- **Ao vivo** — live matches from `/api/live` (team names + current score + minute)
- **Hoje** — today's upcoming fixtures from `/api/upcoming`

Both sections are compact and secondary. The search is the hero.

Recent searches are persisted in `localStorage` (up to 5) and shown as chips
below the search input when the field is empty.

---

### 2. Team Page (`/team/:id`)

The primary research screen.

**Header:** team name + country. Back arrow to search.
**"+ Comparar" button:** opens an inline search overlay for the second team.
  On selection, navigates to `/matchup?a=:id&b=:id`.

**Filters (two segmented controls, side by side):**
- Recency: Todos / Últimas 10 / Últimas 5
- Venue: Todos / Casa / Fora

**KPI row (5 tiles):**
| Stat | Label |
|---|---|
| Avg corners | Cantos |
| Avg yellow cards | Cartões AM |
| Avg fouls | Faltas |
| Avg possession | Posse |
| Avg shots on target | Chutes |

Each tile: stat label top, value bottom (1 decimal place).
Tone: warm neutrals, accent color for the top stat in focus.

**Match history table:**
Columns: Data · Adversário · Resultado · Cantos · CA · CV · Posse · Chutes
One row per match, most recent first.
Result cell: W/D/L badge colored green/gray/red.

Each stat cell shows **both values** — team stat and opponent stat — visually
separated so they read quickly: `7 · 3` (team bold/accent, opponent muted).
The team value is always on the left.

**Previsões section (probability placeholder):**
Heading: "Previsões de eventos"
Three placeholder cards, each showing:
- Event label (e.g., ">5 cantos", ">2 cartões amarelos", "Ambas marcam")
- A lock icon + "Em breve" badge where the probability number will go
Cards are visually identical to the real prediction cards from phase 2;
the only difference is the locked state. Zero layout changes needed when phase 2 wires data.

---

### 3. Matchup View (`/matchup?a=:id&b=:id`)

Reached from the Team Page via "+ Comparar". Either team can also be changed inline.

**Header:** "Time A  vs  Time B" with team names. Each team name is a link
back to its own Team Page.

**Shared filter strip:** same Recency + Venue controls as Team Page, fixture-specific.
The **left team is always the home side**. "Casa" = left team's home games + right team's away games.
"Fora" = left team's away games + right team's home games. "Todos" = all games for both.
The filter label may surface this implicitly (e.g., a small "(casa)" tag under the left team name
in the KPI comparison) — builder's call on exact treatment.

**Side-by-side KPI comparison:**
Five rows (one per stat), three columns: Team A value · stat label (center) · Team B value.
Higher value highlighted in accent. Possession: lower is not "better" — no
win/lose highlight for that stat. Ties: both neutral.

**Match history:**
Two stacked tables (Team A above, Team B below), same format as Team Page.
Or tabbed if space is tight — builder's call.

**Previsões section (probability placeholder):**
Same placeholder cards as Team Page, but framed for the matchup context
(e.g., "Grêmio >5 cantos", "Total cantos >9.5"). Still locked/phase 2.

---

## Navigation Structure

```
/                    Search (landing)
/team/:id            Team Page
/matchup?a=:id&b=:id Matchup View
```

A top nav bar or sidebar is not needed — back arrows handle all navigation.
The search page is always reachable via the logo/home link in the header.

---

## Component Plan

| Component | Description |
|---|---|
| `SearchInput` | Debounced input + async results dropdown |
| `TeamHeader` | Name, country badge, back arrow, "+ Comparar" button |
| `PeriodFilter` | Recency × Venue segmented controls |
| `KpiRow` | 5 stat tiles |
| `MatchTable` | Date / Opponent / Result / stats columns |
| `PredictionCard` | Event + probability (locked phase 1, real phase 2) |
| `MatchupHeader` | "A vs B" with swap button and team links |
| `MatchupKpis` | Side-by-side stat comparison rows |

---

## Probability Card — Phase 2 contract

The `PredictionCard` component accepts:

```ts
interface PredictionCardProps {
  event: string          // ">5 cantos"
  probability?: number   // 0–1; undefined = locked/placeholder
  valueRating?: 'value' | 'no-value' | null
}
```

Phase 1: `probability` is always `undefined`.
Phase 2: API wires real values. No component changes needed.

---

## Constraints

- `VITE_API_BASE_URL` defaults to `http://localhost:5000` in `.env.local`
- All API calls through `src/api/client.ts`
- All data fetching through TanStack Query hooks in `src/hooks/`
- No hardcoded ports or URLs in component code
- CSS Modules only — no inline styles, no CSS-in-JS
- Design tokens in `src/styles/tokens.css`

---

## Builder Calls (decisions left to the implementer)

- Match history layout in matchup view: stacked vs tabbed (pick what fits the viewport)
- Exact token values and color palette (should feel like a dark-leaning analytics dashboard,
  not the warm `#fffbf0` of bet-tracker — these are different tools)
- Whether to show offsides in the KPI row or only in the match table
- Error and loading states per screen
