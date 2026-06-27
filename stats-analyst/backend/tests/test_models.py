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


def test_service_error_attributes():
    import sys, os
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
    from services.sofascore import ServiceError
    err = ServiceError("not found", 404)
    assert err.message == "not found"
    assert err.http_status == 404
