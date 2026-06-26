# Stats Analyst Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace `stats-analyst/backend/` with a clean layered Python/Flask service that accepts a team/nation as input and returns match stats, aggregated summaries, live matches, upcoming fixtures, and tournament fixtures.

**Architecture:** Flask app factory registers a single blueprint (`routes/api.py`). Routes are thin — they call `services/sofascore.py` (the only file that touches `sofascore-wrapper`) and serialize `@dataclass` response models from `models/responses.py`. The wrapper is fully async so the service layer uses `async/await`; Flask routes call service functions via `asyncio.run()`.

**Tech Stack:** Python 3.8+, Flask 3.0, Flask-CORS 4.0, sofascore-wrapper 1.0.0, pytest

## Global Constraints

- All `sofascore-wrapper` calls go in `services/sofascore.py` only — never in routes or models
- Response shapes are `@dataclass` instances in `models/responses.py`; routes serialize with `dataclasses.asdict()` then `jsonify()`
- Service errors are raised as `ServiceError(message, http_status)`; routes catch them and return JSON error responses
- 1–3 line comments per module/class/function (the why, not the what); no inline comments unless non-obvious
- All test files live in `stats-analyst/backend/tests/`
- Run tests: `pytest stats-analyst/backend/tests/ -v`
- Run server: `cd stats-analyst/backend && python app.py` (port 5000)

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `stats-analyst/backend/app.py` | Replace | Flask app factory; creates app, registers CORS and blueprint |
| `stats-analyst/backend/routes/api.py` | Create | All route handlers; delegates to service; catches ServiceError |
| `stats-analyst/backend/routes/__init__.py` | Create | Empty package marker |
| `stats-analyst/backend/services/sofascore.py` | Create | All sofascore-wrapper calls; async functions; raises ServiceError on failure |
| `stats-analyst/backend/services/__init__.py` | Create | Empty package marker |
| `stats-analyst/backend/models/responses.py` | Create | @dataclass response shapes for every endpoint |
| `stats-analyst/backend/models/__init__.py` | Create | Empty package marker |
| `stats-analyst/backend/requirements.txt` | Replace | Flask==3.0.0, Flask-CORS==4.0.0, sofascore-wrapper==1.0.0, pytest==8.0.0 |
| `stats-analyst/backend/requests.http` | Replace | HTTP examples for every endpoint |
| `stats-analyst/backend/tests/__init__.py` | Create | Empty package marker |
| `stats-analyst/backend/tests/test_models.py` | Create | Unit tests for response model serialization |
| `stats-analyst/backend/tests/test_routes.py` | Create | Integration tests for all routes (mocked service) |
| `stats-analyst/README.md` | Replace | Structure, run instructions, all endpoints, response shapes |

---

### Task 1: Response Models

**Files:**
- Create: `stats-analyst/backend/models/__init__.py`
- Create: `stats-analyst/backend/models/responses.py`
- Create: `stats-analyst/backend/tests/__init__.py`
- Create: `stats-analyst/backend/tests/test_models.py`

**Interfaces:**
- Produces:
  - `SearchResult(id: int, name: str, country: str, type: str, logo: str)`
  - `SearchResponse(results: list[SearchResult])`
  - `StatPair(team: float, opponent: float)`
  - `MatchStats(corners: StatPair, yellow_cards: StatPair, red_cards: StatPair, possession: StatPair, shots: StatPair, shots_on_target: StatPair, fouls: StatPair, offsides: StatPair)`
  - `MatchTeam(id: int, name: str, score: int | None)`
  - `MatchEntry(id: int, date: int, tournament: str, home: MatchTeam, away: MatchTeam, stats: MatchStats)`
  - `EntitySummary(matches_played: int, avg_corners: float, avg_yellow_cards: float, avg_red_cards: float, avg_possession: float, avg_shots: float, avg_shots_on_target: float, avg_fouls: float, avg_offsides: float)`
  - `EntityInfo(id: int, name: str, logo: str)`
  - `EntityStatsResponse(entity: EntityInfo, summary: EntitySummary, matches: list[MatchEntry])`
  - `LiveMatch(id: int, tournament: str, minute: int, home: MatchTeam, away: MatchTeam)`
  - `LiveResponse(matches: list[LiveMatch])`
  - `UpcomingMatch(id: int, tournament: str, kickoff: int, home: MatchTeam, away: MatchTeam)`
  - `UpcomingResponse(date: str, matches: list[UpcomingMatch])`
  - `TournamentFixturesResponse(tournament_id: int, round: int, matches: list[UpcomingMatch])`

