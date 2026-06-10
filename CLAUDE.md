# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## Space: stats-analyst

Soccer team statistics dashboard for analyzing corners, cards, and match data via the SofaScore API. Used for betting research.
The inspiration for this app is to something like https://www.match-analytix.com/pt 
### Running the Application

**Backend** (Python/Flask, port 5000):
```bash
cd stats-analyst/backend
pip install -r requirements.txt
python app.py
```

**Frontend** (SAP UI5, port 8080):
```bash
cd stats-analyst/frontend
python -m http.server 8080
# Open http://localhost:8080
```

Windows batch scripts are also available: `start_backend.bat` and `start_frontend.bat` in `stats-analyst/`.

There are no build tools, transpilation, or test/lint runners configured.

### Architecture

```
Frontend (SAP UI5, MVC, no build step)
    ↓ fetch() to http://localhost:5000/api/
Backend (Flask)
    ↓ sofascore-wrapper
SofaScore API
```

**Backend** (`stats-analyst/backend/app.py`):
- Three endpoints: `GET /api/health`, `GET /api/search-team?name=`, `GET /api/team/{id}/matches`
- Fetches last 10 matches per team, parses statistics (corners, cards, possession, shots, fouls, offsides) from SofaScore's nested response format
- CORS enabled; runs on `0.0.0.0:5000`

**Frontend** (`stats-analyst/frontend/`):
- SAP UI5 loaded from CDN (`https://sdk.openui5.org`), theme `sap_horizon`
- `index.html` → `index.js` bootstrapper → `view/App.view.xml` (layout) + `controller/App.controller.js` (logic)
- Single JSON model holds: `teams[]`, `matches[]`, `allMatches[]`, `selectedTeam`, and `aggregatedStats` (totals for corners/cards, avg possession)
- All statistics aggregation (totals, averages) happens client-side in `calculateAggregatedStats()`
- Home/Away/All filtering via `onFilterChange()` operates on `allMatches` to repopulate `matches`

### MCP Server

`.claude/settings.json` references an MCP SofaScore server at `C:\Pedro\projects\bet-tracker\mcp-sofascore\server.ts` (runs via Bun). This allows Claude Code to query SofaScore directly. The server is separate from the `stats-analyst/` app.

---

## Space: bet-tracker

CAP (Cloud Application Programming Model) backend written in TypeScript. Provides an OData V4 API for the bet-tracker application.
The inspiration for this app is to something like https://app.bet-analytix.com/bankrolls 

### Running the Application

```bash
cd bet-tracker
cds watch
# Serves on http://localhost:4004
npm run start:frontend
# Runs the Vite dev server on port 5173
```

### Architecture

```
OData V4 (via CAP runtime)
    ↓
BetTrackerService (srv/user-service.cds)
    ↓
bettracker namespace entities (db/schema.cds)
    ↓
SQLite (in-memory, dev)
```

**Service** (`bet-tracker/srv/user-service.cds`):
- `BetTrackerService` exposes all entities as full CRUD OData V4 endpoints under `/bet-tracker-service/`

**Entity responsibilities** (`bet-tracker/db/schema.cds`):

| Entity | Responsibility |
|---|---|
| `Users` | The bettor. Root of the ownership hierarchy — owns bankrolls. |
| `Bankrolls` | A named pool of money (with currency) belonging to a user. Groups bets for P&L tracking. |
| `Bets` | Core bet record. Holds stake, total odds, potential return, type (SINGLE/MULTIPLE/SYSTEM), direction (BACK/LAY), result, and timestamps. Belongs to a user, bankroll, tipster, and bookmaker. |
| `Selections` | A single pick within a bet (market type, pick label, odds, result). A MULTIPLE or SYSTEM bet has many selections. `match` and `competition` are both optional — set `match` for match-level bets, `competition` for tournament-level bets (e.g. top scorer), or neither for standalone markets. `description` holds a free-text label for non-match contexts. |
| `Matches` | A fixture: home team vs away team in a competition at a given time. Referenced by selections. |
| `Teams` | Lookup table for team names, referenced by matches. |
| `Competitions` | Lookup table for league/cup names with sport and country. Referenced by matches. |
| `Tipsters` | Source of the tip (person or service). Referenced by bets. |
| `Bookmakers` | Where the bet was placed. Referenced by bets. |


