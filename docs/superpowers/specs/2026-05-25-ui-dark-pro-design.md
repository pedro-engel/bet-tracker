# UI Dark Pro Enhancement — Design Spec

**Date:** 2026-05-25
**Branch:** dev
**Scope:** bet-tracker frontend (`bet-tracker/app/bet-tracker-service/`)

---

## Overview

Enhance all three screens of the bet-tracker UI5 app with a Dark Pro visual style: deep navy backgrounds, indigo accents, vibrant status colour-coding, and expandable bet rows that reveal selections as indented sub-rows.

No summary/stats panel. No raw HTML controls — all UI built with SAP UI5 controls and XML views only.

---

## Approach

Switch the OpenUI5 theme from `sap_horizon` to `sap_horizon_dark`. This makes all UI5 controls dark automatically. Layer a single `custom.css` file on top for the exact Dark Pro palette and custom elements (status pills, expand toggle, selection sub-rows).

---

## Colour Palette (`custom.css`)

| Token | Value | Usage |
|---|---|---|
| Page/body background | `#0f172a` | Overall app background |
| Surface | `#1e293b` | Toolbar, table header, cards |
| Border/divider | `#334155` | Subtle separators |
| Primary accent | `#6366f1` | Active tab, expand toggle, inline form border |
| Body text | `#e2e8f0` | Main content |
| Muted text | `#94a3b8` | Secondary labels, market type |
| WIN pill | `#4ade80` on `#1e3a2f` | Result status |
| LOSS pill | `#f87171` on `#3a1e1e` | Result status |
| PENDING pill | `#facc15` on `#2a2a1e` | Result status |
| VOID / CANCELLED pill | `#94a3b8` on `#1e293b` | Result status |
| HALF_WIN / HALF_LOSS pill | `#fb923c` on `#2a1e0f` | Result status |

---

## Section 1 — Theme & Global Styling

**File:** `index.html`
- Change `data-sap-ui-theme` from `sap_horizon` to `sap_horizon_dark`
- Add `<link rel="stylesheet" href="custom.css">` after the UI5 bootstrap

**File:** `custom.css` (new)
- Override SAP UI5 background/surface/border CSS variables for the Dark Pro palette
- Define `.bt-status-pill` utility class with `border-radius: 10px`, `padding: 2px 10px`, `font-size: 0.75rem`, `font-weight: 600` — coloured variants set via modifier classes (`.bt-pill-win`, `.bt-pill-loss`, `.bt-pill-pending`, `.bt-pill-void`, `.bt-pill-halfwin`, `.bt-pill-halfloss`, `.bt-pill-cancelled`)
- Define `.bt-subrow-indent` — `border-left: 2px solid #6366f1`, `padding-left: 12px`
- Define `.bt-inline-form` — `background: #1e293b`, `border-left: 3px solid #6366f1`, `padding: 8px`, `border-radius: 0 4px 4px 0` — used by the inline bookmaker/tipster create forms
- Table header row: `background: #1e293b`, column header text: `#94a3b8`, uppercase, `font-size: 0.7rem`, `letter-spacing: 0.05em`
- Alternating row tint: odd rows `#131e2e` applied via `.sapMListTblRow:nth-child(odd)` override

---

## Section 2 — List View: Expandable Rows

**Files changed:** `view/ListBets.view.xml`, `controller/ListBets.controller.js`

### Model shape

The controller maintains a flat `displayItems` array (replaces the plain `bets` array). Each element has:

```js
// Bet row
{ _type: 'bet', _expanded: false, _selectionCount: 2, _selectionsSummary: '2 selections', ID, betType, stake, totalOdds, _bookmakerName, result, _resultPillClass, _placedAtFormatted, selections: [...] }

// Selection sub-row (spliced in after parent when expanded)
{ _type: 'selection', _parentId: '<betId>', pick, marketType, odds, result, _resultPillClass }
```

`_resultPillClass` maps result values to CSS modifier classes (e.g. `WIN` → `bt-pill-win`).

### XML view changes

- `<Table>` shell and `<columns>` definitions stay in XML (add a narrow first column for the toggle, no header text)
- Remove the `<items>` template block entirely — rows are rendered by the factory function
- Column widths updated: toggle `3%`, selections `27%`, type `8%`, stake `9%`, odds `8%`, bookmaker `12%`, result `10%`, placed `12%`, actions `11%`

