# bet-tracker

A personal bet-tracking and analytics app. A SAP CAP (OData V4) backend in
TypeScript persists bets, bankrolls and their lookups; a React + Vite frontend
provides the dashboard, bet list and management pages.

## Running

Both processes run concurrently, each in its own terminal.

**Backend** — CAP server on port 4004:

```bash
npm install
cds watch
```

**Frontend** — Vite dev server on port 5173:

```bash
npm run start:frontend
```

Open [http://localhost:5173](http://localhost:5173). The Vite dev server
proxies `/odata` to the CAP server, so both must be running.

### Docker

```bash
docker compose up --build
```

Runs PostgreSQL + a one-shot schema deploy + the backend (`pg` profile) +
the frontend. Backend on `127.0.0.1:4004`, frontend on `127.0.0.1:3000`. Ports
bind to localhost only.

> **Auth:** development/`pg` profiles use mocked basic-auth (local use only).
> The production profile configures no dev auth and falls back to JWT, so it
> **fails closed** until a real identity provider is bound. Do not expose these
> ports to a network without configuring real authentication first.

See `docs/POSTGRES.md` for the persistent PostgreSQL setup and data migration.

### Docker Hub images and versioning

Successful CI runs for pushes to `main` publish `bet-tracker-backend` and
`bet-tracker-frontend` under the configured Docker Hub account, using the same
unique build tag. `VERSION` holds the manually maintained application version
(initially `0.1.0`); pull requests only build images. See
[Versionamento e publicação de imagens](docs/VERSIONING.md) for bump rules,
image pulls, rollback guidance and the deployment work still pending.

## Architecture

```
React + Vite (app/bet-tracker-react)
    │  fetch via src/api/client.ts (Authorization header, OData URL escaping)
    ▼  /odata  (Vite proxy → CAP)
BetTrackerService  (OData V4, @requires + owner @restrict)
    │  routes → handler → business-rules → repositories
    ▼
bettracker entities  (db/schema.cds)
    ▼
SQLite (dev/test, in-memory) · PostgreSQL (pg/production profiles)
```

### Backend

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

### Frontend (`app/bet-tracker-react/`)

React 18 + TypeScript, TanStack Query for data fetching, React Router, custom
CSS (design tokens in `src/styles/tokens.css`). All API calls go through
`src/api/client.ts`; all fetching goes through hooks in `src/hooks/`. Key
pages: Dashboard (date-range + entity filters, breakdown tables), bet list, and
management pages for championships, tipsters, bookmakers and teams.

## Tests

**Backend** — Jest (integration + unit):

```bash
npm test
```

**Frontend unit** — Vitest:

```bash
cd app/bet-tracker-react
npx vitest run
```

**Frontend E2E** — Playwright:

```bash
cd app/bet-tracker-react
npx playwright test
```

## Project Layout

| Path | Purpose |
|---|---|
| `db/` | CDS domain models and seed data |
| `srv/` | Service definitions and TypeScript handlers |
| `app/bet-tracker-react/` | React frontend (Vite) |
| `test/` | Jest integration and unit tests |
| `docker-compose.yml` | Backend + frontend container orchestration |
