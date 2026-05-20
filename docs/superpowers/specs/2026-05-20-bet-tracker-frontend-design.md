# Bet Tracker Frontend — Design Spec

**Date:** 2026-05-20
**Status:** Approved

---

## Overview

A SAP UI5 frontend for the bet-tracker CAP backend. Served by CAP from `app/bet-tracker-service/` at `http://localhost:4004`. Provides three views in a single-page tab shell: registering bets, listing/settling bets, and fully editing bets.

---

## Technology

- **Framework:** SAP UI5 loaded from CDN (`https://sdk.openui5.org`), theme `sap_horizon`
- **No build step** — plain XML views + JS controllers, same pattern as `stats-analyst/frontend`
- **Data:** `sap.ui.model.odata.v4.ODataModel` bound to `/bet-tracker-service/`
- **Served by:** CAP's built-in static file serving from `app/bet-tracker-service/`

---

## File Structure

```
bet-tracker/app/bet-tracker-service/
├── index.html                    ← UI5 bootstrap, ODataModel init, hardcoded user init
├── manifest.json                 ← UI5 app descriptor
├── controller/
│   ├── App.controller.js         ← tab navigation, shared state (userId, userName)
│   ├── RegisterBet.controller.js ← form logic, inline entity creation, createBet call
│   ├── ListBets.controller.js    ← table binding, row expand/collapse, updateBetResult call
│   └── EditBet.controller.js     ← full edit form, PATCH calls, activated from list
├── view/
│   ├── App.view.xml              ← IconTabBar shell with three tabs
│   ├── RegisterBet.view.xml      ← side-by-side HBox layout
│   ├── ListBets.view.xml         ← Table with expandable rows
│   └── EditBet.view.xml          ← full edit form with selection management
└── i18n/
    └── i18n.properties
```

---

## Hardcoded User

On app init, `App.controller.js` fetches:
```
GET /bet-tracker-service/Users?$filter=name eq 'Pedro Engel'&$top=1
```
The returned `ID` is stored on the shared JSON model as `userId`. All bet creation passes this ID. If the user is not found, an error message bar is shown and the Register tab is disabled.

---

## Tab Structure

Three tabs in `sap.m.IconTabBar`, default tab is **List Bets**.

| Key | Label | Icon |
|-----|-------|------|
| `list` | List Bets | `sap-icon://list` |
| `register` | Register Bet | `sap-icon://add` |
| `edit` | Edit Bet | `sap-icon://edit` |

The **Edit Bet** tab is hidden (visible=false) until the user clicks the edit button on a row in List Bets. Clicking Edit sets `selectedBetId` on the shared model and switches to the edit tab.

---

## Register Bet View

### Layout
`sap.m.HBox` with two panels side by side.

- **Left panel (~40% width):** Bet header fields
- **Right panel (~60% width):** Dynamic selections

### Left Panel — Bet Header Fields

| Field | Control | Notes |
|-------|---------|-------|
| Bankroll | `Select` | Loaded from `/Bankrolls?$filter=user_ID eq '{userId}'` |
| Bookmaker | `Select` + "New" button | Inline creation: appends new row to `/Bookmakers` via POST, refreshes list, auto-selects |
| Tipster | `Select` + "New" button | Default selection: Pedro Engel's tipster entry. Inline creation same as bookmaker. |
| Bet Type | `Select` | SINGLE / MULTIPLE / SYSTEM |
| Direction | `Select` | BACK (default) / LAY |
| Stake | `Input` (number) | Required |
| Placed At | `DateTimePicker` | Default: current datetime |
| Notes | `TextArea` | Optional, max 500 chars |

**Save Bet** button calls `POST /bet-tracker-service/createBet` with all fields + selections array. On success: resets form, switches to List tab, refreshes bet list.

### Right Panel — Dynamic Selections

Each selection is rendered as a `VBox` card. Selections are stored in a local JSON model array.

- **SINGLE:** exactly 1 selection (Add button hidden after 1)
- **MULTIPLE / SYSTEM:** 2 or more selections (Add button always visible)

Changing Bet Type resets selections to the appropriate minimum.

#### Per-selection fields

