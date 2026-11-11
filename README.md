# bet-tracker

A personal bet-tracking and analytics app. A SAP CAP (OData V4) backend in
TypeScript persists bets, bankrolls and their lookups; a React + Vite frontend
provides the dashboard, bet list and management pages.

The app currently lives under [`bet-tracker/`](bet-tracker/).

## Running

Both processes run concurrently, each in its own terminal.

**Backend** — CAP server on port 4004:

```bash
cd bet-tracker
npm install
cds watch
```

**Frontend** — Vite dev server on port 5173:

```bash
cd bet-tracker
npm run start:frontend
```

Open [http://localhost:5173](http://localhost:5173). The Vite dev server
proxies `/odata` to the CAP server, so both must be running.

### Docker

```bash
docker compose up --build
```

Backend on `127.0.0.1:4004`, frontend on `127.0.0.1:3000`. Ports bind to
localhost only — the API has no authentication (`auth.kind = "dummy"`), so do
not expose it to a network without adding real auth first.

## Architecture

```
React + Vite (app/bet-tracker-react)
    │  fetch via src/api/client.ts
    ▼  /odata  (Vite proxy → CAP)
BetTrackerService  (OData V4)
    │  routes → handler → business-rules → repositories
    ▼
bettracker entities  (db/schema.cds)
    ▼
SQLite  (in-memory in dev)
```

### Backend (`bet-tracker/`)

Layered CAP service — every feature flows top to bottom with no layer skipped:

| Layer | Responsibility |
|---|---|
| `srv/.../routes/` | Register `srv.before/on/after` hooks only |
| `srv/.../handler/{before,on,after}/` | Thin orchestrators, one responsibility each |
| `srv/.../business-rules/` | Domain logic; throws typed `BusinessError`s |
| `srv/.../repositories/` | All CAP queries, one file per entity |
| `srv/error-handling/` | `BusinessError` base + `ErrorHandling` dispatcher |

Domain entities (`db/schema.cds`): `Users`, `Bankrolls`, `Bets`, `Selections`,
`Matches`, `Teams`, `Competitions`, `Tipsters`, `Bookmakers`.

### Frontend (`bet-tracker/app/bet-tracker-react/`)

React 18 + TypeScript, TanStack Query for data fetching, React Router, custom
CSS (design tokens in `src/styles/tokens.css`). All API calls go through
`src/api/client.ts`; all fetching goes through hooks in `src/hooks/`. Key
pages: Dashboard (date-range + entity filters, breakdown tables), bet list, and
management pages for championships, tipsters, bookmakers and teams.

## Tests

**Backend** — Jest (integration + unit), run from `bet-tracker/`:

```bash
cd bet-tracker
npm test
```

**Frontend unit** — Vitest:

```bash
cd bet-tracker/app/bet-tracker-react
npx vitest run
```

**Frontend E2E** — Playwright:

```bash
cd bet-tracker/app/bet-tracker-react
npx playwright test
```

## Project Layout

| Path | Purpose |
|---|---|
| `bet-tracker/db/` | CDS domain models and seed data |
| `bet-tracker/srv/` | Service definitions and TypeScript handlers |
| `bet-tracker/app/bet-tracker-react/` | React frontend (Vite) |
| `bet-tracker/test/` | Jest integration and unit tests |
| `docker-compose.yml` | Backend + frontend container orchestration |