### CAP Rules

- You MUST search for CDS definitions, like entities, fields and services (which include HTTP endpoints) with cds-mcp, only if it fails you MAY read \*.cds files in the project.
- You MUST search for CAP docs with cds-mcp EVERY TIME you create, modify CDS models or when using APIs or the `cds` CLI from CAP. Do NOT propose, suggest or make any changes without first checking it.

---

## Design Rules (apply to all CAP projects in this repo)

These rules define how all CAP backend code must be structured. They are not optional.

---

### Layered Architecture

Every feature flows through exactly these layers, top to bottom. No layer may skip another.

```
routes/<service>.ts          ← registers srv.before / srv.on / srv.after hooks only
handler/{before|on|after}/   ← thin orchestrators, one responsibility each
business-rules/              ← domain logic; no req/res knowledge
repositories/                ← all CAP queries; nothing else
CAP runtime / SQLite
```

- A route file must not query the database directly.
- A business rule must not call `req.error()` or import anything from the HTTP layer.
- A repository must not contain domain logic or throw HTTP errors.
- A handler must not contain inline logic — it calls one method per layer and returns.

---

### Folder Structure

Each service lives under `srv/services/<service-name>/` with this layout:

```
routes/
  <service>.cds          ← CDS service definition
  <service>.ts           ← entry point: module.exports = (srv) => { ... }
handler/
  before/                ← validate inputs; throw errors; never write to DB
  on/                    ← orchestrate actions; call business rules + repositories
  after/                 ← transform output in-place; no DB calls; never throw
business-rules/          ← domain logic; throws custom errors or calls warn()
repositories/            ← one file per entity; all SELECT/INSERT/UPDATE/DELETE here
common/
  errors/                ← one file per error class, extends BusinessError
  response-messages.ts   ← all user-facing strings as named constants
```

Shared error infrastructure lives at `srv/error-handling/`:

```
error-handling.ts        ← abstract BusinessError base class + ErrorHandling dispatcher
types/error.ts           ← shared types: Warn, ReqError
```

---

### Service Entry Point (`routes/<service>.ts`)

- Use CommonJS: `module.exports = (srv: Service) => { ... }` — not an ES class.
- Get entity references via `srv.entities('ServiceName')` — never hardcode string paths.
- Every hook callback wraps its handler call in `try/catch` and passes errors to `ErrorHandling.handleError(error, (code, msg) => req.error(code, msg))`.
- No inline business logic in the route file — only hook registration.

---

### Handlers

- All handlers are **plain object literals** exported as default — never classes.
- One method per responsibility.
- `before` handlers: validate only, throw on failure, no reads or writes.
- `on` handlers: orchestrate — call business rules, then repositories, return result.
- `after` handlers: mutate the result set in-place (sort, compute, enrich), no DB calls, no throws.

---

### Business Rules

- Plain object literals with named methods — never classes.
- Validation methods **throw** a `BusinessError` subclass — they never return a boolean.
- Non-blocking warnings use a `Warn` callback passed in from the handler: `warn(MESSAGE)`.
- May call repositories. Must not import `req`, `res`, or anything HTTP-layer.
- `this` references inside the object are allowed for calling sibling methods.

---

### Repositories

- Plain object literals, named `<Entity>Repository`, exported as a named export.
- Use **typed entities** from `#cds-models` in all queries — never raw string entity names.
- All queries go through `db.run(SELECT/INSERT/UPDATE/DELETE(...))`.
- Null-coalesce all results: `|| null` for single records, `|| []` for collections.
- Custom projections (joins, aliases) use `.columns('*', 'assoc.field as alias')`.
- One file per entity — never mix multiple entities' queries in one repository.

