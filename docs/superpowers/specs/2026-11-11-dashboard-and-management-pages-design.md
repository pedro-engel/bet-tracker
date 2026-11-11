# Dashboard & Management Pages — Design

**Date:** 2026-11-11
**Status:** Awaiting approval

---

## Intent and Why

The bet-tracker app currently has one functional page (bet list) and a partially-built dashboard on a merged branch. The goal is to:

1. Complete the dashboard so it becomes the primary analytics view — quick read on profitability with filtering by time and entity.
2. Add four management pages (Championships, Tipsters, Bookmakers, Teams) so the user can maintain reference data without going to an OData endpoint, and can see bets linked to each entity.
3. Enforce referential integrity on delete so orphaned bets can't happen accidentally.

Inspiration: [bet-analytix.com](https://app.bet-analytix.com/bankrolls)

---

## Goals

- Dashboard shows overall profit (front and center), ROI, bet count, and progression for the active bankroll.
- Filtering by time (custom date range) and by entity (tipster, bookmaker, championship) with all widgets reacting to the active filters.
- Clicking a breakdown row applies that entity as a filter.
- Four management pages in the sidebar — each a table of records with edit/delete/create, a linked-bets count that navigates to the filtered bet list, and a delete guard.
- Backend before-DELETE handlers for Competitions, Tipsters, Bookmakers, Teams: if any bet references the entity, return an HTTP 422 with a clear message.

## Non-Goals

- Per-entity P&L detail pages (could be added later from the management pages).
- Bulk delete or import.
- Any changes to the bet creation / settlement flows.
- Mobile-optimised layout (existing breakpoints apply).

## Anti-Goals

- A delete that silently unlinks bets from the entity — that corrupts historical data.
- Re-implementing stats computation server-side — keep it client-side in `betStats.ts`.

---

## Constraints

- Custom CSS only — no UI library. Design tokens in `src/styles/tokens.css` (warm parchment theme: `--bg-base: #fffbf0`, `--accent: #b45309`).
- All API calls via `src/api/client.ts`, all data fetching via TanStack Query hooks in `src/hooks/`.
- Backend follows the layered architecture: `routes → handler → business-rules → repositories`.
- One error class per error, message string in `response-messages.ts`.
- React Router for page navigation — no page refresh.

---

## Parts the User Decided

### Dashboard layout
- Single combined control bar at the top (date range + entity filter chips in one row, above the KPI tiles).
- Period toggle (All/30D/7D) is replaced by a custom date range picker (from/to dates); defaults to last 30 days.
- Entity filter chips: Tipster, Bookmaker, Championship. Each opens a dropdown to pick one value; selected values show as `Label: Value ✕` chips. A "Clear all" resets all entity filters. Filters compound (AND).
- All KPIs, the profit chart, and all breakdown tables react to active filters.
- Clicking a row in a breakdown table sets that entity as a filter (e.g. clicking "Brasileirão" sets Championship = Brasileirão).
- New **bookmaker breakdown** table added (fifth table alongside the existing championship / tipster / market / bet-type tables — arranged 3×2 or 2×3 grid).

### Management page layout
- Option A: table with inline row actions.
- Each page: full-width table, "+ New" button top-right, columns described per entity below.
- "Edit" opens a modal form (same pattern as existing modals in the app).
- "Delete" button: **disabled and visually greyed** when the entity has linked bets. Tooltip: "Cannot delete: N linked bets". When the entity has 0 bets, delete button is active (red-toned) and shows a confirmation before calling the API.
- The linked-bets count is a clickable link → navigates to `/` (ListBets) with that entity pre-applied as a filter (via URL query params).

### Sidebar structure (new links, after the current two)
```
▤  LIST BETS
+  NEW BET
◎  DASHBOARD          ← already on branch
─────── (divider) ─────────
🏆 CHAMPIONSHIPS
👤 TIPSTERS
🏦 BOOKMAKERS
⚽ TEAMS
```

### Referential integrity protection
- Backend only (HTTP 422 + clear message).
- Frontend shows the error message returned from the API — no special pre-fetch to check before attempting delete.
- Delete button already disabled in the UI when count > 0, so the backend guard is a safety net for direct API calls.

---

## Per-Entity Details

### Championships (`/championships`)
| Column | Notes |
|--------|-------|
| Name | editable |
| Sport | editable (free text) |
| Country | editable (free text) |
| Bets | count, clickable |
| Actions | Edit / Delete |

Create/edit form fields: Name (required), Sport, Country.

### Tipsters (`/tipsters`)
| Column | Notes |
|--------|-------|
| Name | editable |
| Bets | count, clickable |
| Actions | Edit / Delete |

Create/edit form fields: Name (required).

### Bookmakers (`/bookmakers`)
| Column | Notes |
|--------|-------|
| Name | editable |
| Bets | count, clickable |
| Actions | Edit / Delete |

Create/edit form fields: Name (required).

### Teams (`/teams`)
| Column | Notes |
|--------|-------|
| Name | editable |
| Actions | Edit / Delete (no bets count — Teams link via Matches, not directly to Bets) |

> Teams are not directly associated with Bets in the schema — they link through Matches → Selections. The "bets" count column is omitted for Teams; instead the column shows "N matches" (count of Matches where homeTeam or awayTeam = this team). Delete guard: **strict** — block deletion if *any* Match references the team, regardless of whether that match has bets.

Create/edit form fields: Name (required).

---

## Backend Tasks

### 1. Delete guards — four `before DELETE` handlers

All live in `srv/services/bet-tracker-service/routes/user-service.ts` (new hooks) following the existing pattern.

**Competitions (Championships):**
- New error class: `ErrorCompetitionHasLinkedBets` (HTTP 422)
- New message: `'Cannot delete competition: it has N linked bets'` in `response-messages.ts`
- Business rule: count **distinct Bets** whose selections reference this competition (via `selection.competition_ID = id` OR `selection.match.competition_ID = id`). Derived client-side from the in-memory bets array (same traversal as `betStats.ts` championship accumulation) — do not use a `Selections/$count` OData call, which cannot traverse the association. If count > 0, throw.
- Repository method: `CompetitionRepository.countLinkedBets(id)` (new file) — queries distinct `bet_ID` from Selections filtered by both paths.

**Tipsters:**
- New error class: `ErrorTipsterHasLinkedBets` (HTTP 422)
- New message: `'Cannot delete tipster: it has N linked bets'`
- Business rule: query `Bets` where `tipster_ID = id`; if count > 0, throw.
- Repository method: `TipsterRepository.countLinkedBets(id)` (new file)

**Bookmakers:**
- New error class: `ErrorBookmakerHasLinkedBets` (HTTP 422)
- New message: `'Cannot delete bookmaker: it has N linked bets'`
- Business rule: query `Bets` where `bookmaker_ID = id`; if count > 0, throw.
- Repository method: `BookmakerRepository.countLinkedBets(id)` (new file)

**Teams:**
- New error class: `ErrorTeamHasLinkedMatches` (HTTP 422)
- New message: `'Cannot delete team: it is used in N matches'`
- Business rule: query `Matches` where `homeTeam_ID = id OR awayTeam_ID = id`; if count > 0, throw.
- Repository method: `TeamRepository.countLinkedMatches(id)` (new file)

### 2. Bet-count queries for management page display

Frontend needs counts per entity to render the table and disable the delete button.

- **Tipsters / Bookmakers:** counts derived via OData `$count` (`Bets/$count?$filter=tipster_ID eq 'x'`). Fetched as a separate TanStack Query per entity and merged with the list in the page component.
- **Championships:** counts derived **client-side** from the already-fetched `allBets` array (same traversal used in `betStats.ts`): iterate bets → selections → collect distinct championship IDs → count per championship. No extra API call needed, and avoids the OData limitation where `Selections/$count` cannot traverse the nested `match.competition` association.
- **Teams:** `Matches/$count?$filter=homeTeam_ID eq 'x' or awayTeam_ID eq 'x'`. One count call per team (or fetched as a batch via a single expanded Matches query).

---

## Frontend Tasks

### 1. Dashboard enhancements

**`src/lib/betStats.ts`** — extend `computeDashboardStats`:
- Accept `dateFrom: string | null` and `dateTo: string | null` instead of `Period`.
- Add bookmaker dimension to breakdowns (mirrors tipster logic).
- Accept optional entity filter params: `tipsterFilter?: string`, `bookmakerFilter?: string`, `championshipFilter?: string`. Filter `periodBets` by those values before computing.

**`src/components/DashboardFilterBar.tsx`** (new) — the combined control bar:
- Date range inputs (two `<input type="date">` fields) with a preset shortcut menu (Last 7d / Last 30d / This month / All time).
- Three entity chip dropdowns (Tipster, Bookmaker, Championship) powered by existing `useReferenceData` hook.
- Emits filter state up to `Dashboard.tsx` via props/callbacks.
- "Clear all" resets entity filters (not the date range).

**`src/pages/Dashboard.tsx`** — wire up filter bar, pass filters into `computeDashboardStats`, handle click-to-filter from breakdown tables.

**`src/components/BreakdownTable.tsx`** — add optional `onRowClick` prop; row highlights on hover when clickable.

### 2. New hooks

**`src/hooks/useManagementData.ts`** — four TanStack Query hooks:
- `useCompetitions()` — existing `fetchCompetitions` already exists; extend to include bet count.
- `useTipsters()` with bet count.
- `useBookmakers()` with bet count.
- `useTeams()` with match count.
- Separate `$count` queries fetched in parallel.

**`src/hooks/useMutations.ts`** — extend with:
- `patchCompetition(id, data)`, `deleteCompetition(id)`
- `patchTipster(id, data)`, `deleteTipster(id)`
- `patchBookmaker(id, data)`, `deleteBookmaker(id)`
- `patchTeam(id, data)`, `deleteTeam(id)`

### 3. New pages (all under `src/pages/`)

Shared pattern for all four:
- `useManagementData` hook for list + counts.
- `EntityTable` renders columns; Edit opens a `EntityEditModal`; Delete calls mutation with confirmation.
- Error from delete (422) shown as an inline error message below the row.
- "Linked bets → N" cell links to `/?bookmaker=<id>` (or tipster/championship) — ListBets reads the param and passes it to `fetchBets`.
- "+ New" opens the same modal in create mode.

**`src/pages/Championships.tsx` + `Championships.module.css`**
**`src/pages/Tipsters.tsx` + `Tipsters.module.css`**
**`src/pages/Bookmakers.tsx` + `Bookmakers.module.css`**
**`src/pages/Teams.tsx` + `Teams.module.css`**

Shared modal component: **`src/components/EntityEditModal.tsx`** — generic enough to handle all four, parameterised by a field config array.

### 4. Navigation

**`src/components/Nav.tsx`** — add divider after "NEW BET", then four new links.

**`src/App.tsx`** — add four new `<Route>` entries.

### 5. ListBets URL filter

**`src/pages/ListBets.tsx`** — read `bookmaker`, `tipster`, `championship` query params from `useSearchParams`; pass to `fetchBets` query key and filter. These are entity IDs (not names). `FilterBar.tsx` shows the active param as a removable chip.

---

## Files Created / Modified

### Backend (new)
```
srv/services/bet-tracker-service/
  repositories/
    competition.repository.ts         ← new (countLinkedBets)
    tipster.repository.ts             ← new (countLinkedBets)
    bookmaker.repository.ts           ← new (countLinkedBets)
    team.repository.ts                ← new (countLinkedMatches)
  business-rules/
    entity-delete-validation.ts       ← new (4 validation methods)
  common/errors/
    error-competition-has-linked-bets.ts  ← new
    error-tipster-has-linked-bets.ts      ← new
    error-bookmaker-has-linked-bets.ts    ← new
    error-team-has-linked-matches.ts      ← new
  common/
    response-messages.ts              ← extend (4 new messages)
  routes/
    user-service.ts                   ← extend (4 new before-DELETE hooks)
```

### Frontend (new)
```
src/
  components/
    DashboardFilterBar.tsx + .module.css   ← new
    EntityEditModal.tsx + .module.css      ← new
  pages/
    Championships.tsx + .module.css        ← new
    Tipsters.tsx + .module.css             ← new
    Bookmakers.tsx + .module.css           ← new
    Teams.tsx + .module.css                ← new
  hooks/
    useManagementData.ts                   ← new
```

### Frontend (modified)
```
src/
  lib/betStats.ts                 ← extend filters + bookmaker dimension
  components/Nav.tsx              ← add divider + 4 new links
  components/BreakdownTable.tsx   ← add onRowClick prop
  pages/Dashboard.tsx             ← wire DashboardFilterBar, click-to-filter
  pages/ListBets.tsx              ← read entity filter URL params
  components/FilterBar.tsx        ← show entity filter chips from URL params
  api/mutations.ts                ← add patch/delete for 4 entities
  api/queries.ts                  ← add $count queries
  hooks/useMutations.ts           ← add 8 new mutations
  App.tsx                         ← add 4 new routes
```

---

## Open Questions for Builder

None — all decisions made above.
