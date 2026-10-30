# Thin route handlers for the stats-analyst API.
# Each handler calls a service function and serializes the result; no logic lives here.
# sofascore import is deferred to _run() so the module is importable without the package installed.
import asyncio
import dataclasses
import logging
from flask import Blueprint, jsonify, request

import services.sofascore as sofascore_service
from services.sofascore import ServiceError

logger = logging.getLogger(__name__)
bp = Blueprint("api", __name__, url_prefix="/api")


def _run(coro):
    # Single event loop per request to avoid double-loop conflicts from asyncio.run() + api.close().
    # SofascoreAPI is imported lazily; falls back to None so tests can run without the package.
    async def _inner():
        try:
            from sofascore_wrapper.api import SofascoreAPI
            api = SofascoreAPI()
        except ImportError:
            api = None
        try:
            return await coro(api)
        finally:
            if api is not None:
                await api.close()
    return asyncio.run(_inner())


@bp.route("/health")
def health():
    # Simple liveness check — no dependencies queried.
    return jsonify({"status": "healthy"})


@bp.route("/search")
def search():
    # Validates the query param and delegates to the search service.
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
    # Parses optional limit/tournament_id params and fetches aggregated match stats.
    try:
        limit = int(request.args.get("limit", 10))
        tournament_id = request.args.get("tournament_id")
        tournament_id = int(tournament_id) if tournament_id else None
    except ValueError:
        return jsonify({"error": "limit and tournament_id must be integers"}), 400
    if limit < 1 or limit > 50:
        return jsonify({"error": "limit must be between 1 and 50"}), 400
    try:
        result = _run(lambda api: sofascore_service.get_entity_stats(api, entity_id, limit, tournament_id))
        return jsonify(dataclasses.asdict(result))
    except ServiceError as e:
        return jsonify({"error": e.message}), e.http_status
    except Exception as e:
        logger.exception("Unexpected error in /entity/stats")
        return jsonify({"error": "internal server error"}), 500


@bp.route("/live")
def live():
    # Returns all football matches currently in progress.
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
    # Returns fixtures for the given date (or today if omitted).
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
    # Returns the current-round fixtures for the specified tournament.
    try:
        result = _run(lambda api: sofascore_service.get_tournament_fixtures(api, tournament_id))
        return jsonify(dataclasses.asdict(result))
    except ServiceError as e:
        return jsonify({"error": e.message}), e.http_status
    except Exception as e:
        logger.exception("Unexpected error in /tournament/fixtures")
        return jsonify({"error": "internal server error"}), 500
