# Dashboard & Management Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete the dashboard with date-range + entity filtering, add bookmaker breakdown, enable click-to-filter, and add four management pages (Championships, Tipsters, Bookmakers, Teams) with full CRUD and backend referential-integrity delete guards.

**Architecture:** Backend adds `before DELETE` hooks for four entities, each delegating to a new `entity-delete-validation.ts` business rule that queries linked records and throws a typed 422 error. Frontend extends `betStats.ts` to accept date range and entity-ID filters instead of a period enum, adds a `DashboardFilterBar` component, a generic `EntityEditModal`, four management pages, and wires entity-ID URL params into the bet list.

**Tech Stack:** SAP CAP (TypeScript), Jest + ts-jest (backend tests), React 18, TanStack Query v5, React Router v6, Vite, Vitest (betStats unit tests), custom CSS modules.

**Spec:** `docs/superpowers/specs/2026-11-11-dashboard-and-management-pages-design.md`

## Global Constraints

- Custom CSS only — no UI library. Tokens in `src/styles/tokens.css`.
- All API calls via `src/api/client.ts`; all data fetching via TanStack Query hooks in `src/hooks/`.
- Backend: layered architecture `routes → handler → business-rules → repositories`; no layer skips.
- One error class per error; all user-facing strings in `response-messages.ts` as named constants — never inline literals.
- HTTP status codes via `axios` `HttpStatusCode` enum — never raw numbers.
- Repositories: plain object literals, typed entities from `#cds-models/bettracker`, no domain logic.
- Business rules: plain object literals, throw `BusinessError` subclasses, no HTTP layer imports.
- One file per repository entity.
- `npm test` = `jest --runInBand --silent` (backend); `npx vitest run` (betStats unit tests).
- Emojis in nav links are explicitly required by the spec.

## Review Focus

1. **Championship delete guard — indirect join:** `CompetitionRepository.countLinkedBets` must count distinct bet IDs from Selections via both `competition_ID` and `match.competition_ID` paths; a query that only checks one path will miss bets and allow deletion of a live competition.
2. **Entity filter + date range compounding:** when all three entity filters AND a date range are set, `computeDashboardStats` must AND them all — a bug where any filter short-circuits the others would silently show wrong stats.
3. **Click-to-filter from breakdown table sets filter, not navigates:** clicking "Brasileirão" in the championship breakdown must update the `championshipFilter` state in Dashboard, not navigate to `/championships`; the two code paths look similar.
4. **Delete button disabled while count is loading:** if `useManagementData` hasn't resolved the count yet, the delete button must be disabled (not enabled with a stale zero); an enabled button on a not-yet-loaded count risks triggering the 422 error unnecessarily.
5. **ListBets URL params are entity IDs, not names:** `useBets` filters by `bet.tipster?.ID`, `bet.bookmaker?.ID`, and championship ID via selections — not by name. A filter that compares an ID against a name will always fail silently.

---

## Task 1: Backend delete guards

**Files:**
- Create: `bet-tracker/srv/services/bet-tracker-service/repositories/competition.repository.ts`
- Create: `bet-tracker/srv/services/bet-tracker-service/repositories/tipster.repository.ts`
- Create: `bet-tracker/srv/services/bet-tracker-service/repositories/bookmaker.repository.ts`
- Create: `bet-tracker/srv/services/bet-tracker-service/repositories/team.repository.ts`
- Create: `bet-tracker/srv/services/bet-tracker-service/business-rules/entity-delete-validation.ts`
- Create: `bet-tracker/srv/services/bet-tracker-service/common/errors/error-competition-has-linked-bets.ts`
- Create: `bet-tracker/srv/services/bet-tracker-service/common/errors/error-tipster-has-linked-bets.ts`
- Create: `bet-tracker/srv/services/bet-tracker-service/common/errors/error-bookmaker-has-linked-bets.ts`
- Create: `bet-tracker/srv/services/bet-tracker-service/common/errors/error-team-has-linked-matches.ts`
- Modify: `bet-tracker/srv/services/bet-tracker-service/common/response-messages.ts`
- Modify: `bet-tracker/srv/user-service.ts`
- Create: `bet-tracker/test/integration/entity-delete-guards.test.ts`

**Interfaces:**
- Produces:
  - `CompetitionRepository.countLinkedBets(id: string): Promise<number>` — distinct bet IDs whose selections reference the competition via either path
  - `TipsterRepository.countLinkedBets(id: string): Promise<number>`
  - `BookmakerRepository.countLinkedBets(id: string): Promise<number>`
  - `TeamRepository.countLinkedMatches(id: string): Promise<number>`
  - `EntityDeleteValidation.validateCompetitionDelete(id: string): Promise<void>` — throws `ErrorCompetitionHasLinkedBets`
  - `EntityDeleteValidation.validateTipsterDelete(id: string): Promise<void>` — throws `ErrorTipsterHasLinkedBets`
  - `EntityDeleteValidation.validateBookmakerDelete(id: string): Promise<void>` — throws `ErrorBookmakerHasLinkedBets`
  - `EntityDeleteValidation.validateTeamDelete(id: string): Promise<void>` — throws `ErrorTeamHasLinkedMatches`
  - `BET_RESPONSE_MESSAGES.COMPETITION_HAS_LINKED_BETS`, `TIPSTER_HAS_LINKED_BETS`, `BOOKMAKER_HAS_LINKED_BETS`, `TEAM_HAS_LINKED_MATCHES`

