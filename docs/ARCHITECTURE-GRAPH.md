# bet-tracker — Architecture Graph & Diagrams

A personal bet-tracking and analytics app. A **SAP CAP (OData V4) backend** in
TypeScript persists bets, bankrolls and lookups; a **React + Vite frontend**
renders the dashboard, bet list and management pages.

- Backend: CAP server on port **4004**, OData V4 under `/odata/v4/bet-tracker`.
- Frontend: Vite dev server on port **5173**, proxies `/odata` → CAP.
- Persistence: **SQLite** (in-memory in dev, file-backed in production).
- No real auth in dev (`auth.kind = "dummy"`); bind to localhost only.

---

## 1. System context (top-level connections)

```mermaid
flowchart TD
  U["User (browser)"]
  FE["React + Vite SPA<br/>app/bet-tracker-react"]
  PROXY["Vite dev proxy<br/>/odata → :4004"]
  SVC["BetTrackerService<br/>OData V4 (CAP runtime)"]
  DB[("SQLite<br/>in-memory dev / file prod")]

  U -->|clicks, forms| FE
  FE -->|fetch via src/api/client.ts| PROXY
  PROXY -->|HTTP OData| SVC
  SVC -->|CDS queries| DB
  DB -->|rows| SVC
  SVC -->|OData JSON| PROXY --> FE --> U
```

---

## 2. Backend layered architecture

Every feature flows top to bottom, no layer skipped:
`routes → handler → business-rules → repositories → CAP/SQLite`.

```mermaid
flowchart TD
  subgraph ROUTES["routes — srv/user-service.ts"]
    R["module.exports = (srv) => {<br/>srv.on / srv.before hooks}"]
  end

  subgraph HANDLERS["handler/ — thin orchestrators"]
    H_CREATE["on/create-bet.handler"]
    H_UPDATE["on/update-bet-result.handler"]
    H_STATS["on/get-bankroll-stats.handler"]
    H_DEL["before/validate-delete-*.handler<br/>(competition, tipster, bookmaker, team)"]
  end

  subgraph RULES["business-rules/ — domain logic"]
    BR_CREATE["bet-creation"]
    BR_VALID["bet-validation"]
    BR_SETTLE["bet-settlement-validation"]
    BR_RESULT["bet-result-computation"]
    BR_CAPITAL["capital-computation"]
    BR_STATS["bankroll-stats"]
    BR_DELVAL["entity-delete-validation"]
  end

  subgraph REPOS["repositories/ — all CDS queries"]
    RP_BET["bet.repository"]
    RP_SEL["selection.repository"]
    RP_BANK["bankroll.repository"]
    RP_TIP["tipster.repository"]
    RP_BOOK["bookmaker.repository"]
    RP_COMP["competition.repository"]
    RP_TEAM["team.repository"]
  end

  subgraph ERR["error-handling/"]
    EH["ErrorHandling.handleError<br/>BusinessError base"]
    ERRS["common/errors/*<br/>(ErrorBetNotFound, ErrorInvalidStake, ...)"]
  end

  DB[("SQLite via CAP runtime")]

  R --> H_CREATE & H_UPDATE & H_STATS & H_DEL
  R -. try/catch .-> EH

  H_CREATE --> BR_CREATE
  H_UPDATE --> BR_SETTLE & BR_RESULT & BR_CAPITAL
  H_UPDATE --> RP_BET & RP_BANK & RP_SEL
  H_STATS --> BR_STATS
  H_STATS --> RP_BANK
  H_DEL --> BR_DELVAL

  BR_CREATE --> BR_VALID
  BR_CREATE --> RP_BET & RP_SEL
  BR_DELVAL --> RP_BET & RP_TEAM

  RP_BET & RP_SEL & RP_BANK & RP_TIP & RP_BOOK & RP_COMP & RP_TEAM --> DB

  BR_VALID -. throws .-> ERRS
  BR_SETTLE -. throws .-> ERRS
  BR_DELVAL -. throws .-> ERRS
  ERRS --> EH
```

