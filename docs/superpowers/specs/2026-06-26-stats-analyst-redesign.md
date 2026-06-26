# Stats Analyst Backend Redesign

**Date:** 2026-06-26  
**Scope:** Replace `stats-analyst/backend/` with a clean layered Python/Flask service backed by `sofascore-wrapper`. No frontend changes. README.md is replaced to reflect the new structure.

---

## Goal

Given a team name or nation name as input, return a structured object with:
- A list of recent matches filtered optionally by tournament
- An aggregated summary (averages/totals) across those matches
- Support for live matches and upcoming/today's fixtures
- Support for querying current-round fixtures by tournament

---

## Folder Structure

```
stats-analyst/
├── backend/
│   ├── app.py                  ← Flask app factory; registers blueprint from routes/api.py
│   ├── routes/
│   │   └── api.py              ← Thin route handlers; delegate to services; catch ServiceError
│   ├── services/
│   │   └── sofascore.py        ← Single adapter over sofascore-wrapper; all API calls live here
│   ├── models/
│   │   └── responses.py        ← Python dataclasses defining response shapes; serialized via dataclasses.asdict()
│   ├── requirements.txt        ← Flask, flask-cors, sofascore-wrapper
│   └── requests.http           ← HTTP usage examples for every endpoint
└── README.md                   ← Replaced; documents structure, running, and all endpoints
```

---

## Endpoints

| Method | Path | Query params | Description |
|--------|------|-------------|-------------|
| GET | `/api/health` | — | Liveness check |
| GET | `/api/search` | `q` (required) | Search teams and nations by name; returns list |
| GET | `/api/entity/<id>/stats` | `limit` (default 10), `tournament_id` (optional) | Match list + aggregate summary for a team or national team |
| GET | `/api/live` | — | All live football matches right now |
| GET | `/api/upcoming` | `date` (optional, YYYY-MM-DD, default today) | Fixtures for a specific date |
| GET | `/api/tournament/<id>/fixtures` | — | Current-round fixtures for a tournament |

---

## Response Shapes

### `/api/search`
```json
{
  "results": [
    { "id": 16, "name": "Benfica", "country": "Portugal", "type": "team", "logo": "https://..." },
    { "id": 4704, "name": "Portugal", "country": "Portugal", "type": "nation", "logo": "https://..." }
  ]
}
```

### `/api/entity/<id>/stats`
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
        "corners":          { "team": 7, "opponent": 3 },
        "yellow_cards":     { "team": 1, "opponent": 2 },
        "red_cards":        { "team": 0, "opponent": 0 },
        "possession":       { "team": 62, "opponent": 38 },
        "shots":            { "team": 15, "opponent": 8 },
        "shots_on_target":  { "team": 6, "opponent": 2 },
        "fouls":            { "team": 11, "opponent": 14 },
        "offsides":         { "team": 3, "opponent": 1 }
      }
    }
  ]
}
```

### `/api/live`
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

### `/api/upcoming`
```json
{
  "date": "2026-06-26",
  "matches": [
    {
      "id": 11223344,
      "tournament": "La Liga",
      "kickoff": 1750000000,
      "home": { "id": 3, "name": "Barcelona" },
      "away": { "id": 4, "name": "Real Madrid" }
    }
  ]
}
```

### `/api/tournament/<id>/fixtures`
```json
{
  "tournament_id": 7,
  "round": 34,
  "matches": [
    {
      "id": 55667788,
      "kickoff": 1750100000,
      "home": { "id": 10, "name": "Liverpool" },
      "away": { "id": 11, "name": "Man City" }
    }
  ]
}
```

---

## Service Layer (`services/sofascore.py`)

All sofascore-wrapper calls are isolated here. Functions:

| Function | sofascore-wrapper call(s) | Notes |
|----------|--------------------------|-------|
| `search(q)` | `Search(...).search_all()` | Filter to football sport only |
| `get_entity_stats(id, limit, tournament_id)` | `Team(id).last_fixtures()` + `Match(match_id).stats()` per match | Filter by `tournament_id` if provided; compute aggregates |
| `get_live_matches()` | `Match(...).live_games()` | Returns live football only |
| `get_upcoming_matches(date)` | `Match(...).games_by_date(sport="football", date=date)` | Default date = today |
| `get_tournament_fixtures(tournament_id)` | `League(tournament_id).next_fixtures()` | Current round |

Errors: any exception raised by the wrapper is caught and re-raised as `ServiceError(message: str, status: int)`. Routes catch `ServiceError` and return the appropriate HTTP error JSON.

---

## Models (`models/responses.py`)

Python `@dataclass` definitions for every response shape above. Routes serialize with `dataclasses.asdict()` then `jsonify()`. No manual dict construction in routes or services.

---

## Error Handling

- `ServiceError` — base error class with `message` and `http_status` fields
- Routes: `except ServiceError as e: return jsonify({"error": e.message}), e.http_status`
- Unexpected errors: caught at route level, logged, returned as 500

---

## Comments Convention

1–3 lines per module/class/function describing the **why**, not the what. No inline comments unless a non-obvious workaround is needed.

---

## README.md

Replaces the existing file. Documents:
- Project structure (the tree above)
- How to run (`pip install -r requirements.txt && python app.py`)
- All endpoints with example curl/HTTP calls
- Response shapes