- [ ] **Step 1: Add four message constants to `response-messages.ts`**

  Append to the `BET_RESPONSE_MESSAGES` object:
  ```
  COMPETITION_HAS_LINKED_BETS: 'Cannot delete competition: it has linked bets',
  TIPSTER_HAS_LINKED_BETS:     'Cannot delete tipster: it has linked bets',
  BOOKMAKER_HAS_LINKED_BETS:   'Cannot delete bookmaker: it has linked bets',
  TEAM_HAS_LINKED_MATCHES:     'Cannot delete team: it is used in matches',
  ```

- [ ] **Step 2: Create four error classes**

  Each follows the `error-bet-not-found.ts` pattern exactly.

  `error-competition-has-linked-bets.ts`:
  ```ts
  import { HttpStatusCode } from 'axios'
  import { BusinessError } from '../../../../error-handling/error-handling'
  import { BET_RESPONSE_MESSAGES } from '../response-messages'
  export class ErrorCompetitionHasLinkedBets extends BusinessError {
    constructor() { super(HttpStatusCode.UnprocessableEntity, BET_RESPONSE_MESSAGES.COMPETITION_HAS_LINKED_BETS) }
  }
  ```
  Repeat for `ErrorTipsterHasLinkedBets`, `ErrorBookmakerHasLinkedBets`, `ErrorTeamHasLinkedMatches`.

- [ ] **Step 3: Write the failing integration test**

  `test/integration/entity-delete-guards.test.ts`:
  ```ts
  const BASE = '/odata/v4/bet-tracker'
  const CREATE_ACTION = `${BASE}/createBet`
  const USER_ID      = '55555555-0000-0000-0000-000000000001'
  const BANKROLL_ID  = '77777777-0000-0000-0000-000000000001'
  const TIPSTER_ID   = '33333333-0000-0000-0000-000000000001'
  const BOOKMAKER_ID = '44444444-0000-0000-0000-000000000001'
  const COMPETITION_ID = '22222222-0000-0000-0000-000000000001'
  const MATCH_ID     = '66666666-0000-0000-0000-000000000001' // linked to COMPETITION_ID via La Liga seed
  const TEAM_ID_HOME = '11111111-0000-0000-0000-000000000001' // Real Madrid — used in MATCH_ID
  const SPORT_ID     = '11111111-1111-0000-0000-000000000001'
  const MARKET_ID    = '22222222-2222-0000-0000-000000000001'

  describe('Entity delete guards', () => {
    const srv = cds.test(__dirname + '/../..', '--in-memory')
    beforeEach(() => srv.data.reset())

    // Creates a bet with one selection linked to the given matchId
    async function createTestBet(matchId: string) { /* POST createBet ... */ }

    describe('DELETE Competitions', () => {
      it('blocks delete when competition has linked bets — returns 422', async () => {
        await createTestBet(MATCH_ID)
        try {
          await srv.DELETE(`${BASE}/Competitions('${COMPETITION_ID}')`)
          expect.fail('should have thrown')
        } catch (e: any) {
          expect(e.response?.status).toBe(422)
          expect(e.response?.data?.error?.message).toContain('linked bets')
        }
      })
      it('allows delete when competition has no bets', async () => {
        // seed has 22222222-0000-0000-0000-000000000002 (Premier League) with no bets
        const FREE_COMP = '22222222-0000-0000-0000-000000000002'
        const { status } = await srv.DELETE(`${BASE}/Competitions('${FREE_COMP}')`)
        expect(status).toBe(204)
      })
    })

    describe('DELETE Tipsters', () => {
      it('blocks delete when tipster has linked bets — returns 422', async () => { /* same pattern */ })
      it('allows delete when tipster has no bets', async () => { /* BetGuru has no bets */ })
    })

    describe('DELETE Bookmakers', () => {
      it('blocks delete when bookmaker has linked bets — returns 422', async () => { /* same pattern */ })
      it('allows delete when bookmaker has no bets', async () => { /* Pinnacle has no bets */ })
    })

    describe('DELETE Teams', () => {
      it('blocks delete when team is used in a match — returns 422', async () => {
        // TEAM_ID_HOME (Real Madrid) is in MATCH_ID — no need to create a bet
        try {
          await srv.DELETE(`${BASE}/Teams('${TEAM_ID_HOME}')`)
          expect.fail('should have thrown')
        } catch (e: any) {
          expect(e.response?.status).toBe(422)
          expect(e.response?.data?.error?.message).toContain('matches')
        }
      })
      it('allows delete when team is not in any match', async () => {
        // Create a fresh team not in any match
        const { data } = await srv.POST(`${BASE}/Teams`, { name: 'Orphan FC' })
        const { status } = await srv.DELETE(`${BASE}/Teams('${data.ID}')`)
        expect(status).toBe(204)
      })
    })
  })
  ```

- [ ] **Step 4: Run test to confirm it fails**

  Run: `cd bet-tracker && npm test -- --testPathPattern=entity-delete-guards`
  Expected: FAIL — routes not yet registered, DELETE returns 204 instead of 422.

