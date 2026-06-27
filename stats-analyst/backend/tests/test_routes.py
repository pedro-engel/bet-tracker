# Integration tests for all API routes with the service layer mocked.
# Tests verify routing, parameter passing, and error handling — not SofaScore data.
import asyncio
import dataclasses
import pytest
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from unittest.mock import patch, AsyncMock, ANY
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
    mock_fn.assert_called_once_with(ANY, 16, 10, None)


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
