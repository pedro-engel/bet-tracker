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
