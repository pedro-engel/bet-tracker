# Stats Analyst

Python/Flask backend for soccer statistics research. Accepts a team or national team as input and returns match history with per-match stats and aggregated summaries — built for betting analysis.

## Structure

```
stats-analyst/
├── backend/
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
└── README.md
```

## Running

```bash
cd stats-analyst/backend
pip install -r requirements.txt
python app.py
# → http://localhost:5000
```

## Running Tests

```bash
cd stats-analyst/backend
pytest tests/ -v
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
    }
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
