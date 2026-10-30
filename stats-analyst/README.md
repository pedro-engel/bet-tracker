# Stats Analyst

A soccer statistics research tool built for betting analysis. A Python/Flask
backend wraps the SofaScore API; a React frontend lets you search a team,
view its recent-match stats, and compare two teams side by side for an
upcoming fixture.

## Structure

```
stats-analyst/
├── backend/                ← Python/Flask API (port 5000)
│   ├── app.py              ← Flask app factory; entry point
│   ├── routes/
│   │   └── api.py          ← Route handlers; delegates to services
│   ├── services/
│   │   └── sofascore.py    ← All SofaScore API calls; async; raises ServiceError on failure
│   ├── models/
│   │   └── responses.py    ← Typed @dataclass response shapes
│   ├── tests/
│   │   ├── test_models.py  ← Serialization unit tests
│   │   └── test_routes.py  ← Route integration tests (mocked service)
│   ├── requirements.txt
│   └── requests.http       ← HTTP usage examples for every endpoint
├── frontend/               ← React + Vite + TypeScript UI (port 5174)
│   ├── src/
│   │   ├── api/            ← Typed client + response types mirroring the backend
│   │   ├── hooks/          ← TanStack Query data hooks (one per endpoint)
│   │   ├── lib/            ← Pure stats/filter utilities (unit-tested with vitest)
│   │   ├── components/     ← SearchInput, KpiRow, MatchTable, PredictionCard, …
│   │   ├── pages/          ← SearchPage, TeamPage, MatchupPage
│   │   └── styles/         ← Design tokens (dark analytics palette) + global CSS
│   ├── .env.example        ← VITE_API_BASE_URL (backend URL)
│   └── package.json
└── README.md
```

## Running

Run the backend and frontend in two terminals.

**Backend** (port 5000):

```bash
cd stats-analyst/backend
pip install -r requirements.txt
python app.py
# → http://localhost:5000
```

> **SofaScore access (required for live data).** SofaScore sits behind
> Cloudflare and returns `403` to automated requests, so the backend injects
> a real browser session's cookies. Create one once:
>
> ```bash
> cd stats-analyst/backend
> python capture-cookies.py   # opens a browser; clear any Cloudflare check, press Enter
> ```
>
> This saves `cookies.json` (gitignored — it holds your session). Until it
> exists, data endpoints return `502` with a Cloudflare `403` message. The
> `cf_clearance` cookie expires after ~30 min to a few hours — re-run the
> script when requests start failing again.

**Frontend** (port 5174):

```bash
cd stats-analyst/frontend
npm install
cp .env.example .env.local   # points VITE_API_BASE_URL at the backend
npm run dev
# → http://localhost:5174
```

## Frontend

Three screens, reached by: search → team page → "+ Comparar" → matchup.

| Route | Screen | What it shows |
|-------|--------|---------------|
| `/` | **Search** | Debounced team/nation search, recent-search chips, live + upcoming match widgets |
| `/team/:id` | **Team** | Filterable KPIs (corners, cards, fouls, possession, shots), match-history table with `team · opponent` pair stats, and event-prediction cards |
| `/matchup?a=<id>&b=<id>` | **Matchup** | Two teams side by side; KPI comparison with the higher value highlighted. Venue filter is fixture-specific — the left team is the home side, so "Casa" shows the left team's home games against the right team's away games |

Stack: React + Vite + TypeScript, React Router, TanStack Query (all fetching
through hooks in `src/hooks/`), CSS Modules with a dark analytics token
palette — no UI library. The backend URL comes from `VITE_API_BASE_URL`.

Event-probability predictions (e.g. "Grêmio >5 cantos: 66.3%") are a planned
phase: the prediction cards currently render a locked "Em breve" state, and
the component already supports the numeric path so wiring real values needs
no layout change.

## Running Tests

**Backend:**

```bash
cd stats-analyst/backend
pytest tests/ -v
```

**Frontend** (pure stats/filter functions):

```bash
cd stats-analyst/frontend
npm test
```

## Endpoints

### `GET /api/health`
Liveness check.

```json
{ "status": "healthy" }
```

---

### `GET /api/search?q=<name>`
Search for teams or national teams by name.

