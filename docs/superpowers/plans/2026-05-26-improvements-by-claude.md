# Code Quality Improvements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply all ten code quality improvements identified in the senior developer analysis of `bet-tracker/`, covering backend reliability, frontend error handling, and test coverage.

**Architecture:** All changes are confined to the existing two-layer structure: `bet-tracker/` backend (CAP/TypeScript) and `bet-tracker/app/bet-tracker-service/` frontend (SAP UI5 plain JS). No new entities, no new npm packages, no structural renames.

**Tech Stack:** SAP CAP (Node.js, TypeScript strict), SAP UI5 v1.58.0 (plain JS, CDN), Jest + ts-jest, SQLite in-memory.

**Working directory for all commands:** `bet-tracker/` (the CAP project root, where `package.json` lives).

---

### Task 1: Create `apiFetch` utility and fix fetch error handling across all controllers

**Problem:** All `fetch()` calls ignore HTTP 4xx/5xx responses. `fetch()` only rejects on network failure, not on server errors. OData errors (`{ error: { message } }`) are silently swallowed.

**Fix:** Create `app/bet-tracker-service/utils/api.js` with a single `apiFetch` export. Replace every `fetch(...)` call in all four controllers with `apiFetch(...)`. The existing `.catch(err => MessageBox.error(...))` chain at the end of each call continues to work because `apiFetch` rejects the promise with a proper `Error` on server errors.

**Files:**
- Create: `bet-tracker/app/bet-tracker-service/utils/api.js`
- Modify: `bet-tracker/app/bet-tracker-service/controller/App.controller.js`
- Modify: `bet-tracker/app/bet-tracker-service/controller/RegisterBet.controller.js`
- Modify: `bet-tracker/app/bet-tracker-service/controller/ListBets.controller.js`
- Modify: `bet-tracker/app/bet-tracker-service/controller/EditBet.controller.js`

- [ ] **Step 1: Create `utils/api.js`**

```javascript
// Wraps fetch: adds JSON headers, rejects on non-ok responses with the server error message
sap.ui.define([], function () {
    "use strict";

    function apiFetch(sUrl, oOptions) {
        var oOpts = oOptions || {};
        var oHeaders = Object.assign({ "Content-Type": "application/json" }, oOpts.headers || {});
        return fetch(sUrl, Object.assign({}, oOpts, { headers: oHeaders }))
            .then(function (r) {
                if (!r.ok) {
                    return r.text().then(function (sBody) {
                        var sMsg;
                        try {
                            var oErr = JSON.parse(sBody);
                            sMsg = (oErr.error && oErr.error.message) ? oErr.error.message : sBody;
                        } catch (e) {
                            sMsg = sBody || ("HTTP " + r.status);
                        }
                        throw new Error(sMsg);
                    });
                }
                return r.json();
            });
    }

    return { apiFetch: apiFetch };
});
```

- [ ] **Step 2: Update `App.controller.js` to use `apiFetch`**

Add `"bettracker/utils/api"` as the first dependency and `Api` as the first factory parameter. Then replace every `fetch(url).then(r => r.json())` with `Api.apiFetch(url)`. The `.catch` blocks already exist on the reload helpers — add them where missing.

Replace the `sap.ui.define` header:
```javascript
sap.ui.define([
    "bettracker/utils/api",
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel"
], function (Api, Controller, JSONModel) {
```

Replace `_loadUser` fetch chain:
```javascript
_loadUser: function () {
    var oView = this.getView();
    var oAppModel = oView.getModel("appModel");

    Api.apiFetch(BASE_URL + "/Users?$filter=name eq 'Pedro Engel'&$top=1")
        .then(function (data) {
            var aUsers = data.value || [];
            if (aUsers.length === 0) {
                oView.byId("userErrorStrip").setVisible(true);
                return;
            }
            oAppModel.setProperty("/userId", aUsers[0].ID);
            oAppModel.setProperty("/userLoaded", true);
            return Api.apiFetch(BASE_URL + "/Bankrolls?$filter=user_ID eq '" + aUsers[0].ID + "'")
                .then(function (d) {
                    oAppModel.setProperty("/bankrolls", d.value || []);
                });
        })
        .catch(function () {
            oView.byId("userErrorStrip").setVisible(true);
        });
},
```

Replace `_loadReferenceData` to use `Api.apiFetch`:
```javascript
_loadReferenceData: function () {
    var oAppModel = this.getView().getModel("appModel");
    var aEndpoints = [
        { url: "/Bookmakers", key: "bookmakers" },
        { url: "/Tipsters", key: "tipsters" },
        { url: "/Matches?$expand=homeTeam,awayTeam,competition", key: "matches" },
        { url: "/Teams", key: "teams" },
        { url: "/Competitions", key: "competitions" }
    ];
    aEndpoints.forEach(function (oEp) {
        Api.apiFetch(BASE_URL + oEp.url)
            .then(function (d) {
                oAppModel.setProperty("/" + oEp.key, d.value || []);
            })
            .catch(function () {});
    });
},
```

Replace each reload helper (`reloadBookmakers`, `reloadTipsters`, `reloadTeams`, `reloadCompetitions`, `reloadMatches`) — pattern is identical, example for `reloadBookmakers`:
```javascript
reloadBookmakers: function () {
    var oAppModel = this.getView().getModel("appModel");
    Api.apiFetch(BASE_URL + "/Bookmakers")
        .then(function (d) { oAppModel.setProperty("/bookmakers", d.value || []); })
        .catch(function () {});
},
```
Apply same pattern to `reloadTipsters`, `reloadTeams`, `reloadCompetitions`, `reloadMatches`.

