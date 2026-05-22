# Bug Fixes Design — 2026-05-22

## Scope

Six frontend-only bug fixes for the bet-tracker SAP UI5 app. All changes are in
`bet-tracker/app/bet-tracker-service/`. No backend or CDS schema changes required.

---

## Bug 1 — Bet types: only SINGLE/MULTIPLE, immutable after creation

**Files:** `view/RegisterBet.view.xml`, `view/EditBet.view.xml`

- Remove the SYSTEM option from the type `<Select>` in both views. Valid options: SINGLE, MULTIPLE.
- In `EditBet.view.xml`, set `enabled="false"` on the type Select so it cannot be changed after a bet is created.
- No controller logic changes needed; `onBetTypeChange()` in RegisterBet already handles SINGLE vs MULTIPLE correctly.

---

## Bug 2 — Settle opens a dialog instead of an inline panel

**Files:** `view/ListBets.view.xml`, `controller/ListBets.controller.js`

- Remove the static `<Panel id="settlePanel">` from the view.
- Rename `onToggleSettle()` → `onOpenSettleDialog()` in the controller and update the button's `press` binding in the view.
- `onOpenSettleDialog()` creates a `sap.m.Dialog` programmatically with:
  - Title: "Settle Bet"
  - Content: the existing `_buildSettleForm()` logic (per-selection result dropdowns) rendered into a `sap.m.VBox`
  - Buttons in the `endButton`/`beginButton` slots: "Save" (Emphasized) and "Cancel"
- `onSaveResults()` closes the dialog after a successful save.
- `onCancelSettle()` closes the dialog without saving.
- The dialog is destroyed (not just closed) after each use to avoid stale state.

---

## Bug 3 — Refresh button becomes Clear Filters

**Files:** `view/ListBets.view.xml`, `controller/ListBets.controller.js`

- Change the button: `text="Clear Filters"`, `icon="sap-icon://clear-filter"`.
- Update the `press` binding from `.onRefresh` to `.onClearFilters` (rename the handler).
- `onClearFilters()` resets all three filter dropdowns (result, bookmaker, type) to their "All" placeholder value, then calls `_loadBets()`.

---

## Bug 4 — Prevent saving a bet with 0 selections

**File:** `controller/EditBet.controller.js`

- At the top of `onSaveBet()`, count the current selection cards in `editSelectionsContainer`.
- If count is 0, show `sap.m.MessageBox.error("A bet must have at least one selection.")` and return early.
- No backend change needed; the guard is purely client-side.

---

## Bug 5 — Competition inline form fields too narrow

**Files:** `controller/RegisterBet.controller.js`, `controller/EditBet.controller.js`

- In `_buildInlineCompetitionForm()` (both controllers), replace the outer `sap.m.HBox` with a `sap.m.VBox`.
- Each field (Competition name, Sport, Country) becomes its own row with `width="100%"`.
- The Create (and new Cancel — see Bug 6) buttons remain in an HBox at the bottom of the VBox.
- This matches the layout pattern used by the match creation form elsewhere in RegisterBet.

---

## Bug 6 — Cancel button for bookmaker, tipster, and competition inline forms

**Files:** `view/RegisterBet.view.xml`, `view/EditBet.view.xml`, `controller/RegisterBet.controller.js`, `controller/EditBet.controller.js`

### Bookmaker and Tipster (view-defined forms)
- Add a `<Button text="Cancel" press=".onCancelBookmaker"/>` next to the existing Create button in `RegisterBet.view.xml` and `EditBet.view.xml`.
- `onCancelBookmaker()`: clears the name input, sets the form container `visible="false"`.
- Same pattern for tipster: `onCancelTipster()`.

### Competition (programmatically-built form)
- In `_buildInlineCompetitionForm()`, add a Cancel `sap.m.Button` in the bottom HBox.
- The Cancel press handler clears all three inputs and removes/hides the form container from its parent.