- [ ] **Step 1: Write the failing test**

Create `stats-analyst/backend/tests/__init__.py` (empty) and `stats-analyst/backend/tests/test_models.py`:

```python
# Verifies dataclass serialization produces the exact JSON shapes the spec requires.
import dataclasses
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from models.responses import (
    SearchResult, SearchResponse,
    StatPair, MatchStats, MatchTeam, MatchEntry,
    EntityInfo, EntitySummary, EntityStatsResponse,
    LiveMatch, LiveResponse,
    UpcomingMatch, UpcomingResponse,
    TournamentFixturesResponse,
)


def test_search_response_serializes():
    result = SearchResult(id=16, name="Benfica", country="Portugal", type="team", logo="https://logo")
    response = SearchResponse(results=[result])
    d = dataclasses.asdict(response)
    assert d == {"results": [{"id": 16, "name": "Benfica", "country": "Portugal", "type": "team", "logo": "https://logo"}]}


def test_entity_stats_response_serializes():
    stat = StatPair(team=7.0, opponent=3.0)
    match_stats = MatchStats(
        corners=stat, yellow_cards=StatPair(1.0, 2.0), red_cards=StatPair(0.0, 0.0),
        possession=StatPair(62.0, 38.0), shots=StatPair(15.0, 8.0),
        shots_on_target=StatPair(6.0, 2.0), fouls=StatPair(11.0, 14.0), offsides=StatPair(3.0, 1.0)
    )
    match = MatchEntry(
        id=123, date=1700000000, tournament="Champions League",
        home=MatchTeam(id=16, name="Benfica", score=2),
        away=MatchTeam(id=36, name="Porto", score=1),
        stats=match_stats
    )
    summary = EntitySummary(
        matches_played=1, avg_corners=7.0, avg_yellow_cards=1.0, avg_red_cards=0.0,
        avg_possession=62.0, avg_shots=15.0, avg_shots_on_target=6.0, avg_fouls=11.0, avg_offsides=3.0
    )
    response = EntityStatsResponse(
        entity=EntityInfo(id=16, name="Benfica", logo="https://logo"),
        summary=summary, matches=[match]
    )
    d = dataclasses.asdict(response)
    assert d["entity"]["id"] == 16
    assert d["summary"]["matches_played"] == 1
    assert d["matches"][0]["stats"]["corners"] == {"team": 7.0, "opponent": 3.0}


def test_live_response_serializes():
    match = LiveMatch(id=99, tournament="Premier League", minute=67,
                      home=MatchTeam(id=1, name="Arsenal", score=1),
                      away=MatchTeam(id=2, name="Chelsea", score=1))
    d = dataclasses.asdict(LiveResponse(matches=[match]))
    assert d["matches"][0]["minute"] == 67


def test_upcoming_response_serializes():
    match = UpcomingMatch(id=11, tournament="La Liga", kickoff=1750000000,
                          home=MatchTeam(id=3, name="Barcelona", score=None),
                          away=MatchTeam(id=4, name="Real Madrid", score=None))
    d = dataclasses.asdict(UpcomingResponse(date="2026-06-26", matches=[match]))
    assert d["date"] == "2026-06-26"
    assert d["matches"][0]["home"]["name"] == "Barcelona"


def test_tournament_fixtures_response_serializes():
    match = UpcomingMatch(id=55, tournament="UCL", kickoff=1750100000,
                          home=MatchTeam(id=10, name="Liverpool", score=None),
                          away=MatchTeam(id=11, name="Man City", score=None))
    d = dataclasses.asdict(TournamentFixturesResponse(tournament_id=7, round=34, matches=[match]))
    assert d["tournament_id"] == 7
    assert d["round"] == 34
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd stats-analyst/backend
pytest tests/test_models.py -v
```

Expected: `ImportError: No module named 'models'`

- [ ] **Step 3: Create package markers and models**

Create `stats-analyst/backend/models/__init__.py` (empty file).

Create `stats-analyst/backend/models/responses.py`:

```python
# Response dataclasses for every API endpoint.
# Routes serialize these with dataclasses.asdict() then jsonify() — no manual dicts anywhere.
from dataclasses import dataclass
from typing import Optional


@dataclass
class SearchResult:
    id: int
    name: str
    country: str
    type: str  # "team" or "nation"
    logo: str


@dataclass
class SearchResponse:
    results: list


@dataclass
class StatPair:
    # Stat value split between the queried team and their opponent in a match.
    team: float
    opponent: float


@dataclass
class MatchStats:
    corners: StatPair
    yellow_cards: StatPair
    red_cards: StatPair
    possession: StatPair
    shots: StatPair
    shots_on_target: StatPair
    fouls: StatPair
    offsides: StatPair


@dataclass
class MatchTeam:
    id: int
    name: str
    score: Optional[int]


@dataclass
class MatchEntry:
    id: int
    date: int
    tournament: str
    home: MatchTeam
    away: MatchTeam
    stats: MatchStats


@dataclass
class EntityInfo:
    id: int
    name: str
    logo: str


@dataclass
class EntitySummary:
    # Averaged stats across the returned match list for quick betting reference.
    matches_played: int
    avg_corners: float
    avg_yellow_cards: float
    avg_red_cards: float
    avg_possession: float
    avg_shots: float
    avg_shots_on_target: float
    avg_fouls: float
    avg_offsides: float


@dataclass
class EntityStatsResponse:
    entity: EntityInfo
    summary: EntitySummary
    matches: list


@dataclass
class LiveMatch:
    id: int
    tournament: str
    minute: int
    home: MatchTeam
    away: MatchTeam


@dataclass
class LiveResponse:
    matches: list


@dataclass
class UpcomingMatch:
    id: int
    tournament: str
    kickoff: int
    home: MatchTeam
    away: MatchTeam


@dataclass
class UpcomingResponse:
    date: str
    matches: list


@dataclass
class TournamentFixturesResponse:
    tournament_id: int
    round: int
    matches: list
```

- [ ] **Step 4: Run test to verify it passes**

```bash
cd stats-analyst/backend
pytest tests/test_models.py -v
```

Expected: all 5 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add stats-analyst/backend/models/ stats-analyst/backend/tests/
git commit -m "feat(stats-analyst): add response dataclasses and model tests"
```

---

### Task 2: Service Layer

**Files:**
- Create: `stats-analyst/backend/services/__init__.py`
- Create: `stats-analyst/backend/services/sofascore.py`

**Interfaces:**
- Consumes: All dataclasses from `models/responses.py` (Task 1)
- Produces:
  - `class ServiceError(Exception)` with `message: str`, `http_status: int`
  - `async def search(api, q: str) -> SearchResponse`
  - `async def get_entity_stats(api, entity_id: int, limit: int, tournament_id: int | None) -> EntityStatsResponse`
  - `async def get_live_matches(api) -> LiveResponse`
  - `async def get_upcoming_matches(api, date: str | None) -> UpcomingResponse`
  - `async def get_tournament_fixtures(api, tournament_id: int) -> TournamentFixturesResponse`

> **Note on testing the service layer:** The service calls `sofascore-wrapper` which hits the live SofaScore API via a headless browser. Unit tests for the service are integration tests by nature — they are covered in Task 4 (route integration tests with mocked service). Here we verify the error handling path only.

- [ ] **Step 1: Write the failing test for ServiceError**

Add to `stats-analyst/backend/tests/test_models.py`:

```python
def test_service_error_attributes():
    import sys, os
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
    from services.sofascore import ServiceError
    err = ServiceError("not found", 404)
    assert err.message == "not found"
    assert err.http_status == 404
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd stats-analyst/backend
pytest tests/test_models.py::test_service_error_attributes -v
```

Expected: `ImportError: No module named 'services'`

- [ ] **Step 3: Create package marker and service**

Create `stats-analyst/backend/services/__init__.py` (empty file).

Create `stats-analyst/backend/services/sofascore.py`:

```python
# Single integration point for the sofascore-wrapper library.
# All async wrapper calls live here; callers get typed response dataclasses back.
import asyncio
from datetime import date as _date
from sofascore import SofascoreAPI, Search, Team, Match, League

from models.responses import (
    SearchResult, SearchResponse,
    StatPair, MatchStats, MatchTeam, MatchEntry,
    EntityInfo, EntitySummary, EntityStatsResponse,
    LiveMatch, LiveResponse,
    UpcomingMatch, UpcomingResponse,
    TournamentFixturesResponse,
)


class ServiceError(Exception):
    # Raised when the wrapper fails; routes map this to an HTTP error response.
    def __init__(self, message: str, http_status: int = 500):
        super().__init__(message)
        self.message = message
        self.http_status = http_status