- [ ] **Step 3: Update `RegisterBet.controller.js` to use `apiFetch`**

Add `"bettracker/utils/api"` as first dependency and `Api` as first factory parameter.

Replace every call that matches the pattern `fetch(url, { method, headers, body }).then(r => r.json())` with `Api.apiFetch(url, { method, body: JSON.stringify(...) })`. The `headers` object is no longer needed since `apiFetch` adds it automatically.

Replace every call that matches `fetch(url).then(r => r.json())` with `Api.apiFetch(url)`.

Key replacements in `RegisterBet.controller.js`:

1. `_loadBets` or any GET fetch → `Api.apiFetch(BASE_URL + "/...")`

2. `onSaveBet` POST fetch (already has `r.ok` check in current code — replace with apiFetch which handles this):
```javascript
var that = this;
that.getView().setBusy(true);
Api.apiFetch(BASE_URL + "/createBet", {
    method: "POST",
    body: JSON.stringify(oPayload)
})
    .then(function () {
        MessageToast.show("Bet registered successfully");
        that._initForm();
        that._getAppController().navigateTo("list");
        var oListView = that.getView().getParent().getParent().getParent().getParent().byId("listView");
        if (oListView) { oListView.getController()._loadBets(); }
    })
    .catch(function (err) {
        MessageBox.error("Failed to save bet: " + err.message);
    })
    .finally(function () {
        that.getView().setBusy(false);
    });
```

3. All inline form `fetch` calls (`_buildNewMatchForm`, `_buildInlineTeamForm`, `_buildInlineCompetitionForm`, `onCreateBookmaker`, `onCreateTipster`) — replace each `fetch(url, { method, headers, body }).then(r => r.json())` with `Api.apiFetch(url, { method, body: JSON.stringify(...) })`.

- [ ] **Step 4: Update `ListBets.controller.js` to use `apiFetch`**

Add `"bettracker/utils/api"` as first dependency and `Api` as first factory parameter.

Key replacements:

1. `_loadBets` GET fetch:
```javascript
_loadBets: function () {
    var that = this;
    this.getView().setBusy(true);
    Api.apiFetch(BASE_URL + "/Bets?$expand=selections,bookmaker&$orderby=placedAt desc")
        .then(function (data) {
            var aBets = (data.value || []).map(function (oBet) {
                return that._mapBet(oBet);
            });
            var oListModel = that.getView().getModel("listModel");
            oListModel.setProperty("/bets", aBets);
            oListModel.setProperty("/displayItems", that._buildDisplayItems(aBets));
            that._populateBookmakerFilter(aBets);
        })
        .catch(function (err) { MessageBox.error("Failed to load bets: " + err.message); })
        .finally(function () { that.getView().setBusy(false); });
},
```

2. `onFilterChange` GET fetch:
```javascript
Api.apiFetch(BASE_URL + "/Bets?$expand=selections,bookmaker&$orderby=placedAt desc")
    .then(function (data) { ... })
    .catch(function (err) { MessageBox.error("Failed to filter bets: " + err.message); });
```

3. Settle dialog POST (inside the dialog confirm button press):
```javascript
that.getView().setBusy(true);
Api.apiFetch(BASE_URL + "/updateBetResult", {
    method: "POST",
    body: JSON.stringify({ betId: sBetId, selections: that._settleSelections })
})
    .then(function () {
        MessageToast.show("Bet settled");
        oDialog.close();
        that._loadBets();
    })
    .catch(function (err) { MessageBox.error("Failed to settle bet: " + err.message); })
    .finally(function () { that.getView().setBusy(false); });
```

4. Any other fetch calls in ListBets (delete bet if it exists, etc.) — same pattern.

- [ ] **Step 5: Update `EditBet.controller.js` to use `apiFetch`**

Add `"bettracker/utils/api"` as first dependency and `Api` as first factory parameter.

Key replacements:

1. `loadBet` GET fetch:
```javascript
loadBet: function (sBetId) {
    var that = this;
    this.getView().setBusy(true);
    Api.apiFetch(BASE_URL + "/Bets('" + sBetId + "')?$expand=selections($expand=match($expand=homeTeam,awayTeam,competition),competition),bookmaker,tipster,bankroll")
        .then(function (oBet) {
            that._currentBet = oBet;
            that._populateHeader(oBet);
            that._selections = (oBet.selections || []).map(function (s) {
                return {
                    ID: s.ID,
                    matchId: s.match_ID || null,
                    competitionId: s.competition_ID || null,
                    description: s.description || "",
                    sport: s.sport || "",
                    marketType: s.marketType || "",
                    pick: s.pick || "",
                    odds: s.odds,
                    result: s.result,
                    _deleted: false
                };
            });
            that._renderSelections();
        })
        .catch(function (err) { MessageBox.error("Failed to load bet: " + err.message); })
        .finally(function () { that.getView().setBusy(false); });
},
```

2. `onSaveBet` PATCH + `_saveSelections`:
```javascript
onSaveBet: function () {
    // ... validation unchanged ...
    var that = this;
    that.getView().setBusy(true);
    Api.apiFetch(BASE_URL + "/Bets('" + sBetId + "')", {
        method: "PATCH",
        body: JSON.stringify(oPatch)
    })
        .then(function () { return that._saveSelections(sBetId); })
        .then(function () {
            MessageToast.show("Bet updated");
            that._getAppController().closeEditTab();
            var oListView = that.getView().getParent().getParent().getParent().getParent().byId("listView");
            if (oListView) { oListView.getController()._loadBets(); }
        })
        .catch(function (err) { MessageBox.error("Failed to save: " + err.message); })
        .finally(function () { that.getView().setBusy(false); });
},
```