| Field | Control | Notes |
|-------|---------|-------|
| Match | `Select` + "New" button | Selecting "New" expands the inline match form below |
| — OR — Competition | `Select` + "New" button | For tournament-level bets; mutually exclusive with Match |
| Description | `Input` | Free text for non-match context |
| Sport | `Input` | Text |
| Market Type | `Input` | e.g. 1X2, BTTS, Asian HC |
| Pick | `Input` | e.g. Home Win, Over 2.5 |
| Odds | `Input` (number) | Required |

#### Inline Match Creation (expands within selection row)

When user clicks "+ New" next to Match, a sub-form expands inline (no dialog):

| Field | Control | Notes |
|-------|---------|-------|
| Home Team | `Select` + "New" button | New: POST to `/Teams`, refresh, auto-select |
| Away Team | `Select` + "New" button | Same as above |
| Competition | `Select` + "New" button | New: POST to `/Competitions` (name, sport, country fields shown inline) |
| Start Time | `DateTimePicker` | |

Saving the inline match form POSTs to `/Matches`, then auto-selects the new match in the parent selection row and collapses the sub-form.

#### Inline Bookmaker / Tipster / Team / Competition Creation

All follow the same pattern:
1. A "New" button next to the Select control
2. Clicking it reveals a small inline `Input` (name only for Bookmaker/Tipster/Team; name+sport+country for Competition)
3. A "Create" button POSTs the entity, refreshes the dropdown, auto-selects the new entry, hides the inline form

---

## List Bets View

### Table Columns

| Column | Content |
|--------|---------|
| Selections | Comma-joined pick labels (e.g. "Man Utd Win, Barcelona -1") |
| Type | BetType badge |
| Stake | Amount |
| Odds | totalOdds |
| Bookmaker | Name |
| Result | Colored badge (PENDING=orange, WIN=green, LOSS=red, VOID/HALF_WIN/HALF_LOSS/CANCELLED=grey) |
| Actions | Edit button (✏️) always; Expand button (▾) only for PENDING bets |

### Inline Settle (PENDING rows only)

Clicking ▾ on a PENDING row expands a sub-section below that row showing:
- Each selection's pick + market + odds
- A `Select` dropdown for result per selection (options: WIN / LOSS / VOID / HALF_WIN / HALF_LOSS / CANCELLED)
- A **Save Results** button that calls `POST /bet-tracker-service/updateBetResult`

Only one row can be expanded at a time. Saving collapses the row and refreshes the table.

### Filters

A `FilterBar` above the table with:
- Result filter (multi-select: ALL / PENDING / WIN / LOSS / VOID / HALF_WIN / HALF_LOSS / CANCELLED)
- Bookmaker filter (Select)
- Bet Type filter (Select)

---

## Edit Bet View

Activated by clicking ✏️ on any row in List Bets. Loads full bet data including selections via:
```
GET /bet-tracker-service/Bets('{id}')?$expand=selections($expand=match($expand=homeTeam,awayTeam,competition),competition)
```

### Layout

Same side-by-side HBox as Register Bet, reusing the same field set. All header fields are editable. `result` and `settledAt` on the bet are read-only (derived by the backend); result is only editable per selection. Selections can be added or removed.

### Save

Uses `PATCH /bet-tracker-service/Bets('{id}')` for header fields (excludes `result` and `settledAt` — both `@readonly` on the service) and `PATCH /bet-tracker-service/Selections('{id}')` per modified selection. New selections use `POST /bet-tracker-service/Selections`. Removed selections use `DELETE /bet-tracker-service/Selections('{id}')`.

**Cancel** returns to List Bets without saving. The Edit tab re-hides itself.

---

## Error Handling

- All OData errors surface as `sap.m.MessageToast` for non-blocking warnings and `sap.m.MessageBox.error` for blocking failures (e.g. save failed).
- Required field validation runs client-side before any HTTP call; invalid fields highlighted with `ValueState.Error`.

---

## Out of Scope

- Authentication / login (hardcoded Pedro Engel for now)
- Bankroll creation UI (bankrolls are pre-existing; managed via OData directly for now)
- Statistics / analytics views (separate feature)
- Mobile / responsive layout