async def search(api: SofascoreAPI, q: str) -> SearchResponse:
    # Searches teams and national teams by name; filters to football only.
    try:
        results_raw = await Search(api, q).search_teams(sport="football")
        results = [
            SearchResult(
                id=r.get("id") or r.get("team", {}).get("id"),
                name=r.get("name") or r.get("team", {}).get("name", ""),
                country=_safe_country(r),
                type="nation" if _is_national(r) else "team",
                logo=f"https://api.sofascore.com/api/v1/team/{r.get('id') or r.get('team', {}).get('id')}/image",
            )
            for r in (results_raw or [])
        ]
        return SearchResponse(results=results)
    except Exception as exc:
        raise ServiceError(str(exc), 502) from exc


async def get_entity_stats(
    api: SofascoreAPI, entity_id: int, limit: int = 10, tournament_id: int = None
) -> EntityStatsResponse:
    # Fetches last `limit` matches for a team/nation, optionally filtered by tournament,
    # then aggregates per-stat averages for betting analysis.
    try:
        team_obj = Team(api, entity_id)
        team_info = await team_obj.get_team()
        fixtures_raw = await team_obj.last_fixtures()

        # Filter by tournament if requested
        if tournament_id is not None:
            fixtures_raw = [
                f for f in (fixtures_raw or [])
                if _tournament_id_of(f) == tournament_id
            ]

        fixtures_raw = (fixtures_raw or [])[:limit]

        matches = []
        for fixture in fixtures_raw:
            match_id = _match_id(fixture)
            if not match_id:
                continue
            try:
                stats_raw = await Match(api, match_id).stats()
                match_entry = _build_match_entry(fixture, stats_raw, entity_id)
                matches.append(match_entry)
            except Exception:
                # Skip matches where stats are unavailable (e.g. postponed)
                continue

        summary = _compute_summary(matches)
        entity = EntityInfo(
            id=entity_id,
            name=_safe_get(team_info, "name", ""),
            logo=f"https://api.sofascore.com/api/v1/team/{entity_id}/image",
        )
        return EntityStatsResponse(entity=entity, summary=summary, matches=matches)
    except ServiceError:
        raise
    except Exception as exc:
        raise ServiceError(str(exc), 502) from exc


async def get_live_matches(api: SofascoreAPI) -> LiveResponse:
    # Returns all football matches currently being played.
    try:
        raw = await Match(api).live_games()
        matches = [_build_live_match(m) for m in (raw or []) if _is_football(m)]
        return LiveResponse(matches=matches)
    except Exception as exc:
        raise ServiceError(str(exc), 502) from exc


async def get_upcoming_matches(api: SofascoreAPI, date: str = None) -> UpcomingResponse:
    # Returns football fixtures for a given date (defaults to today).
    try:
        target_date = date or str(_date.today())
        raw = await Match(api).games_by_date(sport="football", date=target_date)
        events = raw if isinstance(raw, list) else raw.get("events", [])
        matches = [_build_upcoming_match(m) for m in (events or [])]
        return UpcomingResponse(date=target_date, matches=matches)
    except Exception as exc:
        raise ServiceError(str(exc), 502) from exc


async def get_tournament_fixtures(api: SofascoreAPI, tournament_id: int) -> TournamentFixturesResponse:
    # Returns the current-round fixtures for a tournament/cup.
    try:
        league_obj = League(api, tournament_id)
        raw = await league_obj.next_fixtures()
        events = raw if isinstance(raw, list) else raw.get("events", [])
        round_num = _safe_get(raw, "round", 0) if isinstance(raw, dict) else 0
        matches = [_build_upcoming_match(m) for m in (events or [])]
        return TournamentFixturesResponse(tournament_id=tournament_id, round=round_num, matches=matches)
    except Exception as exc:
        raise ServiceError(str(exc), 502) from exc


# --- Private helpers ---

def _safe_get(obj, key, default=None):
    if isinstance(obj, dict):
        return obj.get(key, default)
    return getattr(obj, key, default)


def _safe_country(r):
    country = r.get("country") or r.get("team", {}).get("country", {})
    if isinstance(country, dict):
        return country.get("name", "")
    return str(country) if country else ""


def _is_national(r):
    # National teams have a "national" flag or no "shortName" in some API variants
    return bool(r.get("national") or r.get("team", {}).get("national"))


def _is_football(m):
    sport = _safe_get(m, "sport") or _safe_get(m.get("tournament", {}), "sport", "")
    if isinstance(sport, dict):
        sport = sport.get("name", "")
    return str(sport).lower() in ("football", "soccer", "")