- [ ] **Step 5: Create four repository files**

  `competition.repository.ts`:
  ```ts
  import { Selections, Matches } from '#cds-models/bettracker'
  export const CompetitionRepository = {
    // Counts distinct bets linked to a competition via direct selection or match
    async countLinkedBets(id: string): Promise<number> {
      const direct  = await SELECT.from(Selections).columns('bet_ID').where({ competition_ID: id })
      const viaMatch = await SELECT.from(Selections)
        .columns('bet_ID')
        .join(Matches).on('Selections.match_ID = Matches.ID')
        .where({ 'Matches.competition_ID': id })
      const betIds = new Set([...direct, ...viaMatch].map((r: any) => r.bet_ID).filter(Boolean))
      return betIds.size
    },
  }
  ```

  `tipster.repository.ts`:
  ```ts
  import { Bets } from '#cds-models/bettracker'
  export const TipsterRepository = {
    // Counts bets linked to a tipster
    async countLinkedBets(id: string): Promise<number> {
      const rows = await SELECT.from(Bets).columns('ID').where({ tipster_ID: id })
      return rows.length
    },
  }
  ```

  `bookmaker.repository.ts`: mirror of `tipster.repository.ts` with `bookmaker_ID`.

  `team.repository.ts`:
  ```ts
  import { Matches } from '#cds-models/bettracker'
  export const TeamRepository = {
    // Counts matches where the team is home or away
    async countLinkedMatches(id: string): Promise<number> {
      const rows = await SELECT.from(Matches).columns('ID')
        .where({ homeTeam_ID: id }).or({ awayTeam_ID: id })
      return rows.length
    },
  }
  ```

- [ ] **Step 6: Create `entity-delete-validation.ts` business rule**

  ```ts
  import { CompetitionRepository } from '../repositories/competition.repository'
  import { TipsterRepository } from '../repositories/tipster.repository'
  import { BookmakerRepository } from '../repositories/bookmaker.repository'
  import { TeamRepository } from '../repositories/team.repository'
  import { ErrorCompetitionHasLinkedBets } from '../common/errors/error-competition-has-linked-bets'
  import { ErrorTipsterHasLinkedBets } from '../common/errors/error-tipster-has-linked-bets'
  import { ErrorBookmakerHasLinkedBets } from '../common/errors/error-bookmaker-has-linked-bets'
  import { ErrorTeamHasLinkedMatches } from '../common/errors/error-team-has-linked-matches'

  const EntityDeleteValidation = {
    async validateCompetitionDelete(id: string): Promise<void> {
      const count = await CompetitionRepository.countLinkedBets(id)
      if (count > 0) throw new ErrorCompetitionHasLinkedBets()
    },
    async validateTipsterDelete(id: string): Promise<void> {
      const count = await TipsterRepository.countLinkedBets(id)
      if (count > 0) throw new ErrorTipsterHasLinkedBets()
    },
    async validateBookmakerDelete(id: string): Promise<void> {
      const count = await BookmakerRepository.countLinkedBets(id)
      if (count > 0) throw new ErrorBookmakerHasLinkedBets()
    },
    async validateTeamDelete(id: string): Promise<void> {
      const count = await TeamRepository.countLinkedMatches(id)
      if (count > 0) throw new ErrorTeamHasLinkedMatches()
    },
  }
  export default EntityDeleteValidation
  ```

- [ ] **Step 7: Register four `before DELETE` hooks in `user-service.ts`**

  Add after the existing `srv.on` blocks:
  ```ts
  srv.before('DELETE', 'Competitions', async (req: any) => {
    try {
      await EntityDeleteValidation.validateCompetitionDelete(req.params[0].ID)
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg))
    }
  })
  // repeat for Tipsters, Bookmakers, Teams
  ```

- [ ] **Step 8: Run tests and confirm they pass**

  Run: `cd bet-tracker && npm test -- --testPathPattern=entity-delete-guards`
  Expected: all 8 assertions pass.

- [ ] **Step 9: Commit**

  ```bash
  git add bet-tracker/srv bet-tracker/test/integration/entity-delete-guards.test.ts
  git commit -m "feat: add before-DELETE guards for competitions, tipsters, bookmakers, teams"
  ```

---

## Task 2: betStats enhancements — date range, bookmaker, entity filters

**Files:**
- Modify: `bet-tracker/app/bet-tracker-react/src/lib/betStats.ts`
- Modify: `bet-tracker/app/bet-tracker-react/src/lib/betStats.test.ts`

**Interfaces:**
- Consumes: nothing new
- Produces (replaces existing):
  ```ts
  export interface DashboardFilters {
    dateFrom: string | null   // ISO date string 'YYYY-MM-DD' or null
    dateTo:   string | null
    tipsterFilter?:      string  // entity ID
    bookmakerFilter?:    string  // entity ID
    championshipFilter?: string  // entity ID
  }

  export interface DashboardStats {
    kpis: { betCount: number; profit: number; roi: number; progression: number }
    recent: { series: ...; results: BetResult[]; cold: ... }
    breakdowns: {
      championship: DimRow[]
      tipster:      DimRow[]
      market:       DimRow[]
      betType:      DimRow[]
      bookmaker:    DimRow[]   // NEW
    }
  }

  export function computeDashboardStats(
    bets: Bet[],
    bankroll: Bankroll | null,
    filters: DashboardFilters,
  ): DashboardStats
  ```
  `Period` type and `periodCutoff` remain exported for backwards compat — they are no longer used by `computeDashboardStats` but `PeriodToggle` still imports `Period`.

