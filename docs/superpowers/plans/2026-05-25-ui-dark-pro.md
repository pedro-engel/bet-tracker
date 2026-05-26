# Dark Pro UI Enhancement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply Dark Pro visual style to the bet-tracker UI5 frontend across all three views, with expandable bet rows showing selections as indented sub-rows.

**Architecture:** Switch the OpenUI5 theme from `sap_horizon` to `sap_horizon_dark` to dark-skin all controls automatically. Add a single `custom.css` file with the Dark Pro palette, status pill classes, sub-row indent class, and inline-form class. Replace the `ListBets` table's XML items template with a `bindItems` factory function that renders bet rows or selection sub-rows based on a `_type` flag in a flat `displayItems` model array. Forms get pure styling changes via CSS classes — no logic changes.

**Tech Stack:** OpenUI5 (CDN, `sap_horizon_dark` theme), plain CSS, vanilla JavaScript controllers (no build step). Backend untouched (CAP/TypeScript with Jest test suite — must continue passing).

**Reference spec:** [docs/superpowers/specs/2026-05-25-ui-dark-pro-design.md](../specs/2026-05-25-ui-dark-pro-design.md)

**Frontend rule:** Only SAP UI5 controls + XML views. Never use `sap/ui/core/HTML` or inject HTML strings.

**Manual verification:** No frontend test runner exists. Each task ends with manual browser verification + a backend `npm test` run (must stay at 117 passing) to confirm nothing breaks.

---

### Task 1: Theme Switch + Empty `custom.css` Scaffold

**Files:**
- Modify: `bet-tracker/app/bet-tracker-service/index.html`
- Create: `bet-tracker/app/bet-tracker-service/custom.css`

- [ ] **Step 1: Read the current `index.html`**

Run: read `bet-tracker/app/bet-tracker-service/index.html` to confirm the current `<script>` bootstrap line.

Expected: `data-sap-ui-theme="sap_horizon"` is present on the UI5 bootstrap script tag.

- [ ] **Step 2: Switch the theme attribute**

Edit `bet-tracker/app/bet-tracker-service/index.html`. Change:

```
data-sap-ui-theme="sap_horizon"
```

to:

```
data-sap-ui-theme="sap_horizon_dark"
```

- [ ] **Step 3: Add the `custom.css` link**

In the same `index.html`, add this `<link>` tag inside the `<head>` AFTER the UI5 bootstrap script and BEFORE the closing `</head>`:

```html
<link rel="stylesheet" href="custom.css">
```

- [ ] **Step 4: Create empty `custom.css`**

Create `bet-tracker/app/bet-tracker-service/custom.css` with this placeholder content:

```css
/* Dark Pro custom styles — populated in subsequent tasks */
```

- [ ] **Step 5: Manual verification — start the server**

Run: `cd bet-tracker && cds watch` (in a separate terminal, or already running)

Open `http://localhost:4004` and click into the bet tracker UI app launcher.

Expected: app loads with a dark UI5 theme. The page background, tabs, table, and form fields look dark (default `sap_horizon_dark` colours, not yet Dark Pro). No console errors.

- [ ] **Step 6: Run backend tests to confirm nothing broke**

Run: `cd bet-tracker && npm test`

Expected: `Tests: 117 passed, 117 total`

- [ ] **Step 7: Commit**

```bash
git add bet-tracker/app/bet-tracker-service/index.html bet-tracker/app/bet-tracker-service/custom.css
git commit -m "feat(ui): switch theme to sap_horizon_dark and scaffold custom.css"
```

---

### Task 2: Dark Pro Palette + Status Pill Classes in `custom.css`

**Files:**
- Modify: `bet-tracker/app/bet-tracker-service/custom.css`

- [ ] **Step 1: Add Dark Pro background overrides**

Replace the contents of `bet-tracker/app/bet-tracker-service/custom.css` with:

```css
/* ─── Dark Pro palette overrides ─────────────────────────────────────────── */
html, body, .sapMPage, .sapMPageBgStandard {
  background: #0f172a !important;
}

.sapMPageHeader, .sapMITB, .sapMITBFilter, .sapMTB,
.sapMListTbl thead, .sapMListTblHeader {
  background: #1e293b !important;
}

.sapMListTblRow, .sapMListItem {
  background: transparent !important;
  border-color: #334155 !important;
}

.sapMListTbl tbody tr:nth-child(odd) .sapMListTblCell {
  background: #131e2e !important;
}

.sapMListTblCell, .sapMText, .sapMLabel, .sapMTitle {
  color: #e2e8f0 !important;
}

.sapMListTblHeaderCell .sapMLabel,
.sapMListTblHeaderCell .sapMText {
  color: #94a3b8 !important;
  text-transform: uppercase;
  font-size: 0.7rem;
  letter-spacing: 0.05em;
}

/* ─── Status pills ───────────────────────────────────────────────────────── */
.bt-status-pill {
  display: inline-block;
  border-radius: 10px;
  padding: 2px 10px;
  font-size: 0.75rem;
  font-weight: 600;
}

.bt-pill-win       { background: #1e3a2f; color: #4ade80; }
.bt-pill-loss      { background: #3a1e1e; color: #f87171; }
.bt-pill-pending   { background: #2a2a1e; color: #facc15; }
.bt-pill-void      { background: #1e293b; color: #94a3b8; }
.bt-pill-cancelled { background: #1e293b; color: #94a3b8; }
.bt-pill-halfwin   { background: #2a1e0f; color: #fb923c; }
.bt-pill-halfloss  { background: #2a1e0f; color: #fb923c; }

/* ─── Sub-row indent ─────────────────────────────────────────────────────── */
.bt-subrow-indent {
  border-left: 2px solid #6366f1;
  padding-left: 12px;
  margin-left: 24px;
}

/* ─── Inline create-new forms (bookmaker, tipster, match, team, comp) ────── */
.bt-inline-form {
  background: #1e293b !important;
  border-left: 3px solid #6366f1 !important;
  border-radius: 0 4px 4px 0;
  padding: 8px 12px;
  margin-top: 4px;
}

/* ─── Selection cards in Register/Edit views ─────────────────────────────── */
.bt-selection-card {
  background: #1e293b;
  border: 1px solid #334155;
  border-radius: 6px;
  padding: 12px;
  margin-bottom: 8px;
}
```

- [ ] **Step 2: Manual verification — reload the app**

Reload the bet tracker page in the browser (hard reload: Ctrl+Shift+R).

Expected: the body is deep navy (`#0f172a`), the toolbar/tab bar is `#1e293b`, table rows have alternating subtle tint, table header text is muted grey uppercase. Status pills are NOT yet styled (still default `ObjectStatus` colours) — that's Task 3.

- [ ] **Step 3: Run backend tests**

Run: `cd bet-tracker && npm test`

Expected: `Tests: 117 passed, 117 total`

- [ ] **Step 4: Commit**

```bash
git add bet-tracker/app/bet-tracker-service/custom.css
git commit -m "feat(ui): add Dark Pro palette, status pills, and sub-row CSS classes"
```

---

### Task 3: Refactor `ListBets` to Factory Rendering With Bet-Row-Only Output

**Files:**
- Modify: `bet-tracker/app/bet-tracker-service/view/ListBets.view.xml`
- Modify: `bet-tracker/app/bet-tracker-service/controller/ListBets.controller.js`

This task replaces the XML items template with a JS factory. We render only bet rows here (no expand yet) to keep the change atomic — sub-rows arrive in Task 4.

- [ ] **Step 1: Update column definitions in the XML view**

Open `bet-tracker/app/bet-tracker-service/view/ListBets.view.xml`.

Replace the `<columns>` block (currently 8 columns) with this 9-column version (adds a narrow first toggle column):

```xml
<columns>
    <Column width="3%"><Text text=""/></Column>
    <Column width="27%"><Text text="Selections"/></Column>
    <Column width="8%"><Text text="Type"/></Column>
    <Column width="9%"><Text text="Stake"/></Column>
    <Column width="8%"><Text text="Odds"/></Column>
    <Column width="12%"><Text text="Bookmaker"/></Column>
    <Column width="10%"><Text text="Result"/></Column>
    <Column width="12%"><Text text="Placed At"/></Column>
    <Column width="11%"><Text text="Actions"/></Column>
</columns>
```

- [ ] **Step 2: Remove the XML `<items>` template**

In the same file, delete the entire `<items>` ... `</items>` block (the `<ColumnListItem>` template and its contents). The `<Table>` should now look like:

```xml
<Table id="betsTable" items="{listModel>/displayItems}" growing="true" growingThreshold="20">
    <columns>
        <!-- columns from Step 1 -->
    </columns>
</Table>
```

