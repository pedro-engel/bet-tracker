# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## Space: stats-analyst

Soccer team statistics dashboard for analyzing corners, cards, and match data via the SofaScore API. Used for betting research.
The inspiration for this app is to something like https://www.match-analytix.com/pt 
### Running the Application

**Backend** (Python/Flask, port 5000):
```bash
cd stats-analyst/backend
pip install -r requirements.txt
python app.py
```

**Frontend** (SAP UI5, port 8080):
```bash
cd stats-analyst/frontend
python -m http.server 8080
# Open http://localhost:8080
```

Windows batch scripts are also available: `start_backend.bat` and `start_frontend.bat` in `stats-analyst/`.

There are no build tools, transpilation, or test/lint runners configured.

### Architecture

```
Frontend (SAP UI5, MVC, no build step)
    ↓ fetch() to http://localhost:5000/api/
Backend (Flask)
    ↓ sofascore-wrapper
SofaScore API
```

**Backend** (`stats-analyst/backend/app.py`):
- Three endpoints: `GET /api/health`, `GET /api/search-team?name=`, `GET /api/team/{id}/matches`
- Fetches last 10 matches per team, parses statistics (corners, cards, possession, shots, fouls, offsides) from SofaScore's nested response format
- CORS enabled; runs on `0.0.0.0:5000`

**Frontend** (`stats-analyst/frontend/`):
- SAP UI5 loaded from CDN (`https://sdk.openui5.org`), theme `sap_horizon`
- `index.html` → `index.js` bootstrapper → `view/App.view.xml` (layout) + `controller/App.controller.js` (logic)
- Single JSON model holds: `teams[]`, `matches[]`, `allMatches[]`, `selectedTeam`, and `aggregatedStats` (totals for corners/cards, avg possession)
- All statistics aggregation (totals, averages) happens client-side in `calculateAggregatedStats()`
- Home/Away/All filtering via `onFilterChange()` operates on `allMatches` to repopulate `matches`

### MCP Server

`.claude/settings.json` references an MCP SofaScore server at `C:\Pedro\projects\bet-tracker\mcp-sofascore\server.ts` (runs via Bun). This allows Claude Code to query SofaScore directly. The server is separate from the `stats-analyst/` app.

---

## Space: bet-tracker

CAP (Cloud Application Programming Model) backend written in TypeScript. Provides an OData V4 API for the bet-tracker application.
The inspiration for this app is to something like https://app.bet-analytix.com/bankrolls 

### Running the Application

```bash
cd bet-tracker
cds watch
# Serves on http://localhost:4004
```

### Architecture

```
OData V4 (via CAP runtime)
    ↓
BetTrackerService (srv/user-service.cds)
    ↓
bettracker namespace entities (db/schema.cds)
    ↓
SQLite (in-memory, dev)
```

**Service** (`bet-tracker/srv/user-service.cds`):
- `BetTrackerService` exposes all entities as full CRUD OData V4 endpoints under `/bet-tracker-service/`

**Entity responsibilities** (`bet-tracker/db/schema.cds`):

| Entity | Responsibility |
|---|---|
| `Users` | The bettor. Root of the ownership hierarchy — owns bankrolls. |
| `Bankrolls` | A named pool of money (with currency) belonging to a user. Groups bets for P&L tracking. |
| `Bets` | Core bet record. Holds stake, total odds, potential return, type (SINGLE/MULTIPLE/SYSTEM), direction (BACK/LAY), result, and timestamps. Belongs to a user, bankroll, tipster, and bookmaker. |
| `Selections` | A single pick within a bet (market type, pick label, odds, result). A MULTIPLE or SYSTEM bet has many selections. |
| `Matches` | A fixture: home team vs away team in a competition at a given time. Referenced by selections. |
| `Teams` | Lookup table for team names, referenced by matches. |
| `Competitions` | Lookup table for league/cup names with sport and country. Referenced by matches. |
| `Tipsters` | Source of the tip (person or service). Referenced by bets. |
| `Bookmakers` | Where the bet was placed. Referenced by bets. |

### CAP Rules

- You MUST search for CDS definitions, like entities, fields and services (which include HTTP endpoints) with cds-mcp, only if it fails you MAY read \*.cds files in the project.
- You MUST search for CAP docs with cds-mcp EVERY TIME you create, modify CDS models or when using APIs or the `cds` CLI from CAP. Do NOT propose, suggest or make any changes without first checking it.