- [ ] **Step 1: Write new failing tests in `betStats.test.ts`**

  Add the following describe blocks (keep all existing tests):
  ```ts
  describe('computeDashboardStats with DashboardFilters', () => {
    it('dateFrom/dateTo filter — bet outside range excluded', () => {
      const bet = mkBet({ placedAt: '2026-01-01T00:00:00Z', settledAt: '2026-01-01T12:00:00Z', result: 'WIN', stake: 10, potentialReturn: 20 })
      const stats = computeDashboardStats([bet], null, { dateFrom: '2026-02-01', dateTo: null })
      expect(stats.kpis.betCount).toBe(0)
    })
    it('dateFrom/dateTo filter — bet inside range included', () => {
      const bet = mkBet({ placedAt: '2026-03-01T00:00:00Z', settledAt: '2026-03-01T12:00:00Z', result: 'WIN', stake: 10, potentialReturn: 20 })
      const stats = computeDashboardStats([bet], null, { dateFrom: '2026-01-01', dateTo: '2026-12-31' })
      expect(stats.kpis.betCount).toBe(1)
    })
    it('tipsterFilter — bet with different tipster excluded', () => {
      const bet = mkBet({ tipster: { ID: 'tid-1', name: 'A' }, settledAt: '2026-01-01T12:00:00Z', result: 'WIN', stake: 10, potentialReturn: 20 })
      const stats = computeDashboardStats([bet], null, { dateFrom: null, dateTo: null, tipsterFilter: 'tid-2' })
      expect(stats.kpis.betCount).toBe(0)
    })
    it('bookmakerFilter — bet with different bookmaker excluded', () => {
      const bet = mkBet({ bookmaker: { ID: 'bkm-1', name: 'B365' }, settledAt: '2026-01-01T12:00:00Z', result: 'WIN', stake: 10, potentialReturn: 20 })
      const stats = computeDashboardStats([bet], null, { dateFrom: null, dateTo: null, bookmakerFilter: 'bkm-2' })
      expect(stats.kpis.betCount).toBe(0)
    })
    it('bookmaker breakdown populated', () => {
      const bet = mkBet({ bookmaker: { ID: 'bkm-1', name: 'B365' }, settledAt: '2026-01-01T12:00:00Z', result: 'WIN', stake: 10, potentialReturn: 20 })
      const stats = computeDashboardStats([bet], null, { dateFrom: null, dateTo: null })
      expect(stats.breakdowns.bookmaker).toHaveLength(1)
      expect(stats.breakdowns.bookmaker[0].label).toBe('B365')
    })
    it('all filters compound — only matching bet included', () => {
      const match = mkBet({ tipster: { ID: 't1', name: 'T' }, bookmaker: { ID: 'b1', name: 'B' }, placedAt: '2026-06-01T00:00:00Z', settledAt: '2026-06-01T12:00:00Z', result: 'WIN', stake: 10, potentialReturn: 20 })
      const noMatch = mkBet({ ID: 'b2', tipster: { ID: 't2', name: 'X' }, bookmaker: { ID: 'b1', name: 'B' }, placedAt: '2026-06-01T00:00:00Z', settledAt: '2026-06-01T12:00:00Z', result: 'WIN', stake: 10, potentialReturn: 20 })
      const stats = computeDashboardStats([match, noMatch], null, { dateFrom: '2026-01-01', dateTo: null, tipsterFilter: 't1', bookmakerFilter: 'b1' })
      expect(stats.kpis.betCount).toBe(1)
    })
  })
  ```

- [ ] **Step 2: Run tests to confirm new ones fail**

  Run: `cd bet-tracker/app/bet-tracker-react && npx vitest run src/lib/betStats.test.ts`
  Expected: new tests FAIL, existing tests PASS.

- [ ] **Step 3: Update `betStats.ts`**

  - Export `DashboardFilters` interface (as shown in Interfaces above).
  - Replace `period: Period` parameter of `computeDashboardStats` with `filters: DashboardFilters`.
  - Replace `periodCutoff` logic: filter bets where `b.placedAt.slice(0,10) >= dateFrom` (when non-null) and `b.placedAt.slice(0,10) <= dateTo` (when non-null).
  - After date filter, apply entity filters: if `tipsterFilter` set, keep only bets where `bet.tipster?.ID === tipsterFilter`; same for `bookmakerFilter` and `championshipFilter` (for championship filter: keep bet if any selection has `sel.competition?.ID === id` or `sel.match?.competition?.ID === id`).
  - Add `bookmakersMap` accumulation mirroring `tipsterMap` (BET-level, `bet.bookmaker?.ID ?? '—'`).
  - Add `bookmaker: toSortedRows(bookmakersMap)` to `DashboardStats.breakdowns`.

- [ ] **Step 4: Run tests to confirm all pass**

  Run: `cd bet-tracker/app/bet-tracker-react && npx vitest run src/lib/betStats.test.ts`
  Expected: all tests PASS.

- [ ] **Step 5: Commit**

  ```bash
  git add bet-tracker/app/bet-tracker-react/src/lib/
  git commit -m "feat: extend betStats with date range, bookmaker breakdown, and entity filters"
  ```

---

## Task 3: DashboardFilterBar + BreakdownTable click-to-filter + Dashboard wiring

**Files:**
- Create: `bet-tracker/app/bet-tracker-react/src/components/DashboardFilterBar.tsx`
- Create: `bet-tracker/app/bet-tracker-react/src/components/DashboardFilterBar.module.css`
- Modify: `bet-tracker/app/bet-tracker-react/src/components/BreakdownTable.tsx`
- Modify: `bet-tracker/app/bet-tracker-react/src/components/BreakdownTable.module.css`
- Modify: `bet-tracker/app/bet-tracker-react/src/pages/Dashboard.tsx`
- Modify: `bet-tracker/app/bet-tracker-react/src/pages/Dashboard.module.css`