| Param | Required | Description |
|-------|----------|-------------|
| `q` | yes | Team or nation name (partial match supported) |

```bash
curl "http://localhost:5000/api/search?q=Benfica"
```

```json
{
  "results": [
    { "id": 16, "name": "Benfica", "country": "Portugal", "type": "team", "logo": "https://..." }
  ]
}
```

---

### `GET /api/entity/<id>/stats`
Returns recent match list and aggregated stats for a team or national team.

| Param | Required | Default | Description |
|-------|----------|---------|-------------|
| `limit` | no | 10 | Max number of matches to return |
| `tournament_id` | no | — | Filter to a specific tournament |

```bash
curl "http://localhost:5000/api/entity/16/stats?limit=5"
curl "http://localhost:5000/api/entity/16/stats?tournament_id=7"
```

```json
{
  "entity": { "id": 16, "name": "Benfica", "logo": "https://..." },
  "summary": {
    "matches_played": 10,
    "avg_corners": 6.2,
    "avg_yellow_cards": 1.8,
    "avg_red_cards": 0.1,
    "avg_possession": 58.0,
    "avg_shots": 14.3,
    "avg_shots_on_target": 5.1,
    "avg_fouls": 12.1,
    "avg_offsides": 2.3
  },
  "matches": [
    {
      "id": 12345678,
      "date": 1700000000,
      "tournament": "Champions League",
      "home": { "id": 16, "name": "Benfica", "score": 2 },
      "away": { "id": 36, "name": "Porto", "score": 1 },
      "stats": {
        "corners":         { "team": 7.0, "opponent": 3.0 },
        "yellow_cards":    { "team": 1.0, "opponent": 2.0 },
        "red_cards":       { "team": 0.0, "opponent": 0.0 },
        "possession":      { "team": 62.0, "opponent": 38.0 },
        "shots":           { "team": 15.0, "opponent": 8.0 },
        "shots_on_target": { "team": 6.0, "opponent": 2.0 },
        "fouls":           { "team": 11.0, "opponent": 14.0 },
        "offsides":        { "team": 3.0, "opponent": 1.0 }
      }
    }
  ]
}
```

**Known team IDs:** Benfica=16, Porto=36, Sporting CP=1694, Portugal national=4704

---

### `GET /api/live`
All live football matches right now.

```bash
curl "http://localhost:5000/api/live"
```

```json
{
  "matches": [
    {
      "id": 99887766,
      "tournament": "Premier League",
      "minute": 67,
      "home": { "id": 1, "name": "Arsenal", "score": 1 },
      "away": { "id": 2, "name": "Chelsea", "score": 1 }
    }
  ]
}
```

---

### `GET /api/upcoming?date=<YYYY-MM-DD>`
Football fixtures for a date (defaults to today).

```bash
curl "http://localhost:5000/api/upcoming"
curl "http://localhost:5000/api/upcoming?date=2026-07-01"
```

```json
{
  "date": "2026-06-26",
  "matches": [
    {
      "id": 11223344,
      "tournament": "La Liga",
      "kickoff": 1750000000,
      "home": { "id": 3, "name": "Barcelona", "score": null },
      "away": { "id": 4, "name": "Real Madrid", "score": null }
    }\v
  ]
}
```

---

### `GET /api/tournament/<id>/fixtures`
Current-round fixtures for a tournament or cup.

```bash
curl "http://localhost:5000/api/tournament/7/fixtures"
```

```json
{
  "tournament_id": 7,
  "round": 34,
  "matches": [
    {
      "id": 55667788,
      "tournament": "Champions League",
      "kickoff": 1750100000,
      "home": { "id": 10, "name": "Liverpool", "score": null },
      "away": { "id": 11, "name": "Man City", "score": null }
    }
  ]
}
```

**Known tournament IDs:** Champions League=7, Europa League=679, Premier League=17, La Liga=8, Bundesliga=35, Serie A=23, Ligue 1=34, Taça de Portugal=1462

## Error Responses

All errors return `{ "error": "<message>" }` with the appropriate HTTP status:
- 400 — bad request (missing required params)
- 404 — entity not found
- 502 — SofaScore API unreachable or returned unexpected data
- 500 — unexpected server error
