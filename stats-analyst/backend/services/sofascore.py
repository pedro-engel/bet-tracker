# Single integration point for the sofascore-wrapper library.
# All async wrapper calls live here; callers get typed response dataclasses back.
# sofascore imports are deferred to call-time so ServiceError is testable without the package.
import asyncio
import json
import logging
from datetime import date as _date
from pathlib import Path
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from sofascore_wrapper.api import SofascoreAPI

logger = logging.getLogger(__name__)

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


# Path to the saved SofaScore browser session; produced by backend/capture-cookies.py.
COOKIES_PATH = Path(__file__).resolve().parent.parent / "cookies.json"

# A real browser UA so SofaScore's Cloudflare does not immediately flag the headless client.
_USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)


def _load_cookies():
    # Reads cookies.json (a Playwright storage_state object OR a bare cookie array) and
    # returns Playwright-ready cookie dicts; returns [] when the file is missing or unreadable.
    if not COOKIES_PATH.exists():
        return []
    try:
        raw = json.loads(COOKIES_PATH.read_text(encoding="utf-8"))
    except (ValueError, OSError) as exc:
        logger.warning("Could not read cookies.json: %s", exc)
        return []
    entries = raw.get("cookies", []) if isinstance(raw, dict) else raw
    cookies = []
    for entry in entries or []:
        name, value = entry.get("name"), entry.get("value")
        if not name or value is None:
            continue
        cookie = {
            "name": name,
            "value": value,
            "domain": entry.get("domain") or ".sofascore.com",
            "path": entry.get("path") or "/",
        }
        # Carry the optional flags Playwright accepts verbatim; skip sameSite, whose
        # browser-export spellings often fail add_cookies validation.
        for key in ("httpOnly", "secure"):
            if isinstance(entry.get(key), bool):
                cookie[key] = entry[key]
        cookies.append(cookie)
    return cookies


def create_api():
    # Builds a SofascoreAPI that injects the saved session cookies + a real UA into its
    # browser context (to pass Cloudflare). Returns None when the wrapper is not installed,
    # so routes keep the same None fallback used in tests.
    try:
        from sofascore_wrapper.api import SofascoreAPI
        from playwright.async_api import async_playwright
    except ImportError:
        return None

    class _CookieSofascoreAPI(SofascoreAPI):
        # Overrides browser setup to add a real UA and the cookies from cookies.json.
        async def _init_browser(self):
            if self.playwright is not None:
                return
            self.playwright = await async_playwright().start()
            self.browser = await self.playwright.chromium.launch(headless=True)
            context = await self.browser.new_context(user_agent=_USER_AGENT, locale="en-US")
            cookies = _load_cookies()
            if cookies:
                await context.add_cookies(cookies)
            else:
                logger.warning(
                    "No cookies.json found — SofaScore requests will likely be blocked (403). "
                    "Run backend/capture-cookies.py to create one."
                )
            self.page = await context.new_page()

    return _CookieSofascoreAPI()


async def search(api, q: str) -> SearchResponse:
    # Searches teams and national teams by name; filters to football only.
    from sofascore_wrapper.search import Search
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
    api, entity_id: int, limit: int = 10, tournament_id: int = None
) -> EntityStatsResponse:
    # Fetches last `limit` matches for a team/nation, optionally filtered by tournament,
    # then aggregates per-stat averages for betting analysis.
    from sofascore_wrapper.team import Team
    from sofascore_wrapper.match import Match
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


async def get_live_matches(api) -> LiveResponse:
    # Returns all football matches currently being played.
    from sofascore_wrapper.match import Match
    try:
        raw = await Match(api).live_games()
        matches = [_build_live_match(m) for m in (raw or []) if _is_football(m)]
        return LiveResponse(matches=matches)
    except Exception as exc:
        raise ServiceError(str(exc), 502) from exc


async def get_upcoming_matches(api, date: str = None) -> UpcomingResponse:
    # Returns football fixtures for a given date (defaults to today).
    from sofascore_wrapper.match import Match
    try:
        target_date = date or str(_date.today())
        raw = await Match(api).games_by_date(sport="football", date=target_date)
        events = raw if isinstance(raw, list) else raw.get("events", [])
        matches = [_build_upcoming_match(m) for m in (events or [])]
        return UpcomingResponse(date=target_date, matches=matches)
    except Exception as exc:
        raise ServiceError(str(exc), 502) from exc


async def get_tournament_fixtures(api, tournament_id: int) -> TournamentFixturesResponse:
    # Returns the current-round fixtures for a tournament/cup.
    from sofascore_wrapper.league import League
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
    # Unified attribute/key access for both dicts and wrapper objects.
    if isinstance(obj, dict):
        return obj.get(key, default)
    return getattr(obj, key, default)


def _safe_country(r):
    # Extracts country name from various response shapes the wrapper may return.
    country = r.get("country") or r.get("team", {}).get("country", {})
    if isinstance(country, dict):
        return country.get("name", "")
    return str(country) if country else ""


def _is_national(r):
    # National teams have a "national" flag or no "shortName" in some API variants.
    return bool(r.get("national") or r.get("team", {}).get("national"))


def _is_football(m):
    # Guards against non-football events leaking into live/upcoming responses.
    sport = _safe_get(m, "sport") or _safe_get(m.get("tournament", {}), "sport", "")
    if isinstance(sport, dict):
        sport = sport.get("name", "")
    return str(sport).lower() in ("football", "soccer")


def _match_id(fixture):
    # Handles both flat and nested fixture shapes from the wrapper.
    return _safe_get(fixture, "id") or _safe_get(fixture, "match", {}).get("id")


def _tournament_id_of(fixture):
    # Extracts tournament id for filtering fixtures by competition.
    t = _safe_get(fixture, "tournament") or {}
    if isinstance(t, dict):
        return t.get("id")
    return getattr(t, "id", None)


def _build_match_entry(fixture, stats_raw, entity_id: int) -> MatchEntry:
    # Assembles a typed MatchEntry from raw fixture and stats payloads.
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
    except Exception as exc:
        logger.warning("Failed to parse match statistics: %s", exc)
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
    # Maps a raw live-match dict/object to the typed LiveMatch dataclass.
    return LiveMatch(
        id=_safe_get(m, "id"),
        tournament=_safe_get(_safe_get(m, "tournament", {}), "name", ""),
        minute=_safe_get(_safe_get(m, "time", {}), "minute") or _safe_get(_safe_get(m, "time", {}), "current") or 0,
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
    # Maps a raw fixture dict/object to the typed UpcomingMatch dataclass.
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