def _match_id(fixture):
    return _safe_get(fixture, "id") or _safe_get(fixture, "match", {}).get("id")


def _tournament_id_of(fixture):
    t = _safe_get(fixture, "tournament") or {}
    if isinstance(t, dict):
        return t.get("id")
    return getattr(t, "id", None)


def _build_match_entry(fixture, stats_raw, entity_id: int) -> MatchEntry:
    home_id = _safe_get(_safe_get(fixture, "homeTeam", {}), "id")
    away_id = _safe_get(_safe_get(fixture, "awayTeam", {}), "id")
    is_home = home_id == entity_id
    parsed = _parse_stats(stats_raw, is_home)
    tournament_name = _safe_get(_safe_get(fixture, "tournament", {}), "name", "")
    return MatchEntry(
        id=_match_id(fixture),
        date=_safe_get(fixture, "startTimestamp", 0),
        tournament=tournament_name,
        home=MatchTeam(
            id=home_id,
            name=_safe_get(_safe_get(fixture, "homeTeam", {}), "name", ""),
            score=_safe_get(_safe_get(fixture, "homeScore", {}), "current"),
        ),
        away=MatchTeam(
            id=away_id,
            name=_safe_get(_safe_get(fixture, "awayTeam", {}), "name", ""),
            score=_safe_get(_safe_get(fixture, "awayScore", {}), "current"),
        ),
        stats=parsed,
    )


def _parse_stats(stats_raw, is_home: bool) -> MatchStats:
    # Walks the nested stats structure from sofascore-wrapper and maps to StatPair fields.
    acc = {k: [0, 0] for k in ("corners", "yellow_cards", "red_cards", "possession", "shots", "shots_on_target", "fouls", "offsides")}
    try:
        for period in (stats_raw or []):
            groups = period.get("groups", []) if isinstance(period, dict) else getattr(period, "groups", [])
            for group in groups:
                items = group.get("statisticsItems", []) if isinstance(group, dict) else getattr(group, "statistics_items", [])
                for item in items:
                    name = (item.get("name", "") if isinstance(item, dict) else getattr(item, "name", "")).lower()
                    h = int(item.get("home", 0) if isinstance(item, dict) else getattr(item, "home", 0) or 0)
                    a = int(item.get("away", 0) if isinstance(item, dict) else getattr(item, "away", 0) or 0)
                    team_val, opp_val = (h, a) if is_home else (a, h)
                    if "corner" in name:
                        acc["corners"][0] += team_val; acc["corners"][1] += opp_val
                    elif "yellow card" in name:
                        acc["yellow_cards"][0] += team_val; acc["yellow_cards"][1] += opp_val
                    elif "red card" in name:
                        acc["red_cards"][0] += team_val; acc["red_cards"][1] += opp_val
                    elif "possession" in name:
                        acc["possession"] = [team_val, opp_val]
                    elif name == "total shots":
                        acc["shots"][0] += team_val; acc["shots"][1] += opp_val
                    elif "shots on target" in name:
                        acc["shots_on_target"][0] += team_val; acc["shots_on_target"][1] += opp_val
                    elif "foul" in name:
                        acc["fouls"][0] += team_val; acc["fouls"][1] += opp_val
                    elif "offside" in name:
                        acc["offsides"][0] += team_val; acc["offsides"][1] += opp_val
    except Exception:
        pass
    return MatchStats(**{k: StatPair(team=float(v[0]), opponent=float(v[1])) for k, v in acc.items()})


def _compute_summary(matches: list) -> EntitySummary:
    # Computes per-stat averages across all returned matches for the summary block.
    n = len(matches)
    if n == 0:
        return EntitySummary(0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0)
    def avg(field):
        return round(sum(getattr(m.stats, field).team for m in matches) / n, 2)
    return EntitySummary(
        matches_played=n,
        avg_corners=avg("corners"),
        avg_yellow_cards=avg("yellow_cards"),
        avg_red_cards=avg("red_cards"),
        avg_possession=avg("possession"),
        avg_shots=avg("shots"),
        avg_shots_on_target=avg("shots_on_target"),
        avg_fouls=avg("fouls"),
        avg_offsides=avg("offsides"),
    )


