# Response dataclasses for every API endpoint.
# Routes serialize these with dataclasses.asdict() then jsonify() — no manual dicts anywhere.
from dataclasses import dataclass
from typing import Optional


@dataclass
class SearchResult:
    # Top-level shape for a single team/nation search hit.
    id: int
    name: str
    country: str
    type: str  # "team" or "nation"
    logo: str


@dataclass
class SearchResponse:
    # Envelope returned by GET /api/search.
    results: list


@dataclass
class StatPair:
    # Stat value split between the queried team and their opponent in a match.
    team: float
    opponent: float


@dataclass
class MatchStats:
    # Groups all per-match stat pairs for a single match entry.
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
    # Identifies one side of a match with optional final score.
    id: int
    name: str
    score: Optional[int]


@dataclass
class MatchEntry:
    # Full record for one match in the entity stats list.
    id: int
    date: int
    tournament: str
    home: MatchTeam
    away: MatchTeam
    stats: MatchStats


@dataclass
class EntityInfo:
    # Minimal entity identity block used in the stats response header.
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
    # Envelope returned by GET /api/entity/<id>/stats.
    entity: EntityInfo
    summary: EntitySummary
    matches: list


@dataclass
class LiveMatch:
    # One currently-live football match from GET /api/live.
    id: int
    tournament: str
    minute: int
    home: MatchTeam
    away: MatchTeam


@dataclass
class LiveResponse:
    # Envelope returned by GET /api/live.
    matches: list


@dataclass
class UpcomingMatch:
    # One fixture from an upcoming or tournament fixtures query.
    id: int
    tournament: str
    kickoff: int
    home: MatchTeam
    away: MatchTeam


@dataclass
class UpcomingResponse:
    # Envelope returned by GET /api/upcoming.
    date: str
    matches: list


@dataclass
class TournamentFixturesResponse:
    # Envelope returned by GET /api/tournament/<id>/fixtures.
    tournament_id: int
    round: int
    matches: list
