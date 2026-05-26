# UI5 Bug Fixes — Design Spec

**Date:** 2026-05-25  
**Branch:** bugs-ui5

---

## Bugs

### Bug 1 — Cancel button missing in Create Match inline form

**File:** `bet-tracker/app/bet-tracker-service/controller/RegisterBet.controller.js`  
**Method:** `_buildNewMatchForm()`

The inline "New Match" form has a "Save Match" button but no way to dismiss it without saving.

**Fix:** Add a `Cancel` Button next to "Save Match" that calls `oForm.setVisible(false)` and clears all inputs (home team select reset to `""`, away team reset, competition select reset, start time cleared).

---

### Bug 2 — Multiple bet expand crashes: `CustomListItem` incompatible with `sap.m.Table`

**File:** `bet-tracker/app/bet-tracker-service/controller/ListBets.controller.js`  
**Method:** `_buildSelectionRow()`

`sap.m.Table` only accepts items implementing `ITableItem` (i.e. `ColumnListItem`). The factory currently returns a `CustomListItem` for selection sub-rows, which throws:

> Element sap.m.CustomListItem is not a valid items aggregation of Element sap.m.Table. Items aggregation in ResponsiveTable control only supports ITableItem.

**Fix:** Change `_buildSelectionRow()` to return a `ColumnListItem` instead of `CustomListItem`. Place the indented content in a single cell inside the `ColumnListItem`. Since the table has 9 columns, add one cell containing the `HBox` and pad the remaining 8 columns with empty `Text` controls so the row renders without layout warnings.

---

### Bug 3 — Multiple bet summary shows count, not meaningful title

**File:** `bet-tracker/app/bet-tracker-service/controller/ListBets.controller.js`  
**Method:** `_mapBet()`

Currently: `"3 selections"` — not useful.

**Fix:** For multiple selections, show the first pick name followed by `"+ N more"`:
- 2 selections: `"Home Win + 1 more"`
- 3 selections: `"Home Win + 2 more"`
- If first pick has no name: fall back to `"(unnamed) + N more"`

Single-selection bets already show the pick name — no change needed there.

---

### Bug 4 — Settle Bet dialog items have no spacing

**File:** `bet-tracker/app/bet-tracker-service/controller/ListBets.controller.js`  
**Method:** `_openSettleDialogForBet()`

The outer `VBox` (`oContent`) and the inner per-selection `VBox` (`oSelBox`) have no padding or margins, making the dialog cramped.

**Fix:**
- Add `class: "sapUiContentPadding"` to the outer `oContent` VBox.
- Add `class: "sapUiSmallMarginBottom"` to each `oSelBox` (already set but verify it applies — also add `sapUiTinyMarginTop` between label and select by adding a class to the `oLabel`).

---

## Files Changed

| File | Change |
|------|--------|
| `controller/RegisterBet.controller.js` | Add Cancel button to `_buildNewMatchForm()` |
| `controller/ListBets.controller.js` | Fix sub-row type (Bug 2), fix summary label (Bug 3), fix dialog spacing (Bug 4) |

No CDS model changes. No new files.