**Interfaces:**
- Consumes: `DashboardFilters` from `betStats.ts` (Task 2); `useReferenceData()` from existing hook; `Tipster`, `Bookmaker`, `Competition` types.
- Produces:
  ```ts
  // DashboardFilterBar props
  interface DashboardFilterBarProps {
    filters: DashboardFilters
    onChange: (f: DashboardFilters) => void
    tipsters: Tipster[]
    bookmakers: Bookmaker[]
    competitions: Competition[]
  }
  // BreakdownTable props — add optional onRowClick
  interface Props {
    title: string
    rows: DimRow[]
    valueLabel?: string
    onRowClick?: (row: DimRow) => void   // NEW — if provided, rows are clickable
  }
  ```

- [ ] **Step 1: Add `onRowClick` prop to `BreakdownTable.tsx`**

  - Accept `onRowClick?: (row: DimRow) => void` in Props.
  - When `onRowClick` is defined, wrap each `<tr>` with `onClick={() => onRowClick(row)}`, add `cursor: pointer` class `.rowClickable` when prop is present, and a `:hover` background rule in the CSS.

- [ ] **Step 2: Create `DashboardFilterBar.tsx`**

  Props: `{ filters: DashboardFilters, onChange, tipsters, bookmakers, competitions }`.

  Layout (one `<div className={styles.bar}>`):
  - Two `<input type="date">` fields for `dateFrom` / `dateTo`, each calling `onChange({ ...filters, dateFrom: value })`.
  - Preset shortcuts as buttons: "7d", "30d", "Mês", "Tudo" — each calls `onChange` with the appropriate computed `dateFrom`/`dateTo`.
  - Three entity dropdowns (`<select>`) for Tipster, Bookmaker, Championship; value `''` means no filter; each calls `onChange({ ...filters, tipsterFilter: value || undefined })`.
  - "Limpar filtros" button (visible when any entity filter is active): calls `onChange({ ...filters, tipsterFilter: undefined, bookmakerFilter: undefined, championshipFilter: undefined })`.

- [ ] **Step 3: Update `Dashboard.tsx`**

  - Replace `useState<Period>` with `useState<DashboardFilters>` defaulting to `{ dateFrom: 30-days-ago-string, dateTo: null }`.
  - Import `useReferenceData` and destructure `tipsters, bookmakers, competitions`.
  - Replace `<PeriodToggle>` with `<DashboardFilterBar filters={filters} onChange={setFilters} tipsters={tipsters} bookmakers={bookmakers} competitions={competitions} />`.
  - Pass `filters` to `computeDashboardStats`.
  - Pass `onRowClick` to each `<BreakdownTable>`:
    - Championship: `onRowClick={(row) => setFilters(f => ({ ...f, championshipFilter: row.key === '—' ? undefined : row.key }))}`
    - Tipster: `onRowClick={(row) => setFilters(f => ({ ...f, tipsterFilter: row.key === '—' ? undefined : row.key }))}`
    - Bookmaker: `onRowClick={(row) => setFilters(f => ({ ...f, bookmakerFilter: row.key === '—' ? undefined : row.key }))}`
    - Market/BetType: no `onRowClick`.
  - Update breakdown grid from 2×2 to fit 5 tables (e.g. first row 3 tables, second row 2, or 3+2 CSS grid).

- [ ] **Step 4: Verify in browser**

  Start: `cd bet-tracker && cds watch` then `npm run start:frontend`.
  Check: dashboard loads, date shortcuts work, entity dropdowns filter KPIs + all 5 tables, clicking a championship row adds it as active filter chip.

- [ ] **Step 5: Commit**

  ```bash
  git add bet-tracker/app/bet-tracker-react/src/components/DashboardFilterBar* \
          bet-tracker/app/bet-tracker-react/src/components/BreakdownTable* \
          bet-tracker/app/bet-tracker-react/src/pages/Dashboard*
  git commit -m "feat: add dashboard filter bar, bookmaker breakdown, and click-to-filter"
  ```

---

## Task 4: Management API layer

**Files:**
- Modify: `bet-tracker/app/bet-tracker-react/src/api/mutations.ts`
- Modify: `bet-tracker/app/bet-tracker-react/src/api/queries.ts`
- Create: `bet-tracker/app/bet-tracker-react/src/hooks/useManagementData.ts`
- Modify: `bet-tracker/app/bet-tracker-react/src/hooks/useMutations.ts`