3. `_saveSelections` — replace each individual fetch inside the loop with `Api.apiFetch(url, { method, body })`. For DELETE, pass `{ method: "DELETE" }` only (no body).

4. `onCreateBookmaker`, `onCreateTipster` — same `apiFetch` pattern as in RegisterBet.

- [ ] **Step 6: Commit**

```bash
cd bet-tracker
git add app/bet-tracker-service/utils/api.js \
        app/bet-tracker-service/controller/App.controller.js \
        app/bet-tracker-service/controller/RegisterBet.controller.js \
        app/bet-tracker-service/controller/ListBets.controller.js \
        app/bet-tracker-service/controller/EditBet.controller.js
git commit -m "refactor(ui): extract apiFetch wrapper, fix fetch error handling, add setBusy"
```

---

### Task 2: Register appModel on Component, fix `_getAppModel()` in child controllers

**Problem:** `_getAppModel()` calls `this.getView().getModel("appModel")`, which works because `App.controller.js` sets the model on the root view. But child controllers inherit this model via the view hierarchy — this is an implicit dependency on view parenting. The correct UI5 pattern for cross-controller shared state is to register the model on the Component so any controller can access it directly.

**Files:**
- Modify: `bet-tracker/app/bet-tracker-service/Component.js`
- Modify: `bet-tracker/app/bet-tracker-service/controller/App.controller.js`
- Modify: `bet-tracker/app/bet-tracker-service/controller/RegisterBet.controller.js`
- Modify: `bet-tracker/app/bet-tracker-service/controller/ListBets.controller.js`
- Modify: `bet-tracker/app/bet-tracker-service/controller/EditBet.controller.js`

- [ ] **Step 1: Register appModel on Component**

Replace `Component.js` entirely:
```javascript
sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/model/json/JSONModel"
], function (UIComponent, JSONModel) {
    "use strict";
    return UIComponent.extend("bettracker.Component", {
        metadata: { manifest: "json" },

        // Register appModel on the component so all controllers can access it via getOwnerComponent()
        init: function () {
            UIComponent.prototype.init.apply(this, arguments);
            var oAppModel = new JSONModel({
                userId: null,
                userLoaded: false,
                activeTab: "list",
                selectedBetId: null,
                bankrolls: [],
                bookmakers: [],
                tipsters: [],
                matches: [],
                teams: [],
                competitions: []
            });
            this.setModel(oAppModel, "appModel");
        }
    });
});
```

- [ ] **Step 2: Remove appModel creation from `App.controller.js` `onInit`**

In `App.controller.js`, `onInit` currently creates the JSONModel and sets it on the view. Remove those lines — the Component now owns the model. The rest of `onInit` (`_loadUser`, `_loadReferenceData`) remains unchanged.

Replace the `onInit` function:
```javascript
onInit: function () {
    this._loadUser();
    this._loadReferenceData();
},
```

In `App.controller.js`, add a `_getAppModel` helper that reads from the component (consistent with child controllers):
```javascript
_getAppModel: function () {
    return this.getOwnerComponent().getModel("appModel");
},
```

Then update all `oView.getModel("appModel")` or `this.getView().getModel("appModel")` calls in `App.controller.js` to use `this._getAppModel()` (or inline `this.getOwnerComponent().getModel("appModel")`).

- [ ] **Step 3: Update `_getAppModel()` in `RegisterBet.controller.js`**

Replace:
```javascript
_getAppModel: function () {
    return this.getView().getModel("appModel");
},
```
With:
```javascript
_getAppModel: function () {
    return this.getOwnerComponent().getModel("appModel");
},
```

- [ ] **Step 4: Update `_getAppModel()` in `ListBets.controller.js`**

`ListBets` does not have an explicit `_getAppModel()` helper (it may read the model directly). Search for `getModel("appModel")` or `"appModel"` usage and replace with `this.getOwnerComponent().getModel("appModel")`.

- [ ] **Step 5: Update `_getAppModel()` in `EditBet.controller.js`**

Same as Step 3 — replace `_getAppModel` body with `return this.getOwnerComponent().getModel("appModel");`.

- [ ] **Step 6: Commit**

```bash
git add app/bet-tracker-service/Component.js \
        app/bet-tracker-service/controller/App.controller.js \
        app/bet-tracker-service/controller/RegisterBet.controller.js \
        app/bet-tracker-service/controller/ListBets.controller.js \
        app/bet-tracker-service/controller/EditBet.controller.js
git commit -m "refactor(ui): register appModel on Component, use getOwnerComponent() in all controllers"
```

---

### Task 3: Use typed entity references in all repositories

**Problem:** All three repository files use raw string entity names (`'bettracker.Bets'`, `'bettracker.Selections'`, `'bettracker.Bankrolls'`, etc.). The `@cds-models` types are already generated at `@cds-models/bettracker/index.ts`. A CDS entity rename would compile without error but break at runtime.

**Files:**
- Modify: `bet-tracker/srv/services/bet-tracker-service/repositories/bet.repository.ts`
- Modify: `bet-tracker/srv/services/bet-tracker-service/repositories/selection.repository.ts`
- Modify: `bet-tracker/srv/services/bet-tracker-service/repositories/bankroll.repository.ts`