**Layer rules enforced by the code:**

| Layer | File(s) | Responsibility |
|---|---|---|
| routes | `srv/user-service.ts` | Register `srv.on` / `srv.before` hooks; wrap each in `try/catch → ErrorHandling.handleError`. No DB, no logic. |
| handler | `srv/services/bet-tracker-service/handler/{on,before}/` | Orchestrate: call business rules + repositories, return result. |
| business-rules | `.../business-rules/` | Domain logic; validation methods **throw** `BusinessError` subclasses. |
| repositories | `.../repositories/` | All `SELECT/INSERT/UPDATE/DELETE` via CDS query language; one file per entity. |
| error-handling | `srv/error-handling/` | `BusinessError` base + single `ErrorHandling` dispatcher (business → own code, else 500 via axios `HttpStatusCode`). |

**Custom operations (beyond CRUD):**

- `createBet(...)` → `OnCreateBetHandler.create` → `BetCreation` (validate, compute odds/return) → `BetRepository` + `SelectionRepository`.
- `updateBetResult(...)` → `OnUpdateBetResultHandler.settle` → validate selections, compute bet result, persist, then adjust bankroll `currentCapital` via `CapitalComputation` delta.
- `Bankrolls/getBankrollStats()` → `GetBankrollStatsHandler.get` → loads bankroll + bets + referenced tipsters/bookmakers → `BankrollStatsRule.compute` (ROI, win rate, breakdowns).
- `before DELETE` guards on Competitions, Tipsters, Bookmakers, Teams block deletion when linked bets/matches exist.

---

## 3. Domain data model (entity graph)

`db/schema.cds`, namespace `bettracker`. Compositions are ownership (cascade),
associations are references.

```mermaid
erDiagram
  Users ||--o{ Bankrolls : "composition (owns)"
  Bankrolls ||--o{ Bets : "composition (owns)"
  Bets ||--o{ Selections : "composition (owns)"

  Users ||--o{ Bets : "association"
  Tipsters ||--o{ Bets : "association"
  Bookmakers ||--o{ Bets : "association"

  Selections }o--|| Sports : "association (mandatory)"
  Selections }o--|| MarketTypes : "association (mandatory)"
  Selections }o--o| Matches : "association (optional)"
  Selections }o--o| Competitions : "association (optional)"

  Matches }o--|| Teams : "homeTeam"
  Matches }o--|| Teams : "awayTeam"
  Matches }o--|| Competitions : "association"

  Users {
    UUID ID
    String name
    String email
  }
  Bankrolls {
    UUID ID
    String name
    String currency
    Decimal initialCapital
    Decimal currentCapital
  }
  Bets {
    UUID ID
    BetType betType
    Decimal stake
    Decimal totalOdds
    Decimal potentialReturn
    BetResult result
    Timestamp placedAt
    Timestamp settledAt
  }
  Selections {
    UUID ID
    String description
    String pick
    Decimal odds
    BetResult result
  }
  Matches {
    UUID ID
    Timestamp startTime
  }
  Competitions {
    UUID ID
    String name
    String sport
    String country
  }
  Teams { UUID ID
    String name }
  Tipsters { UUID ID
    String name }
  Bookmakers { UUID ID
    String name }
  Sports { UUID ID
    String name }
  MarketTypes { UUID ID
    String name }
```

**Ownership hierarchy:** `Users → Bankrolls → Bets → Selections`.
**Enums:** `BetType` = SINGLE | MULTIPLE. `BetResult` = PENDING | WIN | LOSS | VOID | HALF_WIN | HALF_LOSS | CANCELLED.

The service (`srv/user-service.cds`) exposes every entity as a projection, plus
the typed result shapes `TipsterStats`, `BookmakerStats`, `BankrollStats`.

---

## 4. Frontend structure & data flow