def _build_live_match(m) -> LiveMatch:
    return LiveMatch(
        id=_safe_get(m, "id"),
        tournament=_safe_get(_safe_get(m, "tournament", {}), "name", ""),
        minute=_safe_get(_safe_get(m, "time", {}), "currentPeriodStartTimestamp", 0),
        home=MatchTeam(
            id=_safe_get(_safe_get(m, "homeTeam", {}), "id"),
            name=_safe_get(_safe_get(m, "homeTeam", {}), "name", ""),
            score=_safe_get(_safe_get(m, "homeScore", {}), "current"),
        ),
        away=MatchTeam(
            id=_safe_get(_safe_get(m, "awayTeam", {}), "id"),
            name=_safe_get(_safe_get(m, "awayTeam", {}), "name", ""),
            score=_safe_get(_safe_get(m, "awayScore", {}), "current"),
        ),
    )


def _build_upcoming_match(m) -> UpcomingMatch:
    return UpcomingMatch(
        id=_safe_get(m, "id"),
        tournament=_safe_get(_safe_get(m, "tournament", {}), "name", ""),
        kickoff=_safe_get(m, "startTimestamp", 0),
        home=MatchTeam(id=_safe_get(_safe_get(m, "homeTeam", {}), "id"),
                       name=_safe_get(_safe_get(m, "homeTeam", {}), "name", ""),
                       score=None),
        away=MatchTeam(id=_safe_get(_safe_get(m, "awayTeam", {}), "id"),
                       name=_safe_get(_safe_get(m, "awayTeam", {}), "name", ""),
                       score=None),
    )
```

- [ ] **Step 4: Run test to verify it passes**

```bash
cd stats-analyst/backend
pytest tests/test_models.py::test_service_error_attributes -v
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add stats-analyst/backend/services/
git commit -m "feat(stats-analyst): add sofascore service layer"
```

---

### Task 3: Flask App + Routes

**Files:**
- Replace: `stats-analyst/backend/app.py`
- Create: `stats-analyst/backend/routes/__init__.py`
- Create: `stats-analyst/backend/routes/api.py`

**Interfaces:**
- Consumes:
  - `ServiceError` from `services.sofascore`
  - All service functions: `search`, `get_entity_stats`, `get_live_matches`, `get_upcoming_matches`, `get_tournament_fixtures`
  - `SofascoreAPI` from `sofascore`
- Produces: Flask app on `http://localhost:5000` with endpoints:
  - `GET /api/health`
  - `GET /api/search?q=<name>`
  - `GET /api/entity/<int:entity_id>/stats?limit=10&tournament_id=<opt>`
  - `GET /api/live`
  - `GET /api/upcoming?date=<opt>`
  - `GET /api/tournament/<int:tournament_id>/fixtures`

- [ ] **Step 1: Write the failing route tests**

Create `stats-analyst/backend/tests/test_routes.py`:

```python
# Integration tests for all API routes with the service layer mocked.
# Tests verify routing, parameter passing, and error handling — not SofaScore data.
import asyncio
import dataclasses
import pytest
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from unittest.mock import patch, AsyncMock
from app import create_app
from models.responses import (
    SearchResult, SearchResponse,
    EntityInfo, EntitySummary, EntityStatsResponse,
    LiveResponse, UpcomingResponse, TournamentFixturesResponse,
)
from services.sofascore import ServiceError


@pytest.fixture
def client():
    app = create_app()
    app.config["TESTING"] = True
    with app.test_client() as c:
        yield c


def test_health(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.get_json()["status"] == "healthy"


def test_search_returns_results(client):
    mock_response = SearchResponse(results=[
        SearchResult(id=16, name="Benfica", country="Portugal", type="team", logo="https://logo")
    ])
    with patch("routes.api.sofascore_service.search", new=AsyncMock(return_value=mock_response)):
        resp = client.get("/api/search?q=Benfica")
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["results"][0]["name"] == "Benfica"


def test_search_missing_q(client):
    resp = client.get("/api/search")
    assert resp.status_code == 400
    assert "q" in resp.get_json()["error"].lower()


def test_entity_stats(client):
    mock_response = EntityStatsResponse(
        entity=EntityInfo(id=16, name="Benfica", logo="https://logo"),
        summary=EntitySummary(1, 7.0, 1.0, 0.0, 62.0, 15.0, 6.0, 11.0, 3.0),
        matches=[]
    )
    with patch("routes.api.sofascore_service.get_entity_stats", new=AsyncMock(return_value=mock_response)):
        resp = client.get("/api/entity/16/stats?limit=5")
    assert resp.status_code == 200
    assert resp.get_json()["entity"]["id"] == 16


def test_entity_stats_default_limit(client):
    mock_response = EntityStatsResponse(
        entity=EntityInfo(id=16, name="Benfica", logo="https://logo"),
        summary=EntitySummary(10, 6.0, 1.8, 0.1, 58.0, 14.0, 5.0, 12.0, 2.0),
        matches=[]
    )
    with patch("routes.api.sofascore_service.get_entity_stats", new=AsyncMock(return_value=mock_response)) as mock_fn:
        resp = client.get("/api/entity/16/stats")
    assert resp.status_code == 200


def test_live(client):
    with patch("routes.api.sofascore_service.get_live_matches", new=AsyncMock(return_value=LiveResponse(matches=[]))):
        resp = client.get("/api/live")
    assert resp.status_code == 200
    assert "matches" in resp.get_json()


def test_upcoming_default_date(client):
    with patch("routes.api.sofascore_service.get_upcoming_matches", new=AsyncMock(return_value=UpcomingResponse(date="2026-06-26", matches=[]))):
        resp = client.get("/api/upcoming")
    assert resp.status_code == 200
    assert "date" in resp.get_json()


def test_tournament_fixtures(client):
    mock_response = TournamentFixturesResponse(tournament_id=7, round=34, matches=[])
    with patch("routes.api.sofascore_service.get_tournament_fixtures", new=AsyncMock(return_value=mock_response)):
        resp = client.get("/api/tournament/7/fixtures")
    assert resp.status_code == 200
    assert resp.get_json()["tournament_id"] == 7


def test_service_error_returns_http_status(client):
    with patch("routes.api.sofascore_service.search", new=AsyncMock(side_effect=ServiceError("not found", 404))):
        resp = client.get("/api/search?q=xyz")
    assert resp.status_code == 404
    assert resp.get_json()["error"] == "not found"
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd stats-analyst/backend
pytest tests/test_routes.py -v
```