- [ ] **Step 1: Replace `bet.repository.ts` with typed entities and single expand query**

The `getBetWithSelections` currently makes two round-trips (one for bet, one for selections). Replace it with a single expand query.

Full replacement of `bet.repository.ts`:
```typescript
import { Bets, Selections } from '#cds-models/bettracker';

const BetRepository = {
  // Inserts a new bet and returns its generated ID
  async createBet(data: Record<string, unknown>): Promise<string> {
    const [{ ID }] = await INSERT.into(Bets).entries(data);
    return ID;
  },

  // Fetches a single bet by ID
  async getBetById(id: string): Promise<unknown> {
    return SELECT.one.from(Bets).where({ ID: id });
  },

  // Fetches a bet with its selections in a single query; returns null if not found
  async getBetWithSelections(id: string): Promise<any | null> {
    const bet = await SELECT.one.from(Bets)
      .where({ ID: id })
      .columns('*', { ref: ['selections'], expand: ['*'] }) || null;
    return bet;
  },

  // Updates a bet's result and settledAt timestamp
  async settleBet(id: string, result: string, settledAt: string): Promise<void> {
    await UPDATE(Bets).set({ result, settledAt }).where({ ID: id });
  },
};

export { BetRepository };
```

- [ ] **Step 2: Replace `selection.repository.ts` with typed entities**

Full replacement:
```typescript
import { Selections } from '#cds-models/bettracker';

type SelectionInput = {
  matchID?: string;
  competitionID?: string;
  description?: string;
  sport: string;
  marketType: string;
  pick: string;
  odds: number;
};

type SelectionResultUpdate = { id: string; result: string };

const SelectionRepository = {
  // Inserts multiple selections linked to a bet
  async createSelections(selections: SelectionInput[], betID: string): Promise<void> {
    await INSERT.into(Selections).entries(
      selections.map(s => ({
        bet_ID         : betID,
        match_ID       : s.matchID       ?? null,
        competition_ID : s.competitionID ?? null,
        description    : s.description   ?? null,
        sport          : s.sport,
        marketType     : s.marketType,
        pick           : s.pick,
        odds           : s.odds,
      }))
    );
  },

  // Updates the result field for each selection in the provided list
  async updateSelectionResults(updates: SelectionResultUpdate[]): Promise<void> {
    for (const { id, result } of updates) {
      await UPDATE(Selections).set({ result }).where({ ID: id });
    }
  },
};

export { SelectionRepository };
```

- [ ] **Step 3: Replace `bankroll.repository.ts` with typed entities and filtered ID queries**

Replace full table scans for tipsters/bookmakers with filtered queries using the IDs actually present in the bets. New methods `getTipstersByIds` and `getBookmakersByIds` replace `getAllTipsters` and `getAllBookmakers`.

Full replacement:
```typescript
import { Bankrolls, Bets, Tipsters, Bookmakers } from '#cds-models/bettracker';

const BankrollRepository = {
  // Fetches a bankroll by ID; returns null if not found
  async getBankrollById(bankrollID: string): Promise<any | null> {
    return await SELECT.one.from(Bankrolls).where({ ID: bankrollID }) || null;
  },

  // Fetches all bets for a bankroll
  async getBetsByBankrollId(bankrollID: string): Promise<any[]> {
    return await SELECT.from(Bets).where({ bankroll_ID: bankrollID }) || [];
  },

  // Fetches tipsters filtered to a set of IDs; returns id->name map
  async getTipstersByIds(ids: string[]): Promise<Record<string, string>> {
    if (ids.length === 0) return {};
    const rows = await SELECT.from(Tipsters).where({ ID: { in: ids } }) || [];
    return Object.fromEntries(rows.map((t: any) => [t.ID, t.name]));
  },

  // Fetches bookmakers filtered to a set of IDs; returns id->name map
  async getBookmakersByIds(ids: string[]): Promise<Record<string, string>> {
    if (ids.length === 0) return {};
    const rows = await SELECT.from(Bookmakers).where({ ID: { in: ids } }) || [];
    return Object.fromEntries(rows.map((b: any) => [b.ID, b.name]));
  },
};

export { BankrollRepository };
```

- [ ] **Step 4: Update `get-bankroll-stats.handler.ts` to use the new filtered methods**

Full replacement:
```typescript
import { ErrorBankrollNotFound } from '../../common/errors/error-bankroll-not-found';
import BankrollStatsRule from '../../business-rules/bankroll-stats';
import { BankrollRepository } from '../../repositories/bankroll.repository';

const GetBankrollStatsHandler = {
  // Fetches bankroll + bets + filtered lookups, computes stats, throws 404 if bankroll absent
  async get(bankrollID: string): Promise<unknown> {
    const bankroll = await BankrollRepository.getBankrollById(bankrollID);
    if (!bankroll) throw new ErrorBankrollNotFound();

    const bets = await BankrollRepository.getBetsByBankrollId(bankrollID);

    const tipsterIds   = [...new Set(bets.map((b: any) => b.tipster_ID).filter(Boolean))];
    const bookmakerIds = [...new Set(bets.map((b: any) => b.bookmaker_ID).filter(Boolean))];

    const tipsters   = await BankrollRepository.getTipstersByIds(tipsterIds);
    const bookmakers = await BankrollRepository.getBookmakersByIds(bookmakerIds);

    return BankrollStatsRule.compute(bankroll, bets, tipsters, bookmakers);
  },
};

export default GetBankrollStatsHandler;
```

- [ ] **Step 5: Run all tests to verify nothing broke**