**Interfaces:**
- Consumes: `apiFetch` from `client.ts`; existing `fetchBets`, `fetchMatches`, `fetchCompetitions`, `fetchTipsters`, `fetchBookmakers`, `fetchTeams`.
- Produces:
  ```ts
  // api/mutations.ts — new functions
  patchCompetition(id: string, data: Partial<Competition>): Promise<void>
  deleteCompetition(id: string): Promise<void>
  patchTipster(id: string, data: Partial<Tipster>): Promise<void>
  deleteTipster(id: string): Promise<void>
  patchBookmaker(id: string, data: Partial<Bookmaker>): Promise<void>
  deleteBookmaker(id: string): Promise<void>
  patchTeam(id: string, data: Partial<Team>): Promise<void>
  deleteTeam(id: string): Promise<void>

  // hooks/useManagementData.ts
  export interface EntityWithCount { entity: T; count: number }
  export function useCompetitionsWithCounts(): { data: EntityWithCount<Competition>[]; isLoading: boolean }
  export function useTipstersWithCounts():     { data: EntityWithCount<Tipster>[]; isLoading: boolean }
  export function useBookmakersWithCounts():   { data: EntityWithCount<Bookmaker>[]; isLoading: boolean }
  export function useTeamsWithMatchCounts():   { data: EntityWithCount<Team>[]; isLoading: boolean }

  // hooks/useMutations.ts — new hooks
  export function usePatchCompetition(): UseMutationResult<void, Error, { id: string; data: Partial<Competition> }>
  export function useDeleteCompetition(): UseMutationResult<void, Error, string>
  // ...same pattern for Tipster, Bookmaker, Team
  ```

- [ ] **Step 1: Add PATCH/DELETE functions to `api/mutations.ts`**

  Follow the existing `patchBet` / `deleteSelection` pattern:
  ```ts
  export async function patchCompetition(id: string, data: Partial<Competition>): Promise<void> {
    await apiFetch(`/Competitions('${id}')`, { method: 'PATCH', body: JSON.stringify(data) })
  }
  export async function deleteCompetition(id: string): Promise<void> {
    await apiFetch(`/Competitions('${id}')`, { method: 'DELETE' })
  }
  ```
  Repeat for Tipsters, Bookmakers, Teams.

- [ ] **Step 2: Create `useManagementData.ts`**

  - Import `useQuery` and the four entity list fetchers plus `fetchBets` and `fetchMatches`.
  - For **Tipsters/Bookmakers**: fetch all bets via `useQuery(['bets-all'], () => fetchBets())`, then compute count maps client-side (`bets.filter(b => b.tipster_ID === t.ID).length`). (Note: `fetchBets()` without an argument returns all bets.)
  - For **Championships**: same `bets-all` query, compute count using the same traversal as `betStats.ts` championship accumulation (collect distinct bet IDs per competition ID).
  - For **Teams**: `useQuery(['matches'], fetchMatches)` (already in `useReferenceData`), compute `matches.filter(m => m.homeTeam_ID === t.ID || m.awayTeam_ID === t.ID).length`.
  - `EntityWithCount<T>` = `{ entity: T; count: number }`.
  - Each hook returns `{ data: EntityWithCount<T>[], isLoading }`.

- [ ] **Step 3: Add eight mutation hooks to `useMutations.ts`**

  Follow the existing pattern; each invalidates its query key on success:
  ```ts
  export function usePatchCompetition() {
    const qc = useQueryClient()
    return useMutation({
      mutationFn: ({ id, data }: { id: string; data: Partial<Competition> }) => patchCompetition(id, data),
      onSuccess: () => qc.invalidateQueries({ queryKey: ['competitions'] }),
    })
  }
  export function useDeleteCompetition() {
    const qc = useQueryClient()
    return useMutation({
      mutationFn: deleteCompetition,
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: ['competitions'] })
        qc.invalidateQueries({ queryKey: ['bets-all'] })
      },
    })
  }
  ```
  Repeat for Tipsters (invalidates `['tipsters']` + `['bets-all']`), Bookmakers, Teams (invalidates `['teams']` + `['matches']`).

- [ ] **Step 4: Commit**

  ```bash
  git add bet-tracker/app/bet-tracker-react/src/api/mutations.ts \
          bet-tracker/app/bet-tracker-react/src/api/queries.ts \
          bet-tracker/app/bet-tracker-react/src/hooks/useManagementData.ts \
          bet-tracker/app/bet-tracker-react/src/hooks/useMutations.ts
  git commit -m "feat: add management API layer — PATCH/DELETE mutations and count hooks"
  ```

---

## Task 5: EntityEditModal shared component

**Files:**
- Create: `bet-tracker/app/bet-tracker-react/src/components/EntityEditModal.tsx`
- Create: `bet-tracker/app/bet-tracker-react/src/components/EntityEditModal.module.css`

**Interfaces:**
- Consumes: `Input` component from `./Input`, `Button` component from `./Button`.
- Produces:
  ```ts
  export interface FieldConfig {
    key: string
    label: string
    required?: boolean
  }
  interface EntityEditModalProps {
    title: string                          // e.g. "Edit Championship"
    fields: FieldConfig[]
    initialValues: Record<string, string>  // empty strings for create mode
    onSave: (values: Record<string, string>) => void
    onClose: () => void
    isLoading?: boolean
    error?: string | null
  }
  export default function EntityEditModal(props: EntityEditModalProps): JSX.Element
  ```

- [ ] **Step 1: Create `EntityEditModal.tsx`**

  - Manages `useState<Record<string, string>>(initialValues)` for field values.
  - Renders a modal overlay (`position: fixed, inset: 0, z-index: 100`) with a card.
  - Maps `fields` to `<Input>` components.
  - "Save" button: disabled when any `required` field is empty or `isLoading`; calls `onSave(values)`.
  - "Cancel" button: calls `onClose()`.
  - When `error` is non-null, renders an inline `<p className={styles.error}>{error}</p>` below the form.
  - Overlay click calls `onClose()`.