Expected: `ImportError: cannot import name 'create_app' from 'app'`

- [ ] **Step 3: Create routes package marker and routes file**

Create `stats-analyst/backend/routes/__init__.py` (empty file).

Create `stats-analyst/backend/routes/api.py`:

```python
# Thin route handlers for the stats-analyst API.
# Each handler calls a service function and serializes the result; no logic lives here.
import asyncio
import dataclasses
import logging
from flask import Blueprint, jsonify, request
from sofascore import SofascoreAPI

import services.sofascore as sofascore_service
from services.sofascore import ServiceError

logger = logging.getLogger(__name__)
bp = Blueprint("api", __name__, url_prefix="/api")


def _run(coro):
    # Runs an async service coroutine from a synchronous Flask route.
    api = SofascoreAPI()
    try:
        return asyncio.run(coro(api))
    finally:
        asyncio.run(api.close())


@bp.route("/health")
def health():
    return jsonify({"status": "healthy"})


@bp.route("/search")
def search():
    q = request.args.get("q", "").strip()
    if not q:
        return jsonify({"error": "query param 'q' is required"}), 400
    try:
        result = _run(lambda api: sofascore_service.search(api, q))
        return jsonify(dataclasses.asdict(result))
    except ServiceError as e:
        return jsonify({"error": e.message}), e.http_status
    except Exception as e:
        logger.exception("Unexpected error in /search")
        return jsonify({"error": "internal server error"}), 500


@bp.route("/entity/<int:entity_id>/stats")
def entity_stats(entity_id):
    try:
        limit = int(request.args.get("limit", 10))
        tournament_id = request.args.get("tournament_id")
        tournament_id = int(tournament_id) if tournament_id else None
        result = _run(lambda api: sofascore_service.get_entity_stats(api, entity_id, limit, tournament_id))
        return jsonify(dataclasses.asdict(result))
    except ServiceError as e:
        return jsonify({"error": e.message}), e.http_status
    except Exception as e:
        logger.exception("Unexpected error in /entity/stats")
        return jsonify({"error": "internal server error"}), 500


@bp.route("/live")
def live():
    try:
        result = _run(lambda api: sofascore_service.get_live_matches(api))
        return jsonify(dataclasses.asdict(result))
    except ServiceError as e:
        return jsonify({"error": e.message}), e.http_status
    except Exception as e:
        logger.exception("Unexpected error in /live")
        return jsonify({"error": "internal server error"}), 500


@bp.route("/upcoming")
def upcoming():
    try:
        date = request.args.get("date")
        result = _run(lambda api: sofascore_service.get_upcoming_matches(api, date))
        return jsonify(dataclasses.asdict(result))
    except ServiceError as e:
        return jsonify({"error": e.message}), e.http_status
    except Exception as e:
        logger.exception("Unexpected error in /upcoming")
        return jsonify({"error": "internal server error"}), 500


@bp.route("/tournament/<int:tournament_id>/fixtures")
def tournament_fixtures(tournament_id):
    try:
        result = _run(lambda api: sofascore_service.get_tournament_fixtures(api, tournament_id))
        return jsonify(dataclasses.asdict(result))
    except ServiceError as e:
        return jsonify({"error": e.message}), e.http_status
    except Exception as e:
        logger.exception("Unexpected error in /tournament/fixtures")
        return jsonify({"error": "internal server error"}), 500
```