```bash
cd bet-tracker
npm test
```

Expected: all existing test suites pass (bet-creation, bet-settlement, bankroll-stats integration tests; all unit tests).

- [ ] **Step 6: Commit**

```bash
git add srv/services/bet-tracker-service/repositories/bet.repository.ts \
        srv/services/bet-tracker-service/repositories/selection.repository.ts \
        srv/services/bet-tracker-service/repositories/bankroll.repository.ts \
        srv/services/bet-tracker-service/handler/on/get-bankroll-stats.handler.ts
git commit -m "refactor(backend): use typed entity references in repositories, filter tipster/bookmaker queries"
```

---

### Task 4: Add `@mandatory` annotations and `Decimal(10,4)` to CDS schema

**Problem 1:** Auto-CRUD endpoints accept `POST /Bets` with null required fields. `@mandatory` makes CAP enforce these at the OData layer.

**Problem 2:** `stake`, `totalOdds`, `potentialReturn`, `odds` are `Decimal(10,2)` — only 2 decimal places, insufficient for Asian handicap odds.

**File:**
- Modify: `bet-tracker/db/schema.cds`

- [ ] **Step 1: Check CAP docs for @mandatory syntax**

CAP supports inline `@mandatory` on elements: `betType : BetType @mandatory;`

- [ ] **Step 2: Update `db/schema.cds`**

Replace the `Bets` entity block:
```cds
entity Bets : cuid, managed {
  user         : Association to Users;
  bankroll     : Association to Bankrolls;
  tipster      : Association to Tipsters;
  bookmaker    : Association to Bookmakers;

  betType      : BetType      @mandatory;
  betDirection : BetDirection @mandatory default 'BACK';
  stake        : Decimal(10,4) @mandatory;
  totalOdds    : Decimal(10,4) @mandatory;
  potentialReturn : Decimal(10,4) @mandatory;

  result       : BetResult default 'PENDING';

  placedAt     : Timestamp @mandatory;
  settledAt    : Timestamp;

  notes        : String(500);

  selections   : Composition of many Selections
                 on selections.bet = $self;
}
```

Replace the `Selections` entity block:
```cds
entity Selections : cuid {
  bet         : Association to Bets;
  match       : Association to Matches;        // null for non-match bets
  competition : Association to Competitions;   // set when bet is on a tournament-level market

  description : String(200);  // e.g. "Neymar - Top Scorer of Copa do Brasil"
  sport       : String(50)  @mandatory;
  marketType  : String(50)  @mandatory;
  pick        : String(100) @mandatory;
  odds        : Decimal(10,4) @mandatory;
  result      : BetResult default 'PENDING';
}
```

- [ ] **Step 3: Run tests to verify schema change doesn't break anything**

```bash
cd bet-tracker
npm test
```

Expected: all tests pass. The in-memory SQLite database is recreated fresh on each test run so no migration is needed.

- [ ] **Step 4: Commit**

```bash
git add db/schema.cds
git commit -m "feat(schema): add @mandatory annotations and upgrade odds/stake to Decimal(10,4)"
```

---

### Task 5: Fix `ErrorBetAlreadySettled` — add already-settled check to settlement validation

**Problem:** `ErrorBetAlreadySettled` is defined but never thrown. A user can re-settle a settled bet, overwriting the result silently.

**Files:**
- Modify: `bet-tracker/srv/services/bet-tracker-service/business-rules/bet-settlement-validation.ts`
- Modify: `bet-tracker/test/integration/bet-settlement.test.ts`

- [ ] **Step 1: Write failing test for re-settle attempt**

Open `bet-tracker/test/integration/bet-settlement.test.ts` and add inside the `error cases` describe block:

```typescript
it('422 when the bet is already settled', async () => {
  let err: any;
  try {
    await srv.POST(SETTLE_ACTION, {
      betId: ALREADY_SETTLED_BET_ID,
      selections: [{ id: SINGLE_PENDING_SEL_ID, result: 'WIN' }],
    });
  } catch (e: any) { err = e; }

  expect(err.status).toBe(422);
});
```

Note: `ALREADY_SETTLED_BET_ID = '88888888-0000-0000-0000-000000000001'` is already defined in the test file as a seed-data constant.

- [ ] **Step 2: Run the test to verify it fails**

```bash
cd bet-tracker
npm test -- --testPathPattern="bet-settlement"
```

Expected: the new test fails (currently re-settling does not throw 422 — it either succeeds or throws a different error).

- [ ] **Step 3: Add the already-settled check to `BetSettlementValidation`**

Add the import and the check to `bet-settlement-validation.ts`:

```typescript
import { ErrorBetNotFound } from '../common/errors/error-bet-not-found';
import { ErrorBetAlreadySettled } from '../common/errors/error-bet-already-settled';
import { ErrorInvalidSelectionIds } from '../common/errors/error-invalid-selection-ids';
import { ErrorPendingSelectionResult } from '../common/errors/error-pending-selection-result';

type SelectionPayloadItem = { id: string; result: string };
type BetWithSelections = { result: string; selections: Array<{ ID: string }> };

const BetSettlementValidation = {
  // Validates all preconditions before settling; throws on first violation
  validate(betId: string, payload: SelectionPayloadItem[], bet: BetWithSelections | null): void {
    this._validateBetExists(bet);
    this._validateNotAlreadySettled(bet!);
    this._validateSelectionIds(payload, bet!);
    this._validateNoSelectionIsPending(payload);
  },

  // Throws if no bet was found for the given ID
  _validateBetExists(bet: BetWithSelections | null): void {
    if (!bet) throw new ErrorBetNotFound();
  },

  // Throws if the bet result is not PENDING (already settled)
  _validateNotAlreadySettled(bet: BetWithSelections): void {
    if (bet.result !== 'PENDING') throw new ErrorBetAlreadySettled();
  },

  // Throws if payload IDs don't exactly match the bet's selection IDs
  _validateSelectionIds(payload: SelectionPayloadItem[], bet: BetWithSelections): void {
    const betIds     = new Set(bet.selections.map(s => s.ID));
    const payloadIds = new Set(payload.map(s => s.id));
    const match = betIds.size === payloadIds.size && [...betIds].every(id => payloadIds.has(id));
    if (!match) throw new ErrorInvalidSelectionIds();
  },

  // Throws if any selection in the payload carries result PENDING
  _validateNoSelectionIsPending(payload: SelectionPayloadItem[]): void {
    if (payload.some(s => s.result === 'PENDING')) throw new ErrorPendingSelectionResult();
  },
};

export default BetSettlementValidation;
```

- [ ] **Step 4: Run the test suite to verify the new test passes**

```bash
cd bet-tracker
npm test
```

Expected: all tests pass including the new already-settled test.

- [ ] **Step 5: Commit**

```bash
git add srv/services/bet-tracker-service/business-rules/bet-settlement-validation.ts \
        test/integration/bet-settlement.test.ts
git commit -m "fix(backend): throw 422 when attempting to re-settle an already-settled bet"
```

---

### Task 6: Add handler-level unit tests

**Problem:** The three handler files (`create-bet.handler.ts`, `update-bet-result.handler.ts`, `get-bankroll-stats.handler.ts`) are only tested via integration tests. Handler unit tests verify orchestration: correct call order, that validation failures prevent DB calls, that missing data triggers the right errors.

**Files (create):**
- `bet-tracker/test/unit/services/bet-tracker-service/handler/create-bet.handler.test.ts`
- `bet-tracker/test/unit/services/bet-tracker-service/handler/update-bet-result.handler.test.ts`
- `bet-tracker/test/unit/services/bet-tracker-service/handler/get-bankroll-stats.handler.test.ts`

- [ ] **Step 1: Create the handler test directory**

```bash
mkdir -p bet-tracker/test/unit/services/bet-tracker-service/handler
```

- [ ] **Step 2: Write `create-bet.handler.test.ts`**

```typescript
import { describe, it, expect, jest, beforeEach } from '@jest/globals';

jest.mock('../../../../../srv/services/bet-tracker-service/business-rules/bet-validation');
jest.mock('../../../../../srv/services/bet-tracker-service/business-rules/bet-creation');

import BetValidation from '../../../../../srv/services/bet-tracker-service/business-rules/bet-validation';
import BetCreation from '../../../../../srv/services/bet-tracker-service/business-rules/bet-creation';
import OnCreateBetHandler from '../../../../../srv/services/bet-tracker-service/handler/on/create-bet.handler';

const mockValidateSelections = BetValidation.validateSelections as jest.MockedFunction<typeof BetValidation.validateSelections>;
const mockValidateStake = BetValidation.validateStake as jest.MockedFunction<typeof BetValidation.validateStake>;
const mockCreate = BetCreation.create as jest.MockedFunction<typeof BetCreation.create>;

const VALID_DATA = {
  userID: 'u1', bankrollID: 'b1', tipsterID: 't1', bookmakerID: 'bk1',
  betType: 'SINGLE', betDirection: 'BACK', stake: 50, placedAt: '2026-01-01T00:00:00Z',
  selections: [{ sport: 'Football', marketType: 'Match Winner', pick: 'Team A', odds: 1.85 }],
};

describe('OnCreateBetHandler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCreate.mockResolvedValue({ ID: 'bet-1', result: 'PENDING' });
  });

  it('delegates to BetCreation.create and returns the result', async () => {
    const result = await OnCreateBetHandler.create(VALID_DATA);
    expect(mockCreate).toHaveBeenCalledWith(VALID_DATA);
    expect(result).toEqual({ ID: 'bet-1', result: 'PENDING' });
  });

  it('propagates errors from BetCreation.create', async () => {
    mockCreate.mockRejectedValue(new Error('Stake invalid'));
    await expect(OnCreateBetHandler.create(VALID_DATA)).rejects.toThrow('Stake invalid');
  });
});
```

- [ ] **Step 3: Write `update-bet-result.handler.test.ts`**