`app/bet-tracker-react/` — React 18 + TypeScript, TanStack Query, React Router,
custom CSS (tokens in `src/styles/tokens.css`). All API calls go through
`src/api/client.ts`; all fetching goes through hooks in `src/hooks/`.

```mermaid
flowchart TD
  MAIN["main.tsx"] --> APP["App.tsx"]

  subgraph PROVIDERS["App.tsx providers"]
    QC["QueryClientProvider (TanStack)"]
    BR_ROUTER["BrowserRouter"]
    BC["BankrollProvider<br/>context/BankrollContext"]
  end
  APP --> PROVIDERS

  subgraph PAGES["pages/ (routes)"]
    P_LIST["ListBets  /"]
    P_CREATE["CreateBet  /create"]
    P_UPDATE["UpdateBet  /update/:id"]
    P_DASH["Dashboard  /dashboard"]
    P_MGMT["Championships / Tipsters<br/>Bookmakers / Teams"]
  end
  APP --> PAGES

  subgraph HOOKS["hooks/ (TanStack Query)"]
    HK_USER["useUser"]
    HK_BETS["useBets / useBet"]
    HK_REF["useReferenceData"]
    HK_MGMT["useManagementData"]
    HK_MUT["useMutations"]
  end

  subgraph API["api/"]
    CLIENT["client.ts (apiFetch)"]
    QUERIES["queries.ts (fetch*)"]
    MUTATIONS["mutations.ts"]
    TYPES["types.ts"]
  end

  subgraph LIB["lib/"]
    STATS["betStats.ts (client-side stats)"]
  end

  PAGES --> HOOKS
  BC --> HK_USER
  HOOKS --> QUERIES & MUTATIONS
  QUERIES & MUTATIONS --> CLIENT
  CLIENT -->|/odata/v4/bet-tracker| BACKEND["BetTrackerService (CAP)"]
  P_DASH --> STATS
```

**Key flows:**

- **Identity / bankroll:** `useUser` fetches the hardcoded "Pedro Engel" user and its bankrolls; `BankrollProvider` keeps the active bankroll in React context + `localStorage`. If none is selected, `BankrollPicker` renders full-screen.
- **Bet list:** `useBets(filters, bankrollId)` calls `fetchBets` with deep OData `$expand` (selections → sport/marketType/competition/match → teams), then applies client-side filters.
- **Create / settle:** forms call mutations (`createBet`, `updateBetResult`) through `apiFetch`; TanStack Query invalidation refetches bets and bankroll (so `currentCapital` updates in the UI).
- **Dashboard:** combines server stats (`getBankrollStats`) and client-side aggregation in `lib/betStats.ts` for date-range + entity-filtered KPIs and breakdown tables.

---

## 5. Node inventory (quick reference)

| Node | Kind | Path |
|---|---|---|
| BetTrackerService | OData service | `srv/user-service.cds` |
| routes entry | CAP hooks | `srv/user-service.ts` |
| create-bet / update-bet-result / get-bankroll-stats | handlers | `srv/.../handler/on/` |
| validate-delete-* | before handlers | `srv/.../handler/before/` |
| bet-creation, bet-validation, bet-settlement-validation, bet-result-computation, capital-computation, bankroll-stats, entity-delete-validation | business rules | `srv/.../business-rules/` |
| bet, selection, bankroll, tipster, bookmaker, competition, team | repositories | `srv/.../repositories/` |
| ErrorHandling + BusinessError + concrete errors | error handling | `srv/error-handling/`, `srv/.../common/errors/` |
| schema (10 entities + 2 enums) | domain model | `db/schema.cds` |
| App / routing / providers | SPA shell | `app/bet-tracker-react/src/App.tsx` |
| pages (8) | routed views | `app/bet-tracker-react/src/pages/` |
| hooks (6) | data access | `app/bet-tracker-react/src/hooks/` |
| api client / queries / mutations | HTTP layer | `app/bet-tracker-react/src/api/` |
| betStats | client analytics | `app/bet-tracker-react/src/lib/betStats.ts` |
```