### Controller changes

- `_buildDisplayItems(aBets)` — builds the flat array from the raw bets; inserts selection sub-rows after any bet where `_expanded === true`
- `_loadBets()` — calls `_buildDisplayItems` and sets result on `displayItems`; also calls `_populateBookmakerFilter`
- `onToggleRow(oEvent)` — reads `betId` from custom data, flips `_expanded` on the matching bet in `_rawBets`, calls `_buildDisplayItems`, updates model
- `_createBetRow(oContext)` — factory branch for `_type === 'bet'`; returns `ColumnListItem` with toggle `Button` (icon changes on `_expanded`), summary `Text`, type `ObjectStatus`, stake `Text`, odds `Text`, bookmaker `Text`, result `ObjectStatus` styled via `_resultPillClass`, date `Text`, action buttons
- `_createSelectionRow(oContext)` — factory branch for `_type === 'selection'`; returns `CustomListItem` wrapping a `FlexBox` with the indent `VBox` (CSS class `bt-subrow-indent`) containing pick `Text`, market `Text`, odds `Text`, result `ObjectStatus`
- `bindItems` factory registered on the `betsTable` in `onInit` replacing the XML template

### Result state mapping

`ObjectStatus` `state` property continues to use the existing `RESULT_STATES` map (`WIN → Success`, `LOSS → Error`, `PENDING → Warning`, others → `None`). The `bt-pill-*` CSS classes add the coloured background behind the text.

---

## Section 3 — Register Bet & Edit Bet Forms

**Files changed:** `view/RegisterBet.view.xml`, `view/EditBet.view.xml`, `controller/RegisterBet.controller.js`, `controller/EditBet.controller.js`

### XML view changes

- Add `class="bt-inline-form"` to the `id="newBookmakerForm"` and `id="newTipsterForm"` `VerticalLayout` elements in `RegisterBet.view.xml`
- Add `class="bt-inline-form"` to the `id="editNewBookmakerForm"` and `id="editNewTipsterForm"` `VerticalLayout` elements in `EditBet.view.xml`
- No other structural changes

### Controller changes

- In `RegisterBet.controller.js`: add `bt-selection-card` to the VBox class in `_buildSelectionCard` (currently `"sapUiTinyMargin sapUiSmallMarginBottom"`); add `bt-inline-form` to the `VerticalLayout` class in `_buildNewMatchForm` and `_buildInlineCompetitionForm`; add `bt-inline-form` to the `HBox` class in `_buildInlineTeamForm`
- In `EditBet.controller.js`: add `bt-selection-card` to the VBox class in `_buildSelectionCard` (same pattern)
- Add `.bt-selection-card` to `custom.css`: `background: #1e293b`, `border: 1px solid #334155`, `border-radius: 6px`, `padding: 12px`, `margin-bottom: 8px`

---

## Files Touched

| File | Change |
|---|---|
| `app/bet-tracker-service/index.html` | Theme → `sap_horizon_dark`, add `custom.css` link |
| `app/bet-tracker-service/custom.css` | New file — full Dark Pro palette + utility classes |
| `app/bet-tracker-service/view/ListBets.view.xml` | Remove items template, update column widths/headers |
| `app/bet-tracker-service/controller/ListBets.controller.js` | Factory-based rendering, expand/collapse logic |
| `app/bet-tracker-service/view/RegisterBet.view.xml` | Add `bt-inline-form` class to inline sub-forms |
| `app/bet-tracker-service/view/EditBet.view.xml` | Add `bt-inline-form` class to inline sub-forms |
| `app/bet-tracker-service/controller/RegisterBet.controller.js` | Add `bt-selection-card` class to dynamic selection cards |
| `app/bet-tracker-service/controller/EditBet.controller.js` | Add `bt-selection-card` class to dynamic selection cards |

---

## Constraints

- No raw HTML controls (`sap/ui/core/HTML`) anywhere — documented in CLAUDE.md
- No build step — `custom.css` is plain CSS loaded via `<link>`
- No new npm/CDN dependencies
- No backend changes