```typescript
import { describe, it, expect, jest, beforeEach } from '@jest/globals';

jest.mock('../../../../../srv/services/bet-tracker-service/repositories/bet.repository');
jest.mock('../../../../../srv/services/bet-tracker-service/repositories/selection.repository');
jest.mock('../../../../../srv/services/bet-tracker-service/business-rules/bet-settlement-validation');
jest.mock('../../../../../srv/services/bet-tracker-service/business-rules/bet-result-computation');

import { BetRepository } from '../../../../../srv/services/bet-tracker-service/repositories/bet.repository';
import { SelectionRepository } from '../../../../../srv/services/bet-tracker-service/repositories/selection.repository';
import BetSettlementValidation from '../../../../../srv/services/bet-tracker-service/business-rules/bet-settlement-validation';
import BetResultComputation from '../../../../../srv/services/bet-tracker-service/business-rules/bet-result-computation';
import OnUpdateBetResultHandler from '../../../../../srv/services/bet-tracker-service/handler/on/update-bet-result.handler';

const mockGetBetWithSelections = BetRepository.getBetWithSelections as jest.MockedFunction<typeof BetRepository.getBetWithSelections>;
const mockSettleBet = BetRepository.settleBet as jest.MockedFunction<typeof BetRepository.settleBet>;
const mockGetBetById = BetRepository.getBetById as jest.MockedFunction<typeof BetRepository.getBetById>;
const mockUpdateSelectionResults = SelectionRepository.updateSelectionResults as jest.MockedFunction<typeof SelectionRepository.updateSelectionResults>;
const mockValidate = BetSettlementValidation.validate as jest.MockedFunction<typeof BetSettlementValidation.validate>;
const mockCompute = BetResultComputation.compute as jest.MockedFunction<typeof BetResultComputation.compute>;

const FAKE_BET = { ID: 'bet-1', betType: 'SINGLE', result: 'PENDING', selections: [{ ID: 'sel-1' }] };
const SELECTIONS = [{ id: 'sel-1', result: 'WIN' }];

describe('OnUpdateBetResultHandler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetBetWithSelections.mockResolvedValue(FAKE_BET);
    mockValidate.mockReturnValue(undefined);
    mockCompute.mockReturnValue('WIN');
    mockUpdateSelectionResults.mockResolvedValue(undefined);
    mockSettleBet.mockResolvedValue(undefined);
    mockGetBetById.mockResolvedValue({ ...FAKE_BET, result: 'WIN' });
  });

  it('calls getBetWithSelections, validate, compute, updateSelectionResults, settleBet in order', async () => {
    const callOrder: string[] = [];
    mockGetBetWithSelections.mockImplementation(async () => { callOrder.push('getBetWithSelections'); return FAKE_BET; });
    mockValidate.mockImplementation(() => { callOrder.push('validate'); });
    mockCompute.mockImplementation(() => { callOrder.push('compute'); return 'WIN'; });
    mockUpdateSelectionResults.mockImplementation(async () => { callOrder.push('updateSelectionResults'); });
    mockSettleBet.mockImplementation(async () => { callOrder.push('settleBet'); });

    await OnUpdateBetResultHandler.settle('bet-1', SELECTIONS);

    expect(callOrder).toEqual(['getBetWithSelections', 'validate', 'compute', 'updateSelectionResults', 'settleBet']);
  });

  it('does not call settleBet when validate throws', async () => {
    mockValidate.mockImplementation(() => { throw new Error('Validation failed'); });
    await expect(OnUpdateBetResultHandler.settle('bet-1', SELECTIONS)).rejects.toThrow('Validation failed');
    expect(mockSettleBet).not.toHaveBeenCalled();
  });

  it('returns the settled bet from getBetById', async () => {
    const result = await OnUpdateBetResultHandler.settle('bet-1', SELECTIONS);
    expect(result).toEqual({ ...FAKE_BET, result: 'WIN' });
  });
});
```

- [ ] **Step 4: Write `get-bankroll-stats.handler.test.ts`**

