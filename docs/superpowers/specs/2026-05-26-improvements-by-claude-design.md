# Code Quality Improvements — Design Spec

**Date:** 2026-05-26  
**Branch:** improvements-by-claude

---

## Scope

Ten targeted improvements identified during senior developer review of `bet-tracker/`. All changes are isolated within the existing architecture. No new entities, no new endpoints, no dependency additions. All tests must pass after every task.

---

## Improvement 1 — Fix `fetch()` error handling (frontend)

**Files:** All four controllers + App.controller.js

`fetch()` does not reject on HTTP 4xx/5xx. The current code calls `r.json()` unconditionally, so server error responses (OData `{ error: { code, message } }` envelope) are silently ignored or cause a confusing JSON parse error.

**Fix:** Extract a shared `apiFetch(url, options)` helper in `app/bet-tracker-service/utils/api.js` that:
1. Calls `fetch(url, { headers: { "Content-Type": "application/json" }, ...options })`
2. On non-ok response: reads the body as text, attempts to parse OData `{ error: { message } }` structure, throws `new Error(message)`
3. Returns the parsed JSON on success

All `fetch()` calls across all controllers are replaced with `apiFetch()`. The `.catch()` at the end of each chain continues to show `MessageBox.error(err.message)`.

This covers two improvements from the analysis: the `fetch()` error handling fix and the `apiFetch` wrapper extraction.

---

## Improvement 2 — Replace `_getAppController()` parent chain (frontend)

**Files:** `Component.js`, `App.controller.js`, `RegisterBet.controller.js`, `ListBets.controller.js`, `EditBet.controller.js`

`_getAppController()` chains `.getParent()` four times which is fragile. The correct pattern for sharing state across controllers in UI5 is to register the model on the Component.

**Fix:**
- In `Component.js`: override `init()`, create the `appModel` JSONModel with the initial structure, and call `this.setModel(oModel, "appModel")` before calling `UIComponent.prototype.init.apply(this, arguments)`.
- In `App.controller.js`: remove the `new JSONModel(...)` + `this.getView().setModel(...)` lines for appModel. Read/write via `this.getOwnerComponent().getModel("appModel")`.
- In all child controllers: replace `_getAppController()` body with `return this.getOwnerComponent()` and all `_getAppModel()` calls with `this.getOwnerComponent().getModel("appModel")`. All calls that went through `_getAppController().reloadX()` remain but now go through the app controller's public reload methods (still accessible via `this.getView().getParent()...` — or we keep `_getAppController()` for calling reload methods, but now `_getAppModel()` goes directly to component). To keep the change minimal and safe: only change `_getAppModel()` to use `getOwnerComponent().getModel("appModel")`; leave `_getAppController()` for calling reload methods, but add a comment explaining why.

Actually, the safest minimal change: change `_getAppModel()` in child controllers to `this.getOwnerComponent().getModel("appModel")` and register the model on the Component. Leave `_getAppController()` as is (it is still needed to call reload methods on App.controller). This is the smallest safe change.

---

## Improvement 3 — Use typed entity references in repositories (backend)

**Files:** `srv/services/bet-tracker-service/repositories/bet.repository.ts`, `selection.repository.ts`, `bankroll.repository.ts`

All three repository files use raw string entity names (`'bettracker.Bets'`, etc.). The `@cds-models` types are already generated at `bet-tracker/@cds-models/bettracker/index.ts`.

**Fix:** Import the entity classes and use them in all CDS queries:
```ts
import { Bets, Selections, Bankrolls, Tipsters, Bookmakers } from '#cds-models/bettracker';
```
Replace all raw string names with the typed class references.

---

## Improvement 4 — Add `@mandatory` annotations to CDS schema (backend)

**File:** `bet-tracker/db/schema.cds`

Required fields that can currently be null via auto-CRUD endpoints: `Bets.betType`, `Bets.betDirection`, `Bets.stake`, `Bets.placedAt`, `Selections.sport`, `Selections.marketType`, `Selections.pick`, `Selections.odds`.

**Fix:** Add `@mandatory` inline annotation on each required element. CAP generates OData `FieldControl/Mandatory` metadata and enforces the constraint at the OData layer for all endpoints.

---

## Improvement 5 — Consolidate `getBetWithSelections` into single query (backend)