(Keep the columns block, drop the items block. The `items=` binding path also changes from `/bets` to `/displayItems`.)

- [ ] **Step 3: Update the controller imports**

Open `bet-tracker/app/bet-tracker-service/controller/ListBets.controller.js`.

Replace the `sap.ui.define` dependency list (currently 11 imports) with this 14-import version that adds `ColumnListItem`, `CustomListItem`, `Text`, `ObjectStatus`, `FlexBox`, and `VBox`:

```js
sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/Dialog",
    "sap/m/VBox",
    "sap/m/FlexBox",
    "sap/m/Select",
    "sap/ui/core/Item",
    "sap/m/Label",
    "sap/m/HBox",
    "sap/m/Button",
    "sap/m/Text",
    "sap/m/ObjectStatus",
    "sap/m/ColumnListItem",
    "sap/m/CustomListItem",
    "sap/m/MessageToast",
    "sap/m/MessageBox"
], function (Controller, JSONModel, Dialog, VBox, FlexBox, Select, Item, Label, HBox, Button, Text, ObjectStatus, ColumnListItem, CustomListItem, MessageToast, MessageBox) {
    "use strict";
```

- [ ] **Step 4: Add a result→pill class map alongside `RESULT_STATES`**

Just below the existing `RESULT_STATES` constant in `ListBets.controller.js`, add this map:

```js
var RESULT_PILL_CLASSES = {
    PENDING:   "bt-status-pill bt-pill-pending",
    WIN:       "bt-status-pill bt-pill-win",
    LOSS:      "bt-status-pill bt-pill-loss",
    VOID:      "bt-status-pill bt-pill-void",
    HALF_WIN:  "bt-status-pill bt-pill-halfwin",
    HALF_LOSS: "bt-status-pill bt-pill-halfloss",
    CANCELLED: "bt-status-pill bt-pill-cancelled"
};
```

- [ ] **Step 5: Replace `onInit` to set up the factory**

Replace the existing `onInit` method in `ListBets.controller.js` with this version:

```js
        onInit: function () {
            // Model now holds raw bets and a flat displayItems array (factory binds to displayItems)
            var oListModel = new JSONModel({ bets: [], displayItems: [] });
            this.getView().setModel(oListModel, "listModel");
            this._currentSettleBetId = null;
            this._settleDialog = null;

            // Wire the factory once on init
            var oTable = this.getView().byId("betsTable");
            oTable.bindItems({
                path: "listModel>/displayItems",
                factory: this._rowFactory.bind(this)
            });

            this._loadBets();
        },
```

- [ ] **Step 6: Add the `_rowFactory` method**

Add this new method to the controller (anywhere in the returned object — keeping methods grouped is fine):

```js
        // Factory dispatches to bet-row or selection-row builder based on _type
        _rowFactory: function (sId, oContext) {
            var oItem = oContext.getObject();
            if (oItem._type === "selection") {
                return this._buildSelectionRow(sId, oItem);
            }
            return this._buildBetRow(sId, oItem);
        },
```

- [ ] **Step 7: Add the `_buildBetRow` method**

Add this method to the controller:

```js
        // Build a bet row: toggle, summary, type, stake, odds, bookmaker, result, date, actions
        _buildBetRow: function (sId, oBet) {
            var that = this;
            return new ColumnListItem(sId, {
                cells: [
                    new Button({
                        icon: oBet._expanded ? "sap-icon://navigation-down-arrow" : "sap-icon://navigation-right-arrow",
                        type: "Transparent",
                        tooltip: oBet._expanded ? "Collapse" : "Expand",
                        press: function () { that.onToggleRow(oBet.ID); }
                    }),
                    new Text({ text: oBet._selectionsSummary }),
                    new Text({ text: oBet.betType }),
                    new Text({ text: oBet.stake }),
                    new Text({ text: oBet.totalOdds }),
                    new Text({ text: oBet._bookmakerName }),
                    new ObjectStatus({
                        text: oBet.result,
                        state: RESULT_STATES[oBet.result] || "None"
                    }).addStyleClass(RESULT_PILL_CLASSES[oBet.result] || "bt-status-pill bt-pill-pending"),
                    new Text({ text: oBet._placedAtFormatted }),
                    new HBox({
                        items: [
                            new Button({
                                icon: "sap-icon://edit",
                                type: "Transparent",
                                tooltip: "Edit Bet",
                                press: function () { that._getAppController().openEditTab(oBet.ID); }
                            }),
                            new Button({
                                icon: "sap-icon://expand",
                                type: "Transparent",
                                tooltip: "Settle",
                                press: function () { that._openSettleDialogForBet(oBet.ID); }
                            })
                        ]
                    })
                ]
            });
        },
```