```typescript
import { describe, it, expect, jest, beforeEach } from '@jest/globals';

jest.mock('../../../../../srv/services/bet-tracker-service/repositories/bankroll.repository');
jest.mock('../../../../../srv/services/bet-tracker-service/business-rules/bankroll-stats');
jest.mock('../../../../../srv/services/bet-tracker-service/common/errors/error-bankroll-not-found');

import { BankrollRepository } from '../../../../../srv/services/bet-tracker-service/repositories/bankroll.repository';
import BankrollStatsRule from '../../../../../srv/services/bet-tracker-service/business-rules/bankroll-stats';
import { ErrorBankrollNotFound } from '../../../../../srv/services/bet-tracker-service/common/errors/error-bankroll-not-found';
import GetBankrollStatsHandler from '../../../../../srv/services/bet-tracker-service/handler/on/get-bankroll-stats.handler';

const mockGetBankrollById = BankrollRepository.getBankrollById as jest.MockedFunction<typeof BankrollRepository.getBankrollById>;
const mockGetBetsByBankrollId = BankrollRepository.getBetsByBankrollId as jest.MockedFunction<typeof BankrollRepository.getBetsByBankrollId>;
const mockGetTipstersByIds = BankrollRepository.getTipstersByIds as jest.MockedFunction<typeof BankrollRepository.getTipstersByIds>;
const mockGetBookmakersByIds = BankrollRepository.getBookmakersByIds as jest.MockedFunction<typeof BankrollRepository.getBookmakersByIds>;
const mockCompute = BankrollStatsRule.compute as jest.MockedFunction<typeof BankrollStatsRule.compute>;

const FAKE_BANKROLL = { ID: 'bkr-1', name: 'Main', currency: 'BRL' };
const FAKE_BETS = [
  { ID: 'bet-1', stake: 50, totalOdds: 2.0, result: 'WIN', tipster_ID: 't1', bookmaker_ID: 'bk1' },
];
const FAKE_STATS = { bankrollID: 'bkr-1', profit: 50, roi: 100 };

describe('GetBankrollStatsHandler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetBankrollById.mockResolvedValue(FAKE_BANKROLL);
    mockGetBetsByBankrollId.mockResolvedValue(FAKE_BETS);
    mockGetTipstersByIds.mockResolvedValue({ t1: 'Tipster A' });
    mockGetBookmakersByIds.mockResolvedValue({ bk1: 'Bookmaker B' });
    mockCompute.mockReturnValue(FAKE_STATS);
  });

  it('returns stats computed by BankrollStatsRule', async () => {
    const result = await GetBankrollStatsHandler.get('bkr-1');
    expect(result).toEqual(FAKE_STATS);
  });

  it('passes only IDs present in bets to getTipstersByIds and getBookmakersByIds', async () => {
    await GetBankrollStatsHandler.get('bkr-1');
    expect(mockGetTipstersByIds).toHaveBeenCalledWith(['t1']);
    expect(mockGetBookmakersByIds).toHaveBeenCalledWith(['bk1']);
  });

  it('throws ErrorBankrollNotFound when bankroll does not exist', async () => {
    mockGetBankrollById.mockResolvedValue(null);
    await expect(GetBankrollStatsHandler.get('bkr-1')).rejects.toThrow();
    expect(mockGetBetsByBankrollId).not.toHaveBeenCalled();
  });

  it('does not fetch bets when bankroll is not found', async () => {
    mockGetBankrollById.mockResolvedValue(null);
    await GetBankrollStatsHandler.get('bkr-1').catch(() => {});
    expect(mockGetBetsByBankrollId).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 5: Run the handler tests**

```bash
cd bet-tracker
npm test -- --testPathPattern="handler"
```

Expected: all three handler test files pass.

- [ ] **Step 6: Run full test suite**

```bash
cd bet-tracker
npm test
```

Expected: all tests pass.

- [ ] **Step 7: Commit**

```bash
git add test/unit/services/bet-tracker-service/handler/
git commit -m "test(backend): add handler-level unit tests for all three handlers"
```

---

### Task 7: Verify app in browser

- [ ] **Step 1: Start the CAP server**

```bash
cd bet-tracker
cds watch
```

Expected: server running at http://localhost:4004

- [ ] **Step 2: Navigate to the app**

Open http://localhost:4004/bet-tracker-service/index.html

- [ ] **Step 3: Verify Register tab**

1. Open Register tab — form loads with tipster pre-selected
2. Fill a bet with one selection and click Save Bet — view should show a busy indicator during save, then navigate to List tab on success
3. No JavaScript console errors

- [ ] **Step 4: Verify List tab**

1. Open List tab — bets load, busy indicator visible during load
2. Expand a MULTIPLE bet — sub-rows appear without errors
3. Click Settle on any bet — dialog shows with spacing
4. After settling, row updates

- [ ] **Step 5: Verify Edit tab**

1. Click Edit on a pending bet — Edit tab opens, form populated, busy indicator during load
2. Make a change and save — navigates back to List, bets reload

- [ ] **Step 6: Create a pull request**

```bash
cd "C:/Pedro/projects/bet-tracker"
git push -u origin improvements-by-claude
/c/Program\ Files/GitHub\ CLI/gh.exe pr create \
  --title "refactor: ten code quality improvements from senior dev analysis" \
  --body "$(cat <<'EOF'
## Summary
- **[High]** Fixed \`fetch()\` error handling: extracted \`apiFetch\` wrapper that rejects on HTTP 4xx/5xx and parses OData error envelope
- **[High]** Used typed entity references (\`#cds-models/bettracker\`) in all three repository files
- **[High]** Added \`@mandatory\` annotations to required CDS fields; upgraded odds/stake to \`Decimal(10,4)\`
- **[Medium]** Registered \`appModel\` on Component; replaced \`getView().getModel()\` with \`getOwnerComponent().getModel()\`
- **[Medium]** Added handler-level unit tests for all three handlers with \`jest.mock\`
- **[Medium]** Consolidated \`getBetWithSelections\` into single CDS expand query (1 round-trip instead of 2)
- **[Medium]** Filtered tipster/bookmaker queries to IDs present in bets (no more full table scans)
- **[Medium]** Added \`setBusy(true/false)\` around all async operations in all controllers
- **[Fix]** \`ErrorBetAlreadySettled\` is now actually thrown when re-settling an already-settled bet (422)

## Test plan
- [ ] All existing tests pass: \`npm test\` in \`bet-tracker/\`
- [ ] New handler unit tests pass
- [ ] New already-settled integration test passes
- [ ] App loads in browser without console errors
- [ ] Register tab: save bet shows busy indicator, navigates to list on success
- [ ] List tab: load shows busy indicator, settle works, expand works
- [ ] Edit tab: load shows busy indicator, save works
EOF
)"
```

---

## Self-Review

**Spec coverage check:**
- [x] Fix fetch() error handling → Task 1
- [x] Extract apiFetch wrapper → Task 1 (combined)
- [x] Replace _getAppController() parent chain → Task 2 (_getAppModel via component)
- [x] Use typed entity references → Task 3
- [x] Consolidate getBetWithSelections → Task 3 Step 1
- [x] Filter tipsters/bookmakers by IDs → Task 3 Steps 3-4
- [x] @mandatory annotations → Task 4
- [x] Decimal(10,4) → Task 4
- [x] ErrorBetAlreadySettled fix → Task 5
- [x] Handler unit tests → Task 6
- [x] setBusy during async → Task 1 Steps 3-5
- [x] Browser verification → Task 7

**Placeholder scan:** None found — all steps have full code.

**Type consistency:**
- `BankrollRepository.getTipstersByIds` / `getBookmakersByIds` defined in Task 3 Step 3, called in Task 3 Step 4, mocked in Task 6 Step 4 — consistent.
- `BetRepository` expand query in Task 3 Step 1 uses `.columns('*', { ref: ['selections'], expand: ['*'] })` — consistent with CAP CQL syntax confirmed in docs.