- [ ] **Step 2: Verify component renders by importing it in Dashboard temporarily**

  Import and render `<EntityEditModal title="Test" fields={[{key:'name',label:'Name',required:true}]} initialValues={{name:''}} onSave={()=>{}} onClose={()=>{}} />` on the dashboard page, confirm it opens in the browser, then remove the test import.

- [ ] **Step 3: Commit**

  ```bash
  git add bet-tracker/app/bet-tracker-react/src/components/EntityEditModal*
  git commit -m "feat: add generic EntityEditModal component"
  ```

---

## Task 6: Management pages + nav + routes

**Files:**
- Create: `bet-tracker/app/bet-tracker-react/src/pages/Championships.tsx` + `.module.css`
- Create: `bet-tracker/app/bet-tracker-react/src/pages/Tipsters.tsx` + `.module.css`
- Create: `bet-tracker/app/bet-tracker-react/src/pages/Bookmakers.tsx` + `.module.css`
- Create: `bet-tracker/app/bet-tracker-react/src/pages/Teams.tsx` + `.module.css`
- Modify: `bet-tracker/app/bet-tracker-react/src/components/Nav.tsx`
- Modify: `bet-tracker/app/bet-tracker-react/src/App.tsx`

**Interfaces:**
- Consumes (from Task 4): `useCompetitionsWithCounts`, `useTipstersWithCounts`, `useBookmakersWithCounts`, `useTeamsWithMatchCounts`, `usePatchCompetition`, `useDeleteCompetition`, (and tipster/bookmaker/team variants); `EntityWithCount`.
- Consumes (from Task 5): `EntityEditModal`, `FieldConfig`.
- No new exports.

- [ ] **Step 1: Create `Championships.tsx`**

  Structure for all four pages is the same — Championships is the most complex (3 editable fields):

  ```ts
  export default function Championships() {
    const { data, isLoading } = useCompetitionsWithCounts()
    const patchMutation   = usePatchCompetition()
    const deleteMutation  = useDeleteCompetition()
    const [editTarget, setEditTarget] = useState<Competition | null>(null)
    const [isCreating, setIsCreating] = useState(false)
    const [deleteError, setDeleteError] = useState<Record<string, string>>({})
    const navigate = useNavigate()
    // ...
  }
  ```

  Table columns: Name, Sport, Country, Bets (as `<Link to={`/?championship=${entity.ID}`}>{count} aposta(s) →</Link>`), Edit button, Delete button.

  Delete button:
  - `disabled={count > 0 || deleteMutation.isPending}` — greyed when count > 0.
  - `title={count > 0 ? \`Não é possível apagar: ${count} aposta(s) vinculada(s)\` : 'Apagar'}`.
  - On click (when enabled): `window.confirm('Tem certeza?')`, then call mutation; on error set `deleteError[entity.ID]` to `error.message`.
  - Inline error: `{deleteError[entity.ID] && <span className={styles.inlineError}>{deleteError[entity.ID]}</span>}` below the row.

  "+ New" button: sets `isCreating(true)`.

  Modal: shown when `editTarget !== null` or `isCreating`; on save calls `patchCompetition` or `postCompetition`; `error` prop wired to mutation error message.