- [ ] **Step 4: Replace `app.py`**

Replace `stats-analyst/backend/app.py` with:

```python
# Flask app factory for the stats-analyst backend.
# Registers CORS and the api blueprint; run directly to start the dev server.
import logging
from flask import Flask
from flask_cors import CORS
from routes.api import bp


def create_app():
    app = Flask(__name__)
    CORS(app)
    app.register_blueprint(bp)
    logging.basicConfig(level=logging.INFO)
    return app


if __name__ == "__main__":
    create_app().run(debug=True, host="0.0.0.0", port=5000)
```

- [ ] **Step 5: Run tests to verify they pass**

```bash
cd stats-analyst/backend
pytest tests/test_routes.py tests/test_models.py -v
```

Expected: all tests PASS.

- [ ] **Step 6: Commit**

```bash
git add stats-analyst/backend/app.py stats-analyst/backend/routes/
git commit -m "feat(stats-analyst): add Flask app factory and route handlers"
```

---

### Task 4: requirements.txt + requests.http

**Files:**
- Replace: `stats-analyst/backend/requirements.txt`
- Replace: `stats-analyst/backend/requests.http`

**Interfaces:**
- Consumes: all endpoints from Task 3

- [ ] **Step 1: Replace requirements.txt**

Replace `stats-analyst/backend/requirements.txt` with:

```
Flask==3.0.0
Flask-CORS==4.0.0
sofascore-wrapper==1.0.0
pytest==8.0.0
```

- [ ] **Step 2: Replace requests.http**

Replace `stats-analyst/backend/requests.http` with:

```http
# Stats Analyst API — HTTP Examples
# Start backend: cd stats-analyst/backend && python app.py

### Health check
GET http://localhost:5000/api/health

###

### Search for a team by name
GET http://localhost:5000/api/search?q=Benfica

###

### Search for a national team
GET http://localhost:5000/api/search?q=Portugal

###

### Search — missing q param (expects 400)
GET http://localhost:5000/api/search

###

### Get last 10 matches + stats for Benfica (id=16)
GET http://localhost:5000/api/entity/16/stats

###

### Get last 5 matches for Benfica
GET http://localhost:5000/api/entity/16/stats?limit=5

###

### Get last 10 matches for Benfica in Champions League (tournament_id=7)
GET http://localhost:5000/api/entity/16/stats?tournament_id=7

###

### Get last 10 matches for Porto (id=36)
GET http://localhost:5000/api/entity/36/stats

###

### Get last 10 matches for Portugal national team (id=4704)
GET http://localhost:5000/api/entity/4704/stats

###

### Get all live football matches right now
GET http://localhost:5000/api/live

###

### Get today's upcoming football fixtures
GET http://localhost:5000/api/upcoming

###

### Get upcoming fixtures for a specific date
GET http://localhost:5000/api/upcoming?date=2026-07-01

###

### Get current-round fixtures for Champions League (tournament_id=7)
GET http://localhost:5000/api/tournament/7/fixtures

###

### Get current-round fixtures for Premier League (tournament_id=17)
GET http://localhost:5000/api/tournament/17/fixtures
```

- [ ] **Step 3: Verify install works**

```bash
cd stats-analyst/backend
pip install -r requirements.txt
```

Expected: all packages install without error.

- [ ] **Step 4: Commit**

```bash
git add stats-analyst/backend/requirements.txt stats-analyst/backend/requests.http
git commit -m "feat(stats-analyst): update requirements and add HTTP examples"
```

---

### Task 5: README.md

**Files:**
- Replace: `stats-analyst/README.md`

**Interfaces:**
- Consumes: all endpoints from Tasks 3–4

- [ ] **Step 1: Replace README.md**

Replace `stats-analyst/README.md` with:

````markdown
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
````

- [ ] **Step 2: Commit**

```bash
git add stats-analyst/README.md
git commit -m "docs(stats-analyst): replace README with new structure and endpoint reference"
```