- [ ] **Step 8: Add a stub `_buildSelectionRow` (real impl in Task 4)**

Add this stub to the controller — it returns an empty `CustomListItem` until Task 4 fills it in. Without the stub the factory crashes if a `_type === 'selection'` slips in.

```js
        // Stub — implemented in Task 4 (expandable rows)
        _buildSelectionRow: function (sId, oSel) {
            return new CustomListItem(sId, { content: [] });
        },
```

- [ ] **Step 9: Add a stub `onToggleRow` (real impl in Task 4)**

Add this stub:

```js
        // Stub — implemented in Task 4 (expandable rows)
        onToggleRow: function (sBetId) {
            // intentionally empty — Task 4 wires this up
        },
```

- [ ] **Step 10: Refactor `onOpenSettleDialog` into `_openSettleDialogForBet`**

The old `onOpenSettleDialog` reads `betId` from `oEvent.getSource().data("betId")`. Since we now pass the id directly, refactor to take a string:

Find the existing `onOpenSettleDialog: function (oEvent) {` method. Replace its first two lines:

```js
        onOpenSettleDialog: function (oEvent) {
            var sBetId = oEvent.getSource().data("betId");
```

with:

```js
        _openSettleDialogForBet: function (sBetId) {
```

The rest of the method body stays exactly as-is (it already uses `sBetId`).

Also delete the old `onEditBet` method — it's no longer referenced from XML (the factory wires `openEditTab` directly).

- [ ] **Step 11: Update `_loadBets` to populate `displayItems`**

Replace the existing `_loadBets` method with this version. The mapper now writes to both `/bets` (raw) and `/displayItems` (flat), and adds `_expanded: false`, `_type: "bet"`, and `_selectionCount`:

```js
        _loadBets: function () {
            var oView = this.getView();
            var oListModel = oView.getModel("listModel");
            var that = this;

            fetch(BASE_URL + "/Bets?$expand=selections,bookmaker&$orderby=placedAt desc")
                .then(function (r) { return r.json(); })
                .then(function (data) {
                    var aBets = (data.value || []).map(function (oBet) {
                        var iCount = (oBet.selections || []).length;
                        var sSummary;
                        if (iCount === 0) {
                            sSummary = "(no selections)";
                        } else if (iCount === 1) {
                            sSummary = oBet.selections[0].pick || "(unnamed pick)";
                        } else {
                            sSummary = iCount + " selections";
                        }
                        return Object.assign({}, oBet, {
                            _type: "bet",
                            _expanded: false,
                            _selectionCount: iCount,
                            _selectionsSummary: sSummary,
                            _bookmakerName: oBet.bookmaker ? oBet.bookmaker.name : "",
                            _resultState: RESULT_STATES[oBet.result] || "None",
                            _placedAtFormatted: oBet.placedAt ? new Date(oBet.placedAt).toLocaleDateString("pt-BR") : ""
                        });
                    });
                    oListModel.setProperty("/bets", aBets);
                    oListModel.setProperty("/displayItems", that._buildDisplayItems(aBets));
                    that._populateBookmakerFilter(aBets);
                })
                .catch(function (err) {
                    MessageBox.error("Failed to load bets: " + err.message);
                });
        },
```

- [ ] **Step 12: Add `_buildDisplayItems` helper**

Add this method (Task 4 will extend it to include selection sub-rows; for now it returns just bets):

```js
        // Flatten bets into displayItems (Task 4 splices in selection sub-rows for expanded bets)
        _buildDisplayItems: function (aBets) {
            var aFlat = [];
            aBets.forEach(function (oBet) {
                aFlat.push(oBet);
            });
            return aFlat;
        },
```

- [ ] **Step 13: Update `onFilterChange` to use the same flow**

Replace the existing `onFilterChange` method with this version:

```js
        onFilterChange: function () {
            var oView = this.getView();
            var sResult = oView.byId("filterResult").getSelectedKey();
            var sBookmaker = oView.byId("filterBookmaker").getSelectedKey();
            var sType = oView.byId("filterType").getSelectedKey();
            var oListModel = oView.getModel("listModel");
            var that = this;

            fetch(BASE_URL + "/Bets?$expand=selections,bookmaker&$orderby=placedAt desc")
                .then(function (r) { return r.json(); })
                .then(function (data) {
                    var aBets = (data.value || []).map(function (oBet) {
                        var iCount = (oBet.selections || []).length;
                        var sSummary;
                        if (iCount === 0) { sSummary = "(no selections)"; }
                        else if (iCount === 1) { sSummary = oBet.selections[0].pick || "(unnamed pick)"; }
                        else { sSummary = iCount + " selections"; }
                        return Object.assign({}, oBet, {
                            _type: "bet",
                            _expanded: false,
                            _selectionCount: iCount,
                            _selectionsSummary: sSummary,
                            _bookmakerName: oBet.bookmaker ? oBet.bookmaker.name : "",
                            _resultState: RESULT_STATES[oBet.result] || "None",
                            _placedAtFormatted: oBet.placedAt ? new Date(oBet.placedAt).toLocaleDateString("pt-BR") : ""
                        });
                    }).filter(function (oBet) {
                        if (sResult && oBet.result !== sResult) { return false; }
                        if (sBookmaker && oBet._bookmakerName !== sBookmaker) { return false; }
                        if (sType && oBet.betType !== sType) { return false; }
                        return true;
                    });
                    oListModel.setProperty("/bets", aBets);
                    oListModel.setProperty("/displayItems", that._buildDisplayItems(aBets));
                });
        },
```

- [ ] **Step 14: Manual verification**

Reload the app in the browser. Click the **List Bets** tab.

Expected:
- Table renders all bets with the new toggle column on the left (chevron-right icon, no action when clicked yet)
- For SINGLE bets, the Selections cell shows the single pick text
- For MULTIPLE bets, the Selections cell shows e.g. `2 selections`
- Result column shows pills with the Dark Pro colour palette (green WIN, red LOSS, yellow PENDING, etc.)
- Edit and Settle action buttons in the rightmost column still work (clicking Edit opens the edit tab; clicking Settle opens the settle dialog)
- Filters (Result, Bookmaker, Type, Clear Filters) still work
- No console errors

- [ ] **Step 15: Run backend tests**

Run: `cd bet-tracker && npm test`

Expected: `Tests: 117 passed, 117 total`

- [ ] **Step 16: Commit**

```bash
git add bet-tracker/app/bet-tracker-service/view/ListBets.view.xml bet-tracker/app/bet-tracker-service/controller/ListBets.controller.js
git commit -m "feat(ui): refactor ListBets to factory rendering with status pills"
```

---

### Task 4: Expandable Sub-Rows for Bet Selections

**Files:**
- Modify: `bet-tracker/app/bet-tracker-service/controller/ListBets.controller.js`

- [ ] **Step 1: Replace the `_buildSelectionRow` stub with the real implementation**

Locate the stub `_buildSelectionRow` from Task 3 step 8 and replace it with:

```js
        // Build an indented sub-row for one selection: pick, market, odds, status pill
        _buildSelectionRow: function (sId, oSel) {
            var oIndentBox = new VBox({
                items: [
                    new HBox({
                        alignItems: "Center",
                        items: [
                            new Text({ text: oSel.pick || "(unnamed pick)" }).addStyleClass("sapUiSmallMarginEnd"),
                            new Text({ text: oSel.marketType || "" }).addStyleClass("sapUiSmallMarginEnd sapUiContentLabelColor"),
                            new Text({ text: "@ " + (oSel.odds != null ? oSel.odds : "—") }).addStyleClass("sapUiSmallMarginEnd"),
                            new ObjectStatus({
                                text: oSel.result || "PENDING",
                                state: RESULT_STATES[oSel.result] || "None"
                            }).addStyleClass(RESULT_PILL_CLASSES[oSel.result] || "bt-status-pill bt-pill-pending")
                        ]
                    })
                ]
            }).addStyleClass("bt-subrow-indent");

            return new CustomListItem(sId, { content: [oIndentBox] });
        },
```

- [ ] **Step 2: Replace the `onToggleRow` stub with the real implementation**

Locate the stub `onToggleRow` from Task 3 step 9 and replace it with:

```js
        // Toggle the _expanded flag for a bet and rebuild displayItems
        onToggleRow: function (sBetId) {
            var oListModel = this.getView().getModel("listModel");
            var aBets = oListModel.getProperty("/bets");
            var oBet = aBets.find(function (b) { return b.ID === sBetId; });
            if (!oBet) { return; }
            oBet._expanded = !oBet._expanded;
            oListModel.setProperty("/bets", aBets);
            oListModel.setProperty("/displayItems", this._buildDisplayItems(aBets));
        },
```

- [ ] **Step 3: Extend `_buildDisplayItems` to splice in sub-rows for expanded bets**

Replace the existing `_buildDisplayItems` (added in Task 3 step 12) with this version:

```js
        // Flatten bets into displayItems; for each expanded bet, splice in selection sub-rows after it
        _buildDisplayItems: function (aBets) {
            var aFlat = [];
            aBets.forEach(function (oBet) {
                aFlat.push(oBet);
                if (oBet._expanded && oBet.selections && oBet.selections.length > 0) {
                    oBet.selections.forEach(function (oSel) {
                        aFlat.push({
                            _type: "selection",
                            _parentId: oBet.ID,
                            ID: oSel.ID,
                            pick: oSel.pick,
                            marketType: oSel.marketType,
                            odds: oSel.odds,
                            result: oSel.result
                        });
                    });
                }
            });
            return aFlat;
        },
```

- [ ] **Step 4: Manual verification — basic expand/collapse**

Reload the app. Find a SINGLE bet row, click the chevron-right icon.

Expected:
- The icon flips to chevron-down
- One indented sub-row appears immediately below the bet, showing pick, market type (greyed), odds, and a status pill matching the bet's result
- Clicking the chevron again collapses the sub-row and flips the icon back

- [ ] **Step 5: Manual verification — multiple selections**

Find a MULTIPLE bet row (or create one if none exists). Expand it.

Expected:
- N indented sub-rows appear (one per selection), each with its own pick/market/odds/result pill
- Status pills on the sub-rows reflect each individual selection's result (which may differ from the parent bet's overall result)

- [ ] **Step 6: Manual verification — multiple bets expanded simultaneously**

Expand two different bets. Then click filters or refresh.

Expected:
- Both stay expanded after individual toggles
- After hitting "Clear Filters" or applying a filter, all rows collapse (this is intentional — `_loadBets`/`onFilterChange` reset `_expanded` to `false`)

- [ ] **Step 7: Run backend tests**

Run: `cd bet-tracker && npm test`

Expected: `Tests: 117 passed, 117 total`

- [ ] **Step 8: Commit**

```bash
git add bet-tracker/app/bet-tracker-service/controller/ListBets.controller.js
git commit -m "feat(ui): expandable bet rows with indented selection sub-rows"
```

---

### Task 5: Inline Form Styling (Bookmaker / Tipster XML Forms)

**Files:**
- Modify: `bet-tracker/app/bet-tracker-service/view/RegisterBet.view.xml`
- Modify: `bet-tracker/app/bet-tracker-service/view/EditBet.view.xml`

- [ ] **Step 1: Add `bt-inline-form` class in `RegisterBet.view.xml`**

Open `bet-tracker/app/bet-tracker-service/view/RegisterBet.view.xml`.

Find the line:

```xml
<l:VerticalLayout id="newBookmakerForm" visible="false" width="100%" class="sapUiTinyMarginTop">
```

Replace with:

```xml
<l:VerticalLayout id="newBookmakerForm" visible="false" width="100%" class="sapUiTinyMarginTop bt-inline-form">
```

Find the line:

```xml
<l:VerticalLayout id="newTipsterForm" visible="false" width="100%" class="sapUiTinyMarginTop">
```

Replace with:

```xml
<l:VerticalLayout id="newTipsterForm" visible="false" width="100%" class="sapUiTinyMarginTop bt-inline-form">
```

- [ ] **Step 2: Add `bt-inline-form` class in `EditBet.view.xml`**

Open `bet-tracker/app/bet-tracker-service/view/EditBet.view.xml`.

Find the line:

```xml
<l:VerticalLayout id="editNewBookmakerForm" visible="false" width="100%" class="sapUiTinyMarginTop">
```

Replace with:

```xml
<l:VerticalLayout id="editNewBookmakerForm" visible="false" width="100%" class="sapUiTinyMarginTop bt-inline-form">
```

Find the line:

```xml
<l:VerticalLayout id="editNewTipsterForm" visible="false" width="100%" class="sapUiTinyMarginTop">
```

Replace with:

```xml
<l:VerticalLayout id="editNewTipsterForm" visible="false" width="100%" class="sapUiTinyMarginTop bt-inline-form">
```

- [ ] **Step 3: Manual verification**

Reload the app. Navigate to the **Register Bet** tab.

Click the **+ New** button next to the Bookmaker dropdown.

Expected: a small inline form slides in with a `#1e293b` background and a `#6366f1` (indigo) left border, visually separated from the parent form.

Repeat for the Tipster `+ New` button.

Switch to **Edit Bet** (open any existing bet), repeat both checks for the editNewBookmakerForm and editNewTipsterForm.

- [ ] **Step 4: Run backend tests**

Run: `cd bet-tracker && npm test`

Expected: `Tests: 117 passed, 117 total`

- [ ] **Step 5: Commit**

```bash
git add bet-tracker/app/bet-tracker-service/view/RegisterBet.view.xml bet-tracker/app/bet-tracker-service/view/EditBet.view.xml
git commit -m "feat(ui): style inline bookmaker/tipster forms with indigo accent"
```

---

### Task 6: Inline Form Styling for Programmatic Forms (Match / Team / Competition)

**Files:**
- Modify: `bet-tracker/app/bet-tracker-service/controller/RegisterBet.controller.js`

- [ ] **Step 1: Add `bt-inline-form` to `_buildNewMatchForm`**

Open `bet-tracker/app/bet-tracker-service/controller/RegisterBet.controller.js`.

Find this line in `_buildNewMatchForm`:

```js
            var oForm = new VerticalLayout({ class: "sapUiTinyMarginTop sapUiTinyMarginBegin" });
```

Replace with:

```js
            var oForm = new VerticalLayout({ class: "sapUiTinyMarginTop sapUiTinyMarginBegin bt-inline-form" });
```

- [ ] **Step 2: Add `bt-inline-form` to `_buildInlineTeamForm`**

In the same file, find this line in `_buildInlineTeamForm`:

```js
            var oForm = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop" });
```

Replace with:

```js
            var oForm = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop bt-inline-form" });
```

- [ ] **Step 3: Add `bt-inline-form` to `_buildInlineCompetitionForm`**

In the same file, find this line in `_buildInlineCompetitionForm`:

```js
            var oForm = new VerticalLayout({ class: "sapUiTinyMarginTop", width: "100%" });
```

Replace with:

```js
            var oForm = new VerticalLayout({ class: "sapUiTinyMarginTop bt-inline-form", width: "100%" });
```

- [ ] **Step 4: Manual verification**

Reload the app. Navigate to **Register Bet**. In a selection card:

1. Open the Match dropdown, pick `+ New Match`. Expected: the inline match form has the Dark Pro indigo-bordered styling.
2. Inside the new match form, pick `+ New Team` for Home or Away. Expected: the team form is also styled.
3. Pick `+ New Competition` either at the selection level or inside the match form. Expected: the competition form is styled.

- [ ] **Step 5: Run backend tests**

Run: `cd bet-tracker && npm test`

Expected: `Tests: 117 passed, 117 total`

- [ ] **Step 6: Commit**

```bash
git add bet-tracker/app/bet-tracker-service/controller/RegisterBet.controller.js
git commit -m "feat(ui): style inline match/team/competition forms with indigo accent"
```

---

### Task 7: Selection Card Styling in Both Form Controllers

**Files:**
- Modify: `bet-tracker/app/bet-tracker-service/controller/RegisterBet.controller.js`
- Modify: `bet-tracker/app/bet-tracker-service/controller/EditBet.controller.js`

- [ ] **Step 1: Add `bt-selection-card` to RegisterBet `_buildSelectionCard`**

Open `bet-tracker/app/bet-tracker-service/controller/RegisterBet.controller.js`.

Find this line in `_buildSelectionCard`:

```js
            var oCard = new VBox({ class: "sapUiTinyMargin sapUiSmallMarginBottom", renderType: "Bare" });
```

Replace with:

```js
            var oCard = new VBox({ class: "sapUiTinyMargin sapUiSmallMarginBottom bt-selection-card", renderType: "Bare" });
```