- [ ] **Step 2: Create `Tipsters.tsx`, `Bookmakers.tsx`, `Teams.tsx`**

  Follow same pattern as Championships. Differences:
  - Tipsters/Bookmakers: single field (Name); bets count links to `/?tipster=<id>` / `/?bookmaker=<id>`.
  - Teams: single field (Name); column label "Partidas" not "Apostas"; link to `/?team=<id>` (used in Task 7 as a filter on matches, not bets — so the link navigates to `/teams?team=<id>` or simply not linked; **builder call: omit the link for Teams since the bet list doesn't filter by team, and the count already shows "N partidas"**).

- [ ] **Step 3: Update `Nav.tsx`**

  Add a divider element after "NEW BET" and four new nav links:
  ```ts
  const links = [
    { to: '/',              label: 'LIST BETS',      icon: '▤' },
    { to: '/create',        label: 'NEW BET',         icon: '+' },
    { to: '/dashboard',     label: 'DASHBOARD',       icon: '◎' },
  ]
  const mgmtLinks = [
    { to: '/championships', label: 'CHAMPIONSHIPS',   icon: '🏆' },
    { to: '/tipsters',      label: 'TIPSTERS',        icon: '👤' },
    { to: '/bookmakers',    label: 'BOOKMAKERS',      icon: '🏦' },
    { to: '/teams',         label: 'TEAMS',           icon: '⚽' },
  ]
  ```
  Render a `<div className={styles.divider} />` between the two link groups.

- [ ] **Step 4: Add routes in `App.tsx`**

  ```tsx
  import Championships from './pages/Championships'
  import Tipsters      from './pages/Tipsters'
  import Bookmakers    from './pages/Bookmakers'
  import Teams         from './pages/Teams'
  // ...
  <Route path="/championships" element={<Championships />} />
  <Route path="/tipsters"      element={<Tipsters />} />
  <Route path="/bookmakers"    element={<Bookmakers />} />
  <Route path="/teams"         element={<Teams />} />
  ```

- [ ] **Step 5: Verify in browser**

  Navigate to each of the four pages. Confirm: list renders, "+ New" opens modal, edit saves and table refreshes, delete disabled when count > 0, delete with confirm works when count is 0, 422 error shown inline.

- [ ] **Step 6: Commit**

  ```bash
  git add bet-tracker/app/bet-tracker-react/src/pages/Championships* \
          bet-tracker/app/bet-tracker-react/src/pages/Tipsters* \
          bet-tracker/app/bet-tracker-react/src/pages/Bookmakers* \
          bet-tracker/app/bet-tracker-react/src/pages/Teams* \
          bet-tracker/app/bet-tracker-react/src/components/Nav* \
          bet-tracker/app/bet-tracker-react/src/App.tsx
  git commit -m "feat: add Championships, Tipsters, Bookmakers, Teams management pages and nav links"
  ```

---

## Task 7: ListBets URL entity filter

**Files:**
- Modify: `bet-tracker/app/bet-tracker-react/src/hooks/useBets.ts`
- Modify: `bet-tracker/app/bet-tracker-react/src/pages/ListBets.tsx`
- Modify: `bet-tracker/app/bet-tracker-react/src/components/FilterBar.tsx`

**Interfaces:**
- Consumes: `useSearchParams` from `react-router-dom`; existing `useBets`, `BetFilters`.
- Produces (extends `BetFilters`):
  ```ts
  export interface BetFilters {
    result?:          BetResult | ''
    bookmakerName?:   string         // existing — keep for FilterBar dropdown compat
    betType?:         BetType | ''
    bookmaker_ID?:    string         // NEW — entity ID from URL param
    tipster_ID?:      string         // NEW
    championship_ID?: string         // NEW
  }
  ```

- [ ] **Step 1: Extend `BetFilters` and add ID-based filtering in `useBets.ts`**

  Add three new optional fields to `BetFilters` (above).

  In the `filtered` chain, add:
  ```ts
  if (filters.bookmaker_ID && bet.bookmaker?.ID !== filters.bookmaker_ID) return false
  if (filters.tipster_ID   && bet.tipster?.ID   !== filters.tipster_ID)   return false
  if (filters.championship_ID) {
    const sels = bet.selections ?? []
    const match = sels.some(s =>
      s.competition?.ID === filters.championship_ID ||
      s.match?.competition?.ID === filters.championship_ID
    )
    if (!match) return false
  }
  ```

- [ ] **Step 2: Read URL params in `ListBets.tsx` and seed into filters**

  ```ts
  const [searchParams] = useSearchParams()
  const [filters, setFilters] = useState<BetFilters>({
    bookmaker_ID:    searchParams.get('bookmaker')     ?? undefined,
    tipster_ID:      searchParams.get('tipster')       ?? undefined,
    championship_ID: searchParams.get('championship')  ?? undefined,
  })
  ```
  Include the URL param IDs in the `useBets` call's query key so TanStack Query re-fetches when they change: `queryKey: ['bets', bankrollId, filters.bookmaker_ID, filters.tipster_ID, filters.championship_ID]` — update `useBets` to accept the full filters object in its query key.

- [ ] **Step 3: Show active entity filter chips in `FilterBar.tsx`**

  When `filters.bookmaker_ID`, `filters.tipster_ID`, or `filters.championship_ID` is set, render a chip: e.g. `Bookmaker: [id] ✕`. Pass `bookmakers`, `tipsters`, and `competitions` arrays as optional props so the chip can show the name instead of the ID. Clicking ✕ calls `onChange({ ...filters, bookmaker_ID: undefined })`.

  Update `hasFilters` to also include the three new ID fields.

- [ ] **Step 4: Verify end-to-end**

  Navigate to Bookmakers page → click "3 aposta(s) →" → confirm ListBets opens pre-filtered and shows the chip "Bookmaker: Bet365 ✕".

- [ ] **Step 5: Commit**

  ```bash
  git add bet-tracker/app/bet-tracker-react/src/hooks/useBets.ts \
          bet-tracker/app/bet-tracker-react/src/pages/ListBets.tsx \
          bet-tracker/app/bet-tracker-react/src/components/FilterBar.tsx
  git commit -m "feat: add entity-ID URL params to bet list filter"
  ```

---

## Self-Review

**Spec coverage:**
- Dashboard filter bar (date range + entity chips) ✓ Task 3
- Bookmaker breakdown ✓ Task 2 + 3
- Click-to-filter ✓ Task 3
- Backend delete guards (all 4 entities) ✓ Task 1
- Management pages (4) with CRUD + bets count + delete guard ✓ Tasks 4–6
- Referential integrity — frontend disabled button + backend 422 ✓ Tasks 1, 6
- Sidebar new links + divider ✓ Task 6
- ListBets pre-filter from management page links ✓ Task 7

**Review Focus tests added:**
1. Championship indirect join: Task 1 Step 3 `'blocks delete when competition has linked bets'` test uses a bet created via a match that links to the competition — covers both FK paths.
2. Filter compounding: Task 2 Step 1 `'all filters compound — only matching bet included'` test.
3. Click-to-filter vs navigate: Task 3 Step 4 browser verification explicitly checks that clicking a championship row updates the active filter chip (not navigates).
4. Delete button disabled while loading: Task 5/6 — delete button's `disabled` condition includes `count > 0 || deleteMutation.isPending`; count defaults to 0 before query resolves — **gap found**: `useManagementData` should initialise count as `undefined` (not 0) and the delete button should be `disabled` when count is `undefined`. Fix: `disabled={count === undefined || count > 0 || deleteMutation.isPending}`.
5. ListBets ID vs name: Task 7 Step 1 `useBets` filter now compares `bet.bookmaker?.ID` against `filters.bookmaker_ID` (an ID), not against a name.