---

### Error Handling

- One abstract `BusinessError` base class in `srv/error-handling/error-handling.ts`, with `httpStatusCode` and `message`.
- Each domain error is a concrete class that extends `BusinessError` and sets its own status and message in the constructor.
- HTTP status codes come from `axios`'s `HttpStatusCode` enum — never raw numbers.
- `ErrorHandling.handleError()` is the single dispatcher: business errors get their own code, all others become 500.
- All user-facing strings live in `common/response-messages.ts` as named constants — never inline string literals in error classes or business rules.

---

### Testing Rules

**Runner**: Jest + ts-jest. `npm test` = `jest --runInBand --silent`.

`test/setup.ts` (globalSetup) sets `process.env.CDS_TYPESCRIPT = 'true'` — required for CAP to load `.ts` handlers at test time.

**Three test kinds:**

| Kind | Location | CAP server | Mocks |
|---|---|---|---|
| Integration | `test/integration/` | Yes (`cds.test`) | No |
| Unit — pure logic | `test/unit/services/<svc>/business-rules/` | No | No |
| Unit — handler orchestration | `test/unit/services/<svc>/handler/` | No | Yes (`jest.mock`) |

**Integration tests:**
- `cds.test(__dirname + '/../..', '--in-memory')` at describe scope (not inside `beforeAll`).
- `srv.data.reset()` in every `beforeEach` — never assume data state between tests.
- Pass `{ auth: { username, password } }` as third argument to `srv.POST/GET/PATCH/DELETE` when authorization matters.
- Catch error responses via `try/catch`; assert on `error.response?.data?.error.code` and `.message`.

**Unit tests — pure business rules:**
- Import the rule object directly — no mocks, no CAP, no HTTP.
- Use fixed, concrete test data — not faker — so calculations are deterministic.
- Use nested `describe` blocks to group scenarios.

**Unit tests — handler orchestration:**
- `jest.mock('path/to/dependency')` at the top of the file.
- `jest.clearAllMocks()` in `beforeEach`.
- Assert both the happy path and that downstream methods are NOT called when validation fails.

**`test/utils/`** — shared test helpers:
- `AuthorizationMocks.ts`: exports role-based auth objects as `{ auth: { username, password } }`.
- Factory functions (e.g. `createBet(srv, overrides)`) create entities via HTTP and throw if status is not 201.
- Use `@faker-js/faker` for randomized data in integration tests; use fixed data in unit tests.

---

### Anti-patterns (never do these)

- Business logic inside route files.
- Raw SQL strings — use CDS query language with typed entities.
- Inline error message strings — all strings go in `response-messages.ts`.
- Repositories calling `req.error()` or throwing HTTP errors.
- Business rules importing the CAP request object.
- Class-based handlers, business rules, or repositories.
- Missing `ErrorHandling.handleError` wrapping in route hooks.
- Multiple entities' queries in the same repository file.

---

## Frontend Rules (bet-tracker React app)

- The React app lives at `bet-tracker/app/bet-tracker-react/`
- Run with `npm run start:frontend` from the `bet-tracker/` directory (requires `cds watch` already running on port 4004)
- Vite proxies `/odata` to the CAP server — never hardcode `localhost:4004` in frontend code
- All API calls go through `src/api/client.ts` — never use fetch directly in components
- All data fetching uses TanStack Query hooks in `src/hooks/` — never fetch in useEffect
- Custom CSS only (no UI library) — all design tokens live in `src/styles/tokens.css`
- Playwright E2E tests live in `app/bet-tracker-react/tests/`

---

## Execution Preference

- **Always use subagent-driven development** (`superpowers:subagent-driven-development`) when executing implementation plans. Never choose inline execution.