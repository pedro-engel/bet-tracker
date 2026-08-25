# bet-tracker

Bet tracking app with a CAP (OData V4) backend and a React frontend.

## Running

Both processes must run concurrently, each in its own terminal.

**Backend** — CAP server on port 4004:
```bash
cd bet-tracker
cds watch
```

**Frontend** — Vite dev server on port 5173:
```bash
cd bet-tracker
npm run start:frontend
```

Open [http://localhost:5173](http://localhost:5173).

> The Vite dev server proxies `/odata` to the CAP server — both must be running.

## Project Layout

| Path | Purpose |
|---|---|
| `db/` | CDS domain models and seed data |
| `srv/` | Service definitions and TypeScript handlers |
| `app/bet-tracker-react/` | React frontend (Vite) |
| `test/` | Jest integration and unit tests |

## Tests

```bash
cd bet-tracker
npm test
```