**File:** `srv/services/bet-tracker-service/repositories/bet.repository.ts`

`getBetWithSelections` makes two sequential DB round-trips. CAP supports inline expand in CDS queries via `columns()`.

**Fix:**
```ts
async getBetWithSelections(id: string): Promise<any | null> {
  return await SELECT.one.from(Bets)
    .where({ ID: id })
    .columns('*', { ref: ['selections'], expand: ['*'] }) || null;
}
```

---

## Improvement 6 — Filter tipsters/bookmakers by present IDs (backend)

**File:** `srv/services/bet-tracker-service/repositories/bankroll.repository.ts`

`getAllTipsters()` and `getAllBookmakers()` do full table scans. Replace with filtered queries that only fetch records referenced by the bets actually in the bankroll.

**Fix:** Add `getTipstersByIds(ids: string[])` and `getBookmakersByIds(ids: string[])` methods. Update `get-bankroll-stats.handler.ts` to extract the unique IDs from `bets` and pass them to the new methods.

---

## Improvement 7 — Handler-level unit tests (backend)

**Files (new):**
- `test/unit/services/bet-tracker-service/handler/create-bet.handler.test.ts`
- `test/unit/services/bet-tracker-service/handler/update-bet-result.handler.test.ts`
- `test/unit/services/bet-tracker-service/handler/get-bankroll-stats.handler.test.ts`

Test that handlers orchestrate in the correct order: call business rules first (validation), then repositories, and that validation errors prevent DB calls.

---

## Improvement 8 — BusyIndicator during async operations (frontend)

**Files:** `RegisterBet.controller.js`, `ListBets.controller.js`, `EditBet.controller.js`

No loading feedback during async calls. On slow connections a user can double-submit.

**Fix:** Call `this.getView().setBusy(true)` before each `apiFetch` chain and `this.getView().setBusy(false)` in both the success and catch paths.

---

## Improvement 9 — Change odds/stake fields to `Decimal(10,4)` (backend)

**File:** `bet-tracker/db/schema.cds`

`stake`, `totalOdds`, `potentialReturn` on `Bets` and `odds` on `Selections` are `Decimal(10,2)`. Asian handicap odds need 4 decimal places.

**Fix:** Change to `Decimal(10,4)`. SQLite in-memory — no migration script needed.

---

## Improvement 10 — Verify `ErrorBetAlreadySettled` is actually used

**File:** `srv/services/bet-tracker-service/business-rules/bet-settlement-validation.ts`

The error class exists but may not be thrown when re-settling. Add a check in `BetSettlementValidation.validate()` that throws `ErrorBetAlreadySettled` if `bet.result !== 'PENDING'`.

---

## Files Changed

| File | Change |
|------|--------|
| `app/bet-tracker-service/utils/api.js` | New — `apiFetch` wrapper |
| `app/bet-tracker-service/controller/App.controller.js` | Use apiFetch; register appModel on component side |
| `app/bet-tracker-service/controller/RegisterBet.controller.js` | Use apiFetch, getOwnerComponent model, setBusy |
| `app/bet-tracker-service/controller/ListBets.controller.js` | Use apiFetch, getOwnerComponent model, setBusy |
| `app/bet-tracker-service/controller/EditBet.controller.js` | Use apiFetch, setBusy |
| `app/bet-tracker-service/Component.js` | Register appModel in init() |
| `db/schema.cds` | @mandatory annotations + Decimal(10,4) |
| `srv/services/bet-tracker-service/repositories/bet.repository.ts` | Typed entities, single expand query |
| `srv/services/bet-tracker-service/repositories/selection.repository.ts` | Typed entities |
| `srv/services/bet-tracker-service/repositories/bankroll.repository.ts` | Typed entities, filtered tipster/bookmaker queries |
| `srv/services/bet-tracker-service/handler/on/get-bankroll-stats.handler.ts` | Use filtered ID queries |
| `srv/services/bet-tracker-service/business-rules/bet-settlement-validation.ts` | Add already-settled check |
| `test/unit/…/handler/create-bet.handler.test.ts` | New handler unit test |
| `test/unit/…/handler/update-bet-result.handler.test.ts` | New handler unit test |
| `test/unit/…/handler/get-bankroll-stats.handler.test.ts` | New handler unit test |

No new CDS entities. No new npm packages.