- [ ] **Step 2: Add `bt-selection-card` to EditBet `_buildSelectionCard`**

Open `bet-tracker/app/bet-tracker-service/controller/EditBet.controller.js`.

Find this line in `_buildSelectionCard`:

```js
            var oCard = new VBox({ class: "sapUiTinyMargin sapUiSmallMarginBottom", renderType: "Bare" });
```

Replace with:

```js
            var oCard = new VBox({ class: "sapUiTinyMargin sapUiSmallMarginBottom bt-selection-card", renderType: "Bare" });
```

- [ ] **Step 3: Manual verification**

Reload the app. Navigate to **Register Bet**. Switch the Bet Type to MULTIPLE — this triggers two selection cards to render.

Expected: each selection card has a `#1e293b` background, `#334155` border, rounded corners, and clear visual separation from neighbouring cards.

Open an existing MULTIPLE bet via the **Edit** action button. Same expectation: the existing selection cards are styled.

- [ ] **Step 4: Run backend tests**

Run: `cd bet-tracker && npm test`

Expected: `Tests: 117 passed, 117 total`

- [ ] **Step 5: Commit**

```bash
git add bet-tracker/app/bet-tracker-service/controller/RegisterBet.controller.js bet-tracker/app/bet-tracker-service/controller/EditBet.controller.js
git commit -m "feat(ui): style selection cards in Register and Edit views"
```

---

### Task 8: Final Cross-View Polish & End-to-End Verification

**Files:**
- Possibly modify: `bet-tracker/app/bet-tracker-service/custom.css` (only if visual issues found)

- [ ] **Step 1: End-to-end run-through — List view**

Reload the app. Verify the List view holistically:

- [ ] Body background is deep navy (`#0f172a`)
- [ ] Filter toolbar is `#1e293b`
- [ ] Table header text is muted grey, uppercase
- [ ] Alternating rows have subtle tint
- [ ] All result pills are coloured per the palette (green/red/yellow/grey/orange)
- [ ] Toggle chevron is visible at left of every row
- [ ] Expanding a row reveals indented sub-rows with indigo left border
- [ ] Selections summary shows "N selections" for multi-leg bets, single pick text otherwise
- [ ] Edit and Settle action buttons remain functional
- [ ] Settle dialog (click expand icon) opens with dark styling

- [ ] **Step 2: End-to-end run-through — Register Bet**

Click **Register Bet** tab. Verify:

- [ ] Form labels and inputs are dark-themed
- [ ] Bankroll/Bookmaker/Tipster/Type/Direction selects are dark
- [ ] `+ New Bookmaker` and `+ New Tipster` reveal indigo-accented inline forms
- [ ] Switching Bet Type to MULTIPLE renders selection cards with `bt-selection-card` styling
- [ ] Inside a selection: `+ New Match`, `+ New Team`, `+ New Competition` each reveal indigo-accented forms
- [ ] Save Bet button is `Emphasized` (indigo-tinted, theme-driven)

- [ ] **Step 3: End-to-end run-through — Edit Bet**

From the List view, click Edit on any existing bet. Verify:

- [ ] Form is populated with existing values, dark-themed
- [ ] Bet Type select is disabled (immutable per existing rule)
- [ ] Selection cards render with `bt-selection-card` styling
- [ ] `+ New Bookmaker` / `+ New Tipster` reveal indigo-accented forms
- [ ] Save and Cancel buttons function as expected

- [ ] **Step 4: Console check**

Open the browser DevTools console.

Expected: zero errors. UI5 may emit info/warning messages — those are fine. No "Uncaught" or "Failed to" errors.

- [ ] **Step 5: Run backend tests one final time**

Run: `cd bet-tracker && npm test`

Expected: `Tests: 117 passed, 117 total`

- [ ] **Step 6: Apply any minor polish fixes**

If during steps 1–4 you spot visual glitches (for example, a control that didn't pick up the dark theme — sometimes nested popovers or dialogs need explicit overrides), add targeted CSS to `custom.css`. Keep additions minimal and scoped.

If no issues found, skip this step.

- [ ] **Step 7: Final commit (only if step 6 made changes)**

```bash
git add bet-tracker/app/bet-tracker-service/custom.css
git commit -m "fix(ui): polish CSS for [specific issue]"
```

If no changes were needed in step 6, skip this step.
