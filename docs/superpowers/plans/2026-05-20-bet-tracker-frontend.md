# Bet Tracker Frontend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a SAP UI5 single-page frontend served by CAP with three tabs: List Bets (with inline settle), Register Bet (side-by-side form with inline entity creation), and Edit Bet (full edit).

**Architecture:** Plain SAP UI5 MVC (XML views + JS controllers), no build step, loaded from CDN. ODataModel V4 connects to the CAP `/bet-tracker-service/` endpoint. A shared JSON model holds app state (userId, selectedBetId, reference lists, form data). All fetch calls go through `fetch()` against CAP's action endpoints (`createBet`, `updateBetResult`) and standard OData CRUD for entity management.

**Tech Stack:** SAP UI5 (OpenUI5) from `https://sdk.openui5.org`, theme `sap_horizon`, `sap.m` + `sap.ui.layout` libs, `sap.ui.model.odata.v4.ODataModel`, plain JavaScript ES5-compatible (matching existing stats-analyst pattern).

---

## File Map

| File | Responsibility |
|------|---------------|
| `app/bet-tracker-service/index.html` | UI5 bootstrap, namespace root |
| `app/bet-tracker-service/index.js` | App entry point: creates XMLView, places at body |
| `app/bet-tracker-service/manifest.json` | UI5 app descriptor |
| `app/bet-tracker-service/i18n/i18n.properties` | All user-facing label strings |
| `app/bet-tracker-service/view/App.view.xml` | Shell: IconTabBar with 3 tabs, error MessageStrip |
| `app/bet-tracker-service/controller/App.controller.js` | Tab nav, shared JSON model init, Pedro Engel user fetch, cross-controller helpers |
| `app/bet-tracker-service/view/ListBets.view.xml` | Table + FilterBar + expandable settle row |
| `app/bet-tracker-service/controller/ListBets.controller.js` | Table binding, row expand/collapse, updateBetResult call |
| `app/bet-tracker-service/view/RegisterBet.view.xml` | HBox side-by-side: header fields left, dynamic selections right |
| `app/bet-tracker-service/controller/RegisterBet.controller.js` | Form state, inline entity creation, createBet call |
| `app/bet-tracker-service/view/EditBet.view.xml` | Same HBox layout as Register but pre-filled, with Remove selection button |
| `app/bet-tracker-service/controller/EditBet.controller.js` | Load bet data, PATCH header, PATCH/POST/DELETE selections |

---

## Task 1: Scaffold — index.html, index.js, manifest.json, i18n

**Files:**
- Create: `bet-tracker/app/bet-tracker-service/index.html`
- Create: `bet-tracker/app/bet-tracker-service/index.js`
- Create: `bet-tracker/app/bet-tracker-service/manifest.json`
- Create: `bet-tracker/app/bet-tracker-service/i18n/i18n.properties`

- [ ] **Step 1: Create index.html**

```html
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Bet Tracker</title>
    <script id="sap-ui-bootstrap"
        src="https://sdk.openui5.org/resources/sap-ui-core.js"
        data-sap-ui-theme="sap_horizon"
        data-sap-ui-libs="sap.m, sap.ui.layout"
        data-sap-ui-resourceroots='{"bettracker": "./"}'
        data-sap-ui-onInit="module:bettracker/index"
        data-sap-ui-compatVersion="edge"
        data-sap-ui-async="true">
    </script>
</head>
<body class="sapUiBody" id="content">
</body>
</html>
```

- [ ] **Step 2: Create index.js**

```javascript
sap.ui.define([
    "sap/ui/core/mvc/XMLView"
], function (XMLView) {
    "use strict";
    XMLView.create({
        viewName: "bettracker.view.App"
    }).then(function (oView) {
        oView.placeAt("content");
    });
});
```

- [ ] **Step 3: Create manifest.json**

```json
{
    "_version": "1.58.0",
    "sap.app": {
        "id": "bettracker",
        "type": "application",
        "title": "Bet Tracker",
        "applicationVersion": { "version": "1.0.0" }
    },
    "sap.ui": {
        "technology": "UI5",
        "deviceTypes": { "desktop": true, "tablet": false, "phone": false }
    },
    "sap.ui5": {
        "rootView": {
            "viewName": "bettracker.view.App",
            "type": "XML",
            "id": "app"
        },
        "models": {
            "i18n": {
                "type": "sap.ui.model.resource.ResourceModel",
                "settings": { "bundleName": "bettracker.i18n.i18n" }
            }
        }
    }
}
```

- [ ] **Step 4: Create i18n/i18n.properties**

```properties
appTitle=Bet Tracker

# Tabs
tabListBets=List Bets
tabRegisterBet=Register Bet
tabEditBet=Edit Bet

# Register / Edit form labels
labelBankroll=Bankroll
labelBookmaker=Bookmaker
labelTipster=Tipster
labelBetType=Bet Type
labelDirection=Direction
labelStake=Stake
labelPlacedAt=Placed At
labelNotes=Notes
labelMatch=Match
labelCompetition=Competition
labelDescription=Description
labelSport=Sport
labelMarketType=Market Type
labelPick=Pick
labelOdds=Odds
labelHomeTeam=Home Team
labelAwayTeam=Away Team
labelStartTime=Start Time
labelResult=Result
labelName=Name
labelCountry=Country

# Buttons
btnSaveBet=Save Bet
btnSaveResults=Save Results
btnSave=Save
btnCancel=Cancel
btnAddSelection=+ Add Selection
btnCreateNew=+ New
btnCreate=Create
btnSaveMatch=Save Match

# Error / info messages
msgUserNotFound=User 'Pedro Engel' not found. Please seed the database.
msgBetSaved=Bet registered successfully
msgResultsSaved=Results saved successfully
msgBetUpdated=Bet updated successfully
msgSelectBankroll=Please select a bankroll
msgSelectBookmaker=Please select a bookmaker
msgEnterStake=Please enter a stake
msgEnterOdds=Odds are required for all selections
msgEnterPick=Pick is required for all selections
msgAtLeastOneSelection=At least one selection is required
msgSingleOneSelection=SINGLE bets allow exactly one selection
```

- [ ] **Step 5: Verify CAP serves the app**

Start the backend: `cd bet-tracker && cds watch`

Open `http://localhost:4004` — you should see the CAP welcome page listing `/bet-tracker-service/` and the app link. Open `http://localhost:4004/bet-tracker-service/webapp/` — you should see a blank page (no view yet, that's fine).

- [ ] **Step 6: Commit**

```bash
git add bet-tracker/app/
git commit -m "feat: scaffold UI5 app shell (index, manifest, i18n)"
```

---

## Task 2: App Shell — IconTabBar with 3 tabs + shared model + user init

**Files:**
- Create: `bet-tracker/app/bet-tracker-service/view/App.view.xml`
- Create: `bet-tracker/app/bet-tracker-service/controller/App.controller.js`

- [ ] **Step 1: Create view/App.view.xml**

```xml
<mvc:View
    controllerName="bettracker.controller.App"
    xmlns:mvc="sap.ui.core.mvc"
    xmlns="sap.m"
    xmlns:l="sap.ui.layout"
    displayBlock="true">

    <App id="app">
        <pages>
            <Page title="{i18n>appTitle}" showHeader="true">
                <content>
                    <MessageStrip
                        id="userErrorStrip"
                        text="{i18n>msgUserNotFound}"
                        type="Error"
                        showIcon="true"
                        visible="false"
                        class="sapUiSmallMargin"/>
                    <IconTabBar
                        id="tabBar"
                        selectedKey="list"
                        select=".onTabSelect"
                        expandable="false"
                        class="sapUiNoContentPadding">
                        <items>
                            <IconTabFilter
                                key="list"
                                text="{i18n>tabListBets}"
                                icon="sap-icon://list"/>
                            <IconTabFilter
                                key="register"
                                text="{i18n>tabRegisterBet}"
                                icon="sap-icon://add"
                                enabled="{appModel>/userLoaded}"/>
                            <IconTabFilter
                                id="editTab"
                                key="edit"
                                text="{i18n>tabEditBet}"
                                icon="sap-icon://edit"
                                visible="false"/>
                        </items>
                        <content>
                            <mvc:XMLView
                                id="listView"
                                viewName="bettracker.view.ListBets"
                                visible="{= ${appModel>/activeTab} === 'list' }"/>
                            <mvc:XMLView
                                id="registerView"
                                viewName="bettracker.view.RegisterBet"
                                visible="{= ${appModel>/activeTab} === 'register' }"/>
                            <mvc:XMLView
                                id="editView"
                                viewName="bettracker.view.EditBet"
                                visible="{= ${appModel>/activeTab} === 'edit' }"/>
                        </content>
                    </IconTabBar>
                </content>
            </Page>
        </pages>
    </App>
</mvc:View>
```

- [ ] **Step 2: Create controller/App.controller.js**

```javascript
sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel"
], function (Controller, JSONModel) {
    "use strict";

    var BASE_URL = "/bet-tracker-service";

    return Controller.extend("bettracker.controller.App", {

        onInit: function () {
            // Shared app state model
            var oAppModel = new JSONModel({
                userId: null,
                userLoaded: false,
                activeTab: "list",
                selectedBetId: null,
                // Reference data loaded once
                bankrolls: [],
                bookmakers: [],
                tipsters: [],
                matches: [],
                teams: [],
                competitions: []
            });
            this.getOwnerComponent
                ? this.getView().setModel(oAppModel, "appModel")
                : this.getView().setModel(oAppModel, "appModel");

            this._loadUser();
            this._loadReferenceData();
        },

        // Fetch Pedro Engel user ID
        _loadUser: function () {
            var oView = this.getView();
            var oAppModel = oView.getModel("appModel");

            fetch(BASE_URL + "/Users?$filter=name eq 'Pedro Engel'&$top=1")
                .then(function (r) { return r.json(); })
                .then(function (data) {
                    var aUsers = data.value || [];
                    if (aUsers.length === 0) {
                        oView.byId("userErrorStrip").setVisible(true);
                        return;
                    }
                    oAppModel.setProperty("/userId", aUsers[0].ID);
                    oAppModel.setProperty("/userLoaded", true);
                    // Reload bankrolls now that we have userId
                    fetch(BASE_URL + "/Bankrolls?$filter=user_ID eq '" + aUsers[0].ID + "'")
                        .then(function (r) { return r.json(); })
                        .then(function (d) {
                            oAppModel.setProperty("/bankrolls", d.value || []);
                        });
                })
                .catch(function () {
                    oView.byId("userErrorStrip").setVisible(true);
                });
        },

        // Load bookmakers, tipsters, matches, teams, competitions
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
                fetch(BASE_URL + oEp.url)
                    .then(function (r) { return r.json(); })
                    .then(function (d) {
                        oAppModel.setProperty("/" + oEp.key, d.value || []);
                    });
            });
        },

        // Called by child controllers to reload reference data after inline creation
        reloadBookmakers: function () {
            var oAppModel = this.getView().getModel("appModel");
            fetch(BASE_URL + "/Bookmakers")
                .then(function (r) { return r.json(); })
                .then(function (d) { oAppModel.setProperty("/bookmakers", d.value || []); });
        },

        reloadTipsters: function () {
            var oAppModel = this.getView().getModel("appModel");
            fetch(BASE_URL + "/Tipsters")
                .then(function (r) { return r.json(); })
                .then(function (d) { oAppModel.setProperty("/tipsters", d.value || []); });
        },

        reloadTeams: function () {
            var oAppModel = this.getView().getModel("appModel");
            fetch(BASE_URL + "/Teams")
                .then(function (r) { return r.json(); })
                .then(function (d) { oAppModel.setProperty("/teams", d.value || []); });
        },

        reloadCompetitions: function () {
            var oAppModel = this.getView().getModel("appModel");
            fetch(BASE_URL + "/Competitions")
                .then(function (r) { return r.json(); })
                .then(function (d) { oAppModel.setProperty("/competitions", d.value || []); });
        },

        reloadMatches: function () {
            var oAppModel = this.getView().getModel("appModel");
            fetch(BASE_URL + "/Matches?$expand=homeTeam,awayTeam,competition")
                .then(function (r) { return r.json(); })
                .then(function (d) { oAppModel.setProperty("/matches", d.value || []); });
        },

        // Navigate to a tab by key
        navigateTo: function (sTabKey) {
            var oAppModel = this.getView().getModel("appModel");
            oAppModel.setProperty("/activeTab", sTabKey);
            this.getView().byId("tabBar").setSelectedKey(sTabKey);
        },

        // Show edit tab and navigate to it with a bet ID
        openEditTab: function (sBetId) {
            var oAppModel = this.getView().getModel("appModel");
            oAppModel.setProperty("/selectedBetId", sBetId);
            this.getView().byId("editTab").setVisible(true);
            this.navigateTo("edit");
        },

        // Hide edit tab and go back to list
        closeEditTab: function () {
            this.getView().byId("editTab").setVisible(false);
            this.navigateTo("list");
        },

        onTabSelect: function (oEvent) {
            var sKey = oEvent.getParameter("key");
            this.getView().getModel("appModel").setProperty("/activeTab", sKey);
        }
    });
});
```

- [ ] **Step 3: Verify in browser**

With `cds watch` running, open `http://localhost:4004/bet-tracker-service/webapp/`.

Expected: Page loads with title "Bet Tracker", an IconTabBar with "List Bets" tab active, "Register Bet" tab. The "Edit Bet" tab is hidden. No JS errors in console. If Pedro Engel doesn't exist in the DB yet, the error strip shows — that's expected.

- [ ] **Step 4: Commit**

```bash
git add bet-tracker/app/bet-tracker-service/view/App.view.xml bet-tracker/app/bet-tracker-service/controller/App.controller.js
git commit -m "feat: add app shell with IconTabBar and shared model"
```

---

## Task 3: List Bets — table, filters, inline settle

**Files:**
- Create: `bet-tracker/app/bet-tracker-service/view/ListBets.view.xml`
- Create: `bet-tracker/app/bet-tracker-service/controller/ListBets.controller.js`

- [ ] **Step 1: Create view/ListBets.view.xml**

```xml
<mvc:View
    controllerName="bettracker.controller.ListBets"
    xmlns:mvc="sap.ui.core.mvc"
    xmlns="sap.m"
    xmlns:l="sap.ui.layout"
    displayBlock="true">

    <l:VerticalLayout width="100%" class="sapUiContentPadding">

        <!-- Filter toolbar -->
        <Toolbar class="sapUiSmallMarginBottom">
            <Label text="Result:" class="sapUiSmallMarginEnd"/>
            <Select id="filterResult" change=".onFilterChange">
                <items>
                    <core:Item xmlns:core="sap.ui.core" key="" text="All"/>
                    <core:Item key="PENDING" text="Pending"/>
                    <core:Item key="WIN" text="Win"/>
                    <core:Item key="LOSS" text="Loss"/>
                    <core:Item key="VOID" text="Void"/>
                    <core:Item key="HALF_WIN" text="Half Win"/>
                    <core:Item key="HALF_LOSS" text="Half Loss"/>
                    <core:Item key="CANCELLED" text="Cancelled"/>
                </items>
            </Select>
            <Label text="Bookmaker:" class="sapUiSmallMarginBegin sapUiSmallMarginEnd"/>
            <Select id="filterBookmaker" change=".onFilterChange">
                <items>
                    <core:Item xmlns:core="sap.ui.core" key="" text="All"/>
                </items>
            </Select>
            <Label text="Type:" class="sapUiSmallMarginBegin sapUiSmallMarginEnd"/>
            <Select id="filterType" change=".onFilterChange">
                <items>
                    <core:Item xmlns:core="sap.ui.core" key="" text="All"/>
                    <core:Item key="SINGLE" text="Single"/>
                    <core:Item key="MULTIPLE" text="Multiple"/>
                    <core:Item key="SYSTEM" text="System"/>
                </items>
            </Select>
            <ToolbarSpacer/>
            <Button text="Refresh" icon="sap-icon://refresh" press=".onRefresh"/>
        </Toolbar>

        <!-- Bets table -->
        <Table id="betsTable" items="{listModel>/bets}" growing="true" growingThreshold="20">
            <columns>
                <Column width="30%"><Text text="Selections"/></Column>
                <Column width="8%"><Text text="Type"/></Column>
                <Column width="10%"><Text text="Stake"/></Column>
                <Column width="8%"><Text text="Odds"/></Column>
                <Column width="12%"><Text text="Bookmaker"/></Column>
                <Column width="10%"><Text text="Result"/></Column>
                <Column width="12%"><Text text="Placed At"/></Column>
                <Column width="10%"><Text text="Actions"/></Column>
            </columns>
            <items>
                <ColumnListItem>
                    <cells>
                        <Text text="{listModel>_selectionsSummary}"/>
                        <ObjectStatus text="{listModel>betType}"/>
                        <Text text="{listModel>stake}"/>
                        <Text text="{listModel>totalOdds}"/>
                        <Text text="{listModel>_bookmakerName}"/>
                        <ObjectStatus
                            text="{listModel>result}"
                            state="{listModel>_resultState}"/>
                        <Text text="{listModel>_placedAtFormatted}"/>
                        <l:HorizontalLayout>
                            <Button
                                icon="sap-icon://edit"
                                type="Transparent"
                                tooltip="Edit Bet"
                                press=".onEditBet"
                                customData>
                                <customData>
                                    <core:CustomData xmlns:core="sap.ui.core" key="betId" value="{listModel>ID}"/>
                                </customData>
                            </Button>
                            <Button
                                icon="sap-icon://expand"
                                type="Transparent"
                                tooltip="Settle"
                                visible="{= ${listModel>result} === 'PENDING' }"
                                press=".onToggleSettle"
                                customData>
                                <customData>
                                    <core:CustomData xmlns:core="sap.ui.core" key="betId" value="{listModel>ID}"/>
                                </customData>
                            </Button>
                        </l:HorizontalLayout>
                    </cells>
                </ColumnListItem>
            </items>
        </Table>

        <!-- Inline settle panel (hidden by default, shown below active row) -->
        <Panel id="settlePanel" visible="false" headerText="Settle Bet" class="sapUiSmallMarginTop">
            <content>
                <l:VerticalLayout id="settleSelections" width="100%"/>
                <Button
                    text="{i18n>btnSaveResults}"
                    type="Emphasized"
                    press=".onSaveResults"
                    class="sapUiSmallMarginTop"/>
                <Button
                    text="{i18n>btnCancel}"
                    press=".onCancelSettle"
                    class="sapUiSmallMarginBegin"/>
            </content>
        </Panel>

    </l:VerticalLayout>
</mvc:View>
```

- [ ] **Step 2: Create controller/ListBets.controller.js**

```javascript
sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/Select",
    "sap/ui/core/Item",
    "sap/m/Label",
    "sap/m/HBox",
    "sap/m/MessageToast",
    "sap/m/MessageBox"
], function (Controller, JSONModel, Select, Item, Label, HBox, MessageToast, MessageBox) {
    "use strict";

    var BASE_URL = "/bet-tracker-service";
    var RESULT_STATES = {
        PENDING: "Warning",
        WIN: "Success",
        LOSS: "Error",
        VOID: "None",
        HALF_WIN: "None",
        HALF_LOSS: "None",
        CANCELLED: "None"
    };

    return Controller.extend("bettracker.controller.ListBets", {

        onInit: function () {
            var oListModel = new JSONModel({ bets: [] });
            this.getView().setModel(oListModel, "listModel");
            this._currentSettleBetId = null;
            this._loadBets();
        },

        _getAppController: function () {
            return this.getView().getParent().getParent().getController();
        },

        _loadBets: function () {
            var oView = this.getView();
            var oListModel = oView.getModel("listModel");

            fetch(BASE_URL + "/Bets?$expand=selections,bookmaker&$orderby=placedAt desc")
                .then(function (r) { return r.json(); })
                .then(function (data) {
                    var aBets = (data.value || []).map(function (oBet) {
                        // Build selection summary string
                        var sSummary = (oBet.selections || [])
                            .map(function (s) { return s.pick; })
                            .filter(Boolean)
                            .join(", ");
                        return Object.assign({}, oBet, {
                            _selectionsSummary: sSummary || "(no selections)",
                            _bookmakerName: oBet.bookmaker ? oBet.bookmaker.name : "",
                            _resultState: RESULT_STATES[oBet.result] || "None",
                            _placedAtFormatted: oBet.placedAt
                                ? new Date(oBet.placedAt).toLocaleDateString("pt-BR")
                                : ""
                        });
                    });
                    oListModel.setProperty("/bets", aBets);
                    // Populate bookmaker filter
                    oView.getController()._populateBookmakerFilter(aBets);
                }.bind(this))
                .catch(function (err) {
                    MessageBox.error("Failed to load bets: " + err.message);
                });
        },

        _populateBookmakerFilter: function (aBets) {
            var oSelect = this.getView().byId("filterBookmaker");
            var aSeen = {};
            // Remove all except "All"
            while (oSelect.getItems().length > 1) { oSelect.removeItem(1); }
            aBets.forEach(function (oBet) {
                if (oBet._bookmakerName && !aSeen[oBet._bookmakerName]) {
                    aSeen[oBet._bookmakerName] = true;
                    oSelect.addItem(new Item({ key: oBet._bookmakerName, text: oBet._bookmakerName }));
                }
            });
        },

        onRefresh: function () {
            this._loadBets();
        },

        onFilterChange: function () {
            var oView = this.getView();
            var sResult = oView.byId("filterResult").getSelectedKey();
            var sBookmaker = oView.byId("filterBookmaker").getSelectedKey();
            var sType = oView.byId("filterType").getSelectedKey();
            var oListModel = oView.getModel("listModel");

            fetch(BASE_URL + "/Bets?$expand=selections,bookmaker&$orderby=placedAt desc")
                .then(function (r) { return r.json(); })
                .then(function (data) {
                    var aBets = (data.value || []).map(function (oBet) {
                        var sSummary = (oBet.selections || []).map(function (s) { return s.pick; }).filter(Boolean).join(", ");
                        return Object.assign({}, oBet, {
                            _selectionsSummary: sSummary || "(no selections)",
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
                });
        },

        onEditBet: function (oEvent) {
            var sBetId = oEvent.getSource().data("betId");
            this._getAppController().openEditTab(sBetId);
        },

        onToggleSettle: function (oEvent) {
            var sBetId = oEvent.getSource().data("betId");
            var oView = this.getView();
            var oPanel = oView.byId("settlePanel");

            // Toggle off if same bet
            if (this._currentSettleBetId === sBetId && oPanel.getVisible()) {
                oPanel.setVisible(false);
                this._currentSettleBetId = null;
                return;
            }

            this._currentSettleBetId = sBetId;
            this._buildSettleForm(sBetId);
            oPanel.setVisible(true);
        },

        _buildSettleForm: function (sBetId) {
            var oView = this.getView();
            var oContainer = oView.byId("settleSelections");
            oContainer.destroyContent();

            // Find the bet in the model
            var aBets = oView.getModel("listModel").getProperty("/bets");
            var oBet = aBets.find(function (b) { return b.ID === sBetId; });
            if (!oBet) { return; }

            var RESULT_OPTIONS = ["WIN", "LOSS", "VOID", "HALF_WIN", "HALF_LOSS", "CANCELLED"];
            this._settleSelections = [];

            (oBet.selections || []).forEach(function (oSel) {
                var oRow = new HBox({ alignItems: "Center", class: "sapUiSmallMarginBottom" });
                var oLabel = new Label({
                    text: oSel.pick + " (" + (oSel.marketType || "") + " @ " + oSel.odds + ")",
                    width: "60%"
                });
                var oSelect = new Select({ width: "30%" });
                RESULT_OPTIONS.forEach(function (sOpt) {
                    oSelect.addItem(new Item({ key: sOpt, text: sOpt }));
                });
                oSelect.setSelectedKey(oSel.result || "WIN");
                oRow.addItem(oLabel);
                oRow.addItem(oSelect);
                oContainer.addContent(oRow);
                this._settleSelections.push({ id: oSel.ID, select: oSelect });
            }.bind(this));
        },

        onSaveResults: function () {
            if (!this._currentSettleBetId) { return; }

            var aSelections = this._settleSelections.map(function (oItem) {
                return { id: oItem.id, result: oItem.select.getSelectedKey() };
            });

            fetch(BASE_URL + "/updateBetResult", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ betId: this._currentSettleBetId, selections: aSelections })
            })
                .then(function (r) {
                    if (!r.ok) { return r.json().then(function (e) { throw new Error(e.error && e.error.message || "Error"); }); }
                    return r.json();
                })
                .then(function () {
                    MessageToast.show("Results saved");
                    this.getView().byId("settlePanel").setVisible(false);
                    this._currentSettleBetId = null;
                    this._loadBets();
                }.bind(this))
                .catch(function (err) {
                    MessageBox.error("Failed to save results: " + err.message);
                });
        },

        onCancelSettle: function () {
            this.getView().byId("settlePanel").setVisible(false);
            this._currentSettleBetId = null;
        }
    });
});
```

- [ ] **Step 3: Verify in browser**

With `cds watch` running and at least one bet seeded, open `http://localhost:4004/bet-tracker-service/webapp/`.

Expected:
- List Bets tab is default and shows the bets table
- Filters render (Result / Bookmaker / Type)
- PENDING rows show a settle icon button
- Clicking the settle icon expands the settle panel with selection dropdowns
- Clicking Save Results calls `POST /updateBetResult` and refreshes the table

- [ ] **Step 4: Commit**

```bash
git add bet-tracker/app/bet-tracker-service/view/ListBets.view.xml bet-tracker/app/bet-tracker-service/controller/ListBets.controller.js
git commit -m "feat: add List Bets view with inline settle"
```

---

## Task 4: Register Bet — side-by-side form, dynamic selections, inline entity creation

**Files:**
- Create: `bet-tracker/app/bet-tracker-service/view/RegisterBet.view.xml`
- Create: `bet-tracker/app/bet-tracker-service/controller/RegisterBet.controller.js`

- [ ] **Step 1: Create view/RegisterBet.view.xml**

```xml
<mvc:View
    controllerName="bettracker.controller.RegisterBet"
    xmlns:mvc="sap.ui.core.mvc"
    xmlns="sap.m"
    xmlns:l="sap.ui.layout"
    xmlns:core="sap.ui.core"
    displayBlock="true">

    <l:HorizontalLayout width="100%" class="sapUiContentPadding">

        <!-- LEFT: Bet Header (40%) -->
        <l:VerticalLayout width="40%" class="sapUiMediumMarginEnd">
            <Title text="Bet Details" level="H3" class="sapUiSmallMarginBottom"/>

            <Label text="{i18n>labelBankroll}" required="true"/>
            <Select id="regBankroll" width="100%" items="{appModel>/bankrolls}">
                <core:ListItem key="{appModel>ID}" text="{appModel>name}"/>
            </Select>

            <Label text="{i18n>labelBookmaker}" required="true" class="sapUiTinyMarginTop"/>
            <l:HorizontalLayout>
                <Select id="regBookmaker" width="75%" items="{appModel>/bookmakers}">
                    <core:ListItem key="{appModel>ID}" text="{appModel>name}"/>
                </Select>
                <Button text="{i18n>btnCreateNew}" press=".onNewBookmaker" class="sapUiSmallMarginBegin"/>
            </l:HorizontalLayout>
            <l:VerticalLayout id="newBookmakerForm" visible="false" class="sapUiTinyMarginTop">
                <Input id="newBookmakerName" placeholder="{i18n>labelName}" width="75%"/>
                <Button text="{i18n>btnCreate}" press=".onCreateBookmaker" class="sapUiTinyMarginTop"/>
            </l:VerticalLayout>

            <Label text="{i18n>labelTipster}" required="true" class="sapUiTinyMarginTop"/>
            <l:HorizontalLayout>
                <Select id="regTipster" width="75%" items="{appModel>/tipsters}">
                    <core:ListItem key="{appModel>ID}" text="{appModel>name}"/>
                </Select>
                <Button text="{i18n>btnCreateNew}" press=".onNewTipster" class="sapUiSmallMarginBegin"/>
            </l:HorizontalLayout>
            <l:VerticalLayout id="newTipsterForm" visible="false" class="sapUiTinyMarginTop">
                <Input id="newTipsterName" placeholder="{i18n>labelName}" width="75%"/>
                <Button text="{i18n>btnCreate}" press=".onCreateTipster" class="sapUiTinyMarginTop"/>
            </l:VerticalLayout>

            <Label text="{i18n>labelBetType}" required="true" class="sapUiTinyMarginTop"/>
            <Select id="regBetType" width="100%" change=".onBetTypeChange">
                <core:Item key="SINGLE" text="Single"/>
                <core:Item key="MULTIPLE" text="Multiple"/>
                <core:Item key="SYSTEM" text="System"/>
            </Select>

            <Label text="{i18n>labelDirection}" class="sapUiTinyMarginTop"/>
            <Select id="regDirection" width="100%">
                <core:Item key="BACK" text="Back"/>
                <core:Item key="LAY" text="Lay"/>
            </Select>

            <Label text="{i18n>labelStake}" required="true" class="sapUiTinyMarginTop"/>
            <Input id="regStake" type="Number" width="100%"/>

            <Label text="{i18n>labelPlacedAt}" class="sapUiTinyMarginTop"/>
            <DateTimePicker id="regPlacedAt" width="100%"/>

            <Label text="{i18n>labelNotes}" class="sapUiTinyMarginTop"/>
            <TextArea id="regNotes" rows="3" maxLength="500" width="100%"/>

            <Button
                text="{i18n>btnSaveBet}"
                type="Emphasized"
                press=".onSaveBet"
                class="sapUiMediumMarginTop"
                width="100%"/>
        </l:VerticalLayout>

        <!-- RIGHT: Selections (60%) -->
        <l:VerticalLayout id="selectionsContainer" width="58%">
            <Title text="Selections" level="H3" class="sapUiSmallMarginBottom"/>
            <!-- Selection cards are added dynamically by the controller -->
            <Button
                id="addSelectionBtn"
                text="{i18n>btnAddSelection}"
                press=".onAddSelection"
                class="sapUiSmallMarginTop"
                visible="false"/>
        </l:VerticalLayout>

    </l:HorizontalLayout>
</mvc:View>
```

- [ ] **Step 2: Create controller/RegisterBet.controller.js**

This controller is the most complex. It manages a local array of selection state objects and renders selection cards dynamically using `sap.m` controls.

```javascript
sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/VBox",
    "sap/m/HBox",
    "sap/m/Select",
    "sap/m/Input",
    "sap/m/DateTimePicker",
    "sap/m/Button",
    "sap/m/Label",
    "sap/m/Title",
    "sap/ui/core/Item",
    "sap/ui/layout/VerticalLayout",
    "sap/m/MessageToast",
    "sap/m/MessageBox"
], function (Controller, JSONModel, VBox, HBox, Select, Input, DateTimePicker,
             Button, Label, Title, Item, VerticalLayout, MessageToast, MessageBox) {
    "use strict";

    var BASE_URL = "/bet-tracker-service";

    return Controller.extend("bettracker.controller.RegisterBet", {

        onInit: function () {
            // _selections: array of { matchId, competitionId, description, sport, marketType, pick, odds }
            this._selections = [];
            this._selectionControls = []; // parallel array of control refs per selection
            this._initForm();
        },

        _getAppController: function () {
            return this.getView().getParent().getParent().getController();
        },

        _getAppModel: function () {
            return this.getView().getModel("appModel");
        },

        _initForm: function () {
            // Set default placedAt to now
            var oNow = new Date();
            this.getView().byId("regPlacedAt").setDateValue(oNow);
            // Reset selections
            this._selections = [];
            this._selectionControls = [];
            this._renderSelections();
        },

        onBetTypeChange: function () {
            var sBetType = this.getView().byId("regBetType").getSelectedKey();
            // Reset to minimum selections for type
            this._selections = [];
            this._selectionControls = [];
            if (sBetType === "SINGLE") {
                this._addSelection();
            } else {
                this._addSelection();
                this._addSelection();
            }
            this._renderSelections();
        },

        onAddSelection: function () {
            this._addSelection();
            this._renderSelections();
        },

        _addSelection: function () {
            this._selections.push({
                matchId: null, competitionId: null, description: "",
                sport: "", marketType: "", pick: "", odds: null
            });
        },

        _renderSelections: function () {
            var oView = this.getView();
            var oContainer = oView.byId("selectionsContainer");
            var sBetType = oView.byId("regBetType").getSelectedKey();

            // Clear all selection cards (keep title and Add button)
            var aContent = oContainer.getContent();
            // Remove all VBox cards (they come after the Title)
            for (var i = aContent.length - 1; i >= 0; i--) {
                if (aContent[i] instanceof VBox) { oContainer.removeContent(aContent[i]); }
            }

            this._selectionControls = [];

            this._selections.forEach(function (oSel, iIdx) {
                var oCard = this._buildSelectionCard(oSel, iIdx);
                // Insert before the Add button (last item)
                var nPos = oContainer.getContent().length - 1;
                oContainer.insertContent(oCard, nPos);
            }.bind(this));

            // Show Add button only for MULTIPLE/SYSTEM
            oView.byId("addSelectionBtn").setVisible(sBetType !== "SINGLE");
        },

        _buildSelectionCard: function (oSel, iIdx) {
            var oAppModel = this._getAppModel();
            var that = this;

            var oCard = new VBox({
                class: "sapUiSmallMarginBottom",
                renderType: "Bare"
            });
            // Add a visible border via style
            oCard.addStyleClass("sapUiTinyMargin");

            var oTitle = new Title({ text: "Selection " + (iIdx + 1), level: "H5" });
            oCard.addItem(oTitle);

            // Match select
            var oMatchRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop" });
            var oMatchLabel = new Label({ text: "Match", width: "30%" });
            var oMatchSelect = new Select({ width: "60%" });
            oMatchSelect.addItem(new Item({ key: "", text: "— select —" }));
            (oAppModel.getProperty("/matches") || []).forEach(function (oM) {
                var sLabel = (oM.homeTeam ? oM.homeTeam.name : "?") + " vs " + (oM.awayTeam ? oM.awayTeam.name : "?");
                oMatchSelect.addItem(new Item({ key: oM.ID, text: sLabel }));
            });
            oMatchSelect.addItem(new Item({ key: "__new__", text: "+ New Match" }));
            oMatchSelect.attachChange(function () {
                if (oMatchSelect.getSelectedKey() === "__new__") {
                    oNewMatchForm.setVisible(true);
                    oMatchSelect.setSelectedKey("");
                } else {
                    that._selections[iIdx].matchId = oMatchSelect.getSelectedKey();
                    oNewMatchForm.setVisible(false);
                }
            });
            oMatchRow.addItem(oMatchLabel);
            oMatchRow.addItem(oMatchSelect);
            oCard.addItem(oMatchRow);

            // Inline new match form
            var oNewMatchForm = that._buildNewMatchForm(iIdx, oMatchSelect);
            oNewMatchForm.setVisible(false);
            oCard.addItem(oNewMatchForm);

            // Competition select (OR match)
            var oCompRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop" });
            var oCompLabel = new Label({ text: "Competition", width: "30%" });
            var oCompSelect = new Select({ width: "60%" });
            oCompSelect.addItem(new Item({ key: "", text: "— none —" }));
            (oAppModel.getProperty("/competitions") || []).forEach(function (oC) {
                oCompSelect.addItem(new Item({ key: oC.ID, text: oC.name }));
            });
            oCompSelect.addItem(new Item({ key: "__new__", text: "+ New Competition" }));
            oCompSelect.attachChange(function () {
                if (oCompSelect.getSelectedKey() === "__new__") {
                    oNewCompForm.setVisible(true);
                    oCompSelect.setSelectedKey("");
                } else {
                    that._selections[iIdx].competitionId = oCompSelect.getSelectedKey();
                }
            });
            var oNewCompForm = that._buildNewCompetitionForm(iIdx, oCompSelect);
            oNewCompForm.setVisible(false);
            oCompRow.addItem(oCompLabel);
            oCompRow.addItem(oCompSelect);
            oCard.addItem(oCompRow);
            oCard.addItem(oNewCompForm);

            // Description
            var oDescInput = that._buildLabeledInput("Description", 30, "");
            oDescInput.getContent()[1].attachChange(function (oE) { that._selections[iIdx].description = oE.getParameter("value"); });
            oCard.addItem(oDescInput);

            // Sport
            var oSportInput = that._buildLabeledInput("Sport", 30, "");
            oSportInput.getContent()[1].attachChange(function (oE) { that._selections[iIdx].sport = oE.getParameter("value"); });
            oCard.addItem(oSportInput);

            // Market Type
            var oMarketInput = that._buildLabeledInput("Market Type", 30, "e.g. 1X2, BTTS");
            oMarketInput.getContent()[1].attachChange(function (oE) { that._selections[iIdx].marketType = oE.getParameter("value"); });
            oCard.addItem(oMarketInput);

            // Pick (required)
            var oPickInput = that._buildLabeledInput("Pick *", 30, "e.g. Home Win");
            oPickInput.getContent()[1].attachChange(function (oE) { that._selections[iIdx].pick = oE.getParameter("value"); });
            oCard.addItem(oPickInput);

            // Odds (required)
            var oOddsInput = that._buildLabeledInput("Odds *", 30, "1.85");
            oOddsInput.getContent()[1].setType("Number");
            oOddsInput.getContent()[1].attachChange(function (oE) { that._selections[iIdx].odds = parseFloat(oE.getParameter("value")); });
            oCard.addItem(oOddsInput);

            // Remove button (only for MULTIPLE/SYSTEM with >2 selections)
            var sBetType = that.getView().byId("regBetType").getSelectedKey();
            if (sBetType !== "SINGLE" && that._selections.length > 2) {
                var oRemoveBtn = new Button({
                    text: "Remove",
                    type: "Negative",
                    press: function () {
                        that._selections.splice(iIdx, 1);
                        that._renderSelections();
                    }
                });
                oCard.addItem(oRemoveBtn);
            }

            // Store controls for later reading
            this._selectionControls[iIdx] = {
                matchSelect: oMatchSelect,
                compSelect: oCompSelect,
                descInput: oDescInput.getContent()[1],
                sportInput: oSportInput.getContent()[1],
                marketInput: oMarketInput.getContent()[1],
                pickInput: oPickInput.getContent()[1],
                oddsInput: oOddsInput.getContent()[1]
            };

            return oCard;
        },

        _buildLabeledInput: function (sLabel, nLabelWidth, sPlaceholder) {
            var oRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop" });
            var oLabel = new Label({ text: sLabel, width: nLabelWidth + "%" });
            var oInput = new Input({ width: "68%", placeholder: sPlaceholder || "" });
            oRow.addItem(oLabel);
            oRow.addItem(oInput);
            return oRow;
        },

        _buildNewMatchForm: function (iIdx, oMatchSelect) {
            var oAppModel = this._getAppModel();
            var that = this;
            var oForm = new VerticalLayout({ class: "sapUiTinyMarginTop sapUiTinyMarginBegin" });

            // Home Team
            var oHomeRow = new HBox({ alignItems: "Center" });
            var oHomeSelect = new Select({ width: "60%" });
            oHomeSelect.addItem(new Item({ key: "", text: "— Home Team —" }));
            (oAppModel.getProperty("/teams") || []).forEach(function (t) {
                oHomeSelect.addItem(new Item({ key: t.ID, text: t.name }));
            });
            oHomeSelect.addItem(new Item({ key: "__new__", text: "+ New Team" }));
            var oNewHomeForm = that._buildInlineTeamForm(oHomeSelect);
            oNewHomeForm.setVisible(false);
            oHomeSelect.attachChange(function () {
                oNewHomeForm.setVisible(oHomeSelect.getSelectedKey() === "__new__");
                if (oHomeSelect.getSelectedKey() === "__new__") { oHomeSelect.setSelectedKey(""); }
            });
            oHomeRow.addItem(new Label({ text: "Home Team", width: "30%" }));
            oHomeRow.addItem(oHomeSelect);
            oForm.addContent(oHomeRow);
            oForm.addContent(oNewHomeForm);

            // Away Team
            var oAwayRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop" });
            var oAwaySelect = new Select({ width: "60%" });
            oAwaySelect.addItem(new Item({ key: "", text: "— Away Team —" }));
            (oAppModel.getProperty("/teams") || []).forEach(function (t) {
                oAwaySelect.addItem(new Item({ key: t.ID, text: t.name }));
            });
            oAwaySelect.addItem(new Item({ key: "__new__", text: "+ New Team" }));
            var oNewAwayForm = that._buildInlineTeamForm(oAwaySelect);
            oNewAwayForm.setVisible(false);
            oAwaySelect.attachChange(function () {
                oNewAwayForm.setVisible(oAwaySelect.getSelectedKey() === "__new__");
                if (oAwaySelect.getSelectedKey() === "__new__") { oAwaySelect.setSelectedKey(""); }
            });
            oAwayRow.addItem(new Label({ text: "Away Team", width: "30%" }));
            oAwayRow.addItem(oAwaySelect);
            oForm.addContent(oAwayRow);
            oForm.addContent(oNewAwayForm);

            // Competition (for match)
            var oCompRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop" });
            var oMatchCompSelect = new Select({ width: "60%" });
            oMatchCompSelect.addItem(new Item({ key: "", text: "— Competition —" }));
            (oAppModel.getProperty("/competitions") || []).forEach(function (c) {
                oMatchCompSelect.addItem(new Item({ key: c.ID, text: c.name }));
            });
            oMatchCompSelect.addItem(new Item({ key: "__new__", text: "+ New Competition" }));
            var oNewMatchCompForm = that._buildInlineCompetitionForm(oMatchCompSelect);
            oNewMatchCompForm.setVisible(false);
            oMatchCompSelect.attachChange(function () {
                oNewMatchCompForm.setVisible(oMatchCompSelect.getSelectedKey() === "__new__");
                if (oMatchCompSelect.getSelectedKey() === "__new__") { oMatchCompSelect.setSelectedKey(""); }
            });
            oCompRow.addItem(new Label({ text: "Competition", width: "30%" }));
            oCompRow.addItem(oMatchCompSelect);
            oForm.addContent(oCompRow);
            oForm.addContent(oNewMatchCompForm);

            // Start Time
            var oTimeRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop" });
            var oStartTime = new DateTimePicker({ width: "60%" });
            oTimeRow.addItem(new Label({ text: "Start Time", width: "30%" }));
            oTimeRow.addItem(oStartTime);
            oForm.addContent(oTimeRow);

            // Save Match button
            var oSaveBtn = new Button({
                text: "Save Match",
                type: "Emphasized",
                class: "sapUiTinyMarginTop",
                press: function () {
                    var sHomeId = oHomeSelect.getSelectedKey();
                    var sAwayId = oAwaySelect.getSelectedKey();
                    var sCompId = oMatchCompSelect.getSelectedKey();
                    var oStartDate = oStartTime.getDateValue();
                    if (!sHomeId || !sAwayId || !sCompId || !oStartDate) {
                        MessageToast.show("Please fill all match fields");
                        return;
                    }
                    fetch(BASE_URL + "/Matches", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            homeTeam_ID: sHomeId,
                            awayTeam_ID: sAwayId,
                            competition_ID: sCompId,
                            startTime: oStartDate.toISOString()
                        })
                    })
                        .then(function (r) { return r.json(); })
                        .then(function (oNewMatch) {
                            // Reload matches in app model and add to select
                            that._getAppController().reloadMatches();
                            var sLabel = (oNewMatch.homeTeam ? oNewMatch.homeTeam.name : "") + " vs " + (oNewMatch.awayTeam ? oNewMatch.awayTeam.name : "");
                            oMatchSelect.insertItem(new Item({ key: oNewMatch.ID, text: sLabel }), oMatchSelect.getItems().length - 1);
                            oMatchSelect.setSelectedKey(oNewMatch.ID);
                            that._selections[iIdx].matchId = oNewMatch.ID;
                            oForm.setVisible(false);
                        })
                        .catch(function (err) { MessageBox.error("Failed to create match: " + err.message); });
                }
            });
            oForm.addContent(oSaveBtn);

            return oForm;
        },

        _buildInlineTeamForm: function (oParentSelect) {
            var that = this;
            var oForm = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop" });
            var oNameInput = new Input({ placeholder: "Team name", width: "50%" });
            var oCreateBtn = new Button({
                text: "Create",
                press: function () {
                    var sName = oNameInput.getValue().trim();
                    if (!sName) { MessageToast.show("Enter team name"); return; }
                    fetch(BASE_URL + "/Teams", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ name: sName })
                    })
                        .then(function (r) { return r.json(); })
                        .then(function (oNew) {
                            that._getAppController().reloadTeams();
                            oParentSelect.insertItem(new Item({ key: oNew.ID, text: oNew.name }), oParentSelect.getItems().length - 1);
                            oParentSelect.setSelectedKey(oNew.ID);
                            oForm.setVisible(false);
                            oNameInput.setValue("");
                        })
                        .catch(function (err) { MessageBox.error("Failed to create team: " + err.message); });
                }
            });
            oForm.addItem(oNameInput);
            oForm.addItem(oCreateBtn);
            return oForm;
        },

        _buildInlineCompetitionForm: function (oParentSelect) {
            var that = this;
            var oForm = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop" });
            var oNameInput = new Input({ placeholder: "Competition name", width: "35%" });
            var oSportInput = new Input({ placeholder: "Sport", width: "20%", class: "sapUiSmallMarginBegin" });
            var oCountryInput = new Input({ placeholder: "Country", width: "20%", class: "sapUiSmallMarginBegin" });
            var oCreateBtn = new Button({
                text: "Create",
                class: "sapUiSmallMarginBegin",
                press: function () {
                    var sName = oNameInput.getValue().trim();
                    if (!sName) { MessageToast.show("Enter competition name"); return; }
                    fetch(BASE_URL + "/Competitions", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            name: sName,
                            sport: oSportInput.getValue(),
                            country: oCountryInput.getValue()
                        })
                    })
                        .then(function (r) { return r.json(); })
                        .then(function (oNew) {
                            that._getAppController().reloadCompetitions();
                            oParentSelect.insertItem(new Item({ key: oNew.ID, text: oNew.name }), oParentSelect.getItems().length - 1);
                            oParentSelect.setSelectedKey(oNew.ID);
                            oForm.setVisible(false);
                        })
                        .catch(function (err) { MessageBox.error("Failed to create competition: " + err.message); });
                }
            });
            oForm.addItem(oNameInput);
            oForm.addItem(oSportInput);
            oForm.addItem(oCountryInput);
            oForm.addItem(oCreateBtn);
            return oForm;
        },

        _buildNewCompetitionForm: function (iIdx, oCompSelect) {
            return this._buildInlineCompetitionForm(oCompSelect);
        },

        onNewBookmaker: function () {
            var oForm = this.getView().byId("newBookmakerForm");
            oForm.setVisible(!oForm.getVisible());
        },

        onCreateBookmaker: function () {
            var oView = this.getView();
            var sName = oView.byId("newBookmakerName").getValue().trim();
            if (!sName) { MessageToast.show("Enter bookmaker name"); return; }
            var that = this;
            fetch(BASE_URL + "/Bookmakers", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: sName })
            })
                .then(function (r) { return r.json(); })
                .then(function (oNew) {
                    that._getAppController().reloadBookmakers();
                    var oSelect = oView.byId("regBookmaker");
                    oSelect.addItem(new Item({ key: oNew.ID, text: oNew.name }));
                    oSelect.setSelectedKey(oNew.ID);
                    oView.byId("newBookmakerForm").setVisible(false);
                    oView.byId("newBookmakerName").setValue("");
                })
                .catch(function (err) { MessageBox.error("Failed to create bookmaker: " + err.message); });
        },

        onNewTipster: function () {
            var oForm = this.getView().byId("newTipsterForm");
            oForm.setVisible(!oForm.getVisible());
        },

        onCreateTipster: function () {
            var oView = this.getView();
            var sName = oView.byId("newTipsterName").getValue().trim();
            if (!sName) { MessageToast.show("Enter tipster name"); return; }
            var that = this;
            fetch(BASE_URL + "/Tipsters", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: sName })
            })
                .then(function (r) { return r.json(); })
                .then(function (oNew) {
                    that._getAppController().reloadTipsters();
                    var oSelect = oView.byId("regTipster");
                    oSelect.addItem(new Item({ key: oNew.ID, text: oNew.name }));
                    oSelect.setSelectedKey(oNew.ID);
                    oView.byId("newTipsterForm").setVisible(false);
                    oView.byId("newTipsterName").setValue("");
                })
                .catch(function (err) { MessageBox.error("Failed to create tipster: " + err.message); });
        },

        _autoSelectPedroTipster: function () {
            var oAppModel = this._getAppModel();
            var aTipsters = oAppModel.getProperty("/tipsters") || [];
            var oPedro = aTipsters.find(function (t) { return t.name === "Pedro Engel"; });
            if (oPedro) {
                this.getView().byId("regTipster").setSelectedKey(oPedro.ID);
            }
        },

        onBeforeRendering: function () {
            // Auto-select Pedro Engel as tipster when view renders
            this._autoSelectPedroTipster();
            // Add initial selection if none exist
            if (this._selections.length === 0) {
                this._addSelection();
                this._renderSelections();
            }
        },

        _validate: function () {
            var oView = this.getView();
            if (!oView.byId("regBankroll").getSelectedKey()) {
                MessageBox.error("Please select a bankroll"); return false;
            }
            if (!oView.byId("regBookmaker").getSelectedKey()) {
                MessageBox.error("Please select a bookmaker"); return false;
            }
            var fStake = parseFloat(oView.byId("regStake").getValue());
            if (!fStake || fStake <= 0) {
                MessageBox.error("Please enter a valid stake"); return false;
            }
            for (var i = 0; i < this._selections.length; i++) {
                var oControls = this._selectionControls[i];
                if (!oControls) { continue; }
                if (!oControls.pickInput.getValue()) {
                    MessageBox.error("Pick is required for selection " + (i + 1)); return false;
                }
                if (!parseFloat(oControls.oddsInput.getValue())) {
                    MessageBox.error("Odds are required for selection " + (i + 1)); return false;
                }
            }
            return true;
        },

        onSaveBet: function () {
            if (!this._validate()) { return; }
            var oView = this.getView();
            var oAppModel = this._getAppModel();
            var oPlacedAt = oView.byId("regPlacedAt").getDateValue();

            var aSelections = this._selections.map(function (oSel, i) {
                var oControls = this._selectionControls[i];
                return {
                    matchID: oSel.matchId || null,
                    competitionID: oSel.competitionId || null,
                    description: oControls ? oControls.descInput.getValue() : "",
                    sport: oControls ? oControls.sportInput.getValue() : "",
                    marketType: oControls ? oControls.marketInput.getValue() : "",
                    pick: oControls ? oControls.pickInput.getValue() : "",
                    odds: oControls ? parseFloat(oControls.oddsInput.getValue()) : null
                };
            }.bind(this));

            var oPayload = {
                userID: oAppModel.getProperty("/userId"),
                bankrollID: oView.byId("regBankroll").getSelectedKey(),
                tipsterID: oView.byId("regTipster").getSelectedKey() || null,
                bookmakerID: oView.byId("regBookmaker").getSelectedKey(),
                betType: oView.byId("regBetType").getSelectedKey(),
                betDirection: oView.byId("regDirection").getSelectedKey(),
                stake: parseFloat(oView.byId("regStake").getValue()),
                placedAt: oPlacedAt ? oPlacedAt.toISOString() : new Date().toISOString(),
                notes: oView.byId("regNotes").getValue(),
                selections: aSelections
            };

            var that = this;
            fetch(BASE_URL + "/createBet", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(oPayload)
            })
                .then(function (r) {
                    if (!r.ok) { return r.json().then(function (e) { throw new Error(e.error && e.error.message || "Error"); }); }
                    return r.json();
                })
                .then(function () {
                    MessageToast.show("Bet registered successfully");
                    that._initForm();
                    that._getAppController().navigateTo("list");
                    // Trigger list refresh via the list controller
                    var oListView = that.getView().getParent().getParent().byId("listView");
                    if (oListView) { oListView.getController()._loadBets(); }
                })
                .catch(function (err) {
                    MessageBox.error("Failed to save bet: " + err.message);
                });
        }
    });
});
```

- [ ] **Step 3: Verify in browser**

Open `http://localhost:4004/bet-tracker-service/webapp/` and click **Register Bet** tab.

Expected:
- Side-by-side layout: header fields on left, one selection card on right
- Changing Bet Type to MULTIPLE adds a second selection card
- Clicking "+ New" next to Bookmaker reveals the inline create form
- Clicking "+ New Match" in a selection reveals the inline match form with team/competition dropdowns
- Save Bet calls `POST /createBet`, shows success toast, and switches to List tab

- [ ] **Step 4: Commit**

```bash
git add bet-tracker/app/bet-tracker-service/view/RegisterBet.view.xml bet-tracker/app/bet-tracker-service/controller/RegisterBet.controller.js
git commit -m "feat: add Register Bet view with inline entity creation"
```

---

## Task 5: Edit Bet — full edit form, PATCH/POST/DELETE, activated from list

**Files:**
- Create: `bet-tracker/app/bet-tracker-service/view/EditBet.view.xml`
- Create: `bet-tracker/app/bet-tracker-service/controller/EditBet.controller.js`

- [ ] **Step 1: Create view/EditBet.view.xml**

The Edit Bet view uses the same side-by-side layout as Register Bet. Controls are referenced by ID and populated programmatically by the controller when activated.

```xml
<mvc:View
    controllerName="bettracker.controller.EditBet"
    xmlns:mvc="sap.ui.core.mvc"
    xmlns="sap.m"
    xmlns:l="sap.ui.layout"
    xmlns:core="sap.ui.core"
    displayBlock="true">

    <l:HorizontalLayout width="100%" class="sapUiContentPadding">

        <!-- LEFT: Bet Header -->
        <l:VerticalLayout width="40%" class="sapUiMediumMarginEnd">
            <Title text="Edit Bet Details" level="H3" class="sapUiSmallMarginBottom"/>

            <Label text="{i18n>labelBankroll}" required="true"/>
            <Select id="editBankroll" width="100%" items="{appModel>/bankrolls}">
                <core:ListItem key="{appModel>ID}" text="{appModel>name}"/>
            </Select>

            <Label text="{i18n>labelBookmaker}" required="true" class="sapUiTinyMarginTop"/>
            <l:HorizontalLayout>
                <Select id="editBookmaker" width="75%" items="{appModel>/bookmakers}">
                    <core:ListItem key="{appModel>ID}" text="{appModel>name}"/>
                </Select>
                <Button text="{i18n>btnCreateNew}" press=".onNewBookmaker" class="sapUiSmallMarginBegin"/>
            </l:HorizontalLayout>
            <l:VerticalLayout id="editNewBookmakerForm" visible="false" class="sapUiTinyMarginTop">
                <Input id="editNewBookmakerName" placeholder="{i18n>labelName}" width="75%"/>
                <Button text="{i18n>btnCreate}" press=".onCreateBookmaker" class="sapUiTinyMarginTop"/>
            </l:VerticalLayout>

            <Label text="{i18n>labelTipster}" class="sapUiTinyMarginTop"/>
            <l:HorizontalLayout>
                <Select id="editTipster" width="75%" items="{appModel>/tipsters}">
                    <core:ListItem key="{appModel>ID}" text="{appModel>name}"/>
                </Select>
                <Button text="{i18n>btnCreateNew}" press=".onNewTipster" class="sapUiSmallMarginBegin"/>
            </l:HorizontalLayout>
            <l:VerticalLayout id="editNewTipsterForm" visible="false" class="sapUiTinyMarginTop">
                <Input id="editNewTipsterName" placeholder="{i18n>labelName}" width="75%"/>
                <Button text="{i18n>btnCreate}" press=".onCreateTipster" class="sapUiTinyMarginTop"/>
            </l:VerticalLayout>

            <Label text="{i18n>labelBetType}" required="true" class="sapUiTinyMarginTop"/>
            <Select id="editBetType" width="100%">
                <core:Item key="SINGLE" text="Single"/>
                <core:Item key="MULTIPLE" text="Multiple"/>
                <core:Item key="SYSTEM" text="System"/>
            </Select>

            <Label text="{i18n>labelDirection}" class="sapUiTinyMarginTop"/>
            <Select id="editDirection" width="100%">
                <core:Item key="BACK" text="Back"/>
                <core:Item key="LAY" text="Lay"/>
            </Select>

            <Label text="{i18n>labelStake}" required="true" class="sapUiTinyMarginTop"/>
            <Input id="editStake" type="Number" width="100%"/>

            <Label text="{i18n>labelPlacedAt}" class="sapUiTinyMarginTop"/>
            <DateTimePicker id="editPlacedAt" width="100%"/>

            <Label text="{i18n>labelNotes}" class="sapUiTinyMarginTop"/>
            <TextArea id="editNotes" rows="3" maxLength="500" width="100%"/>

            <l:HorizontalLayout class="sapUiMediumMarginTop">
                <Button text="{i18n>btnSave}" type="Emphasized" press=".onSaveBet"/>
                <Button text="{i18n>btnCancel}" press=".onCancel" class="sapUiSmallMarginBegin"/>
            </l:HorizontalLayout>
        </l:VerticalLayout>

        <!-- RIGHT: Selections -->
        <l:VerticalLayout id="editSelectionsContainer" width="58%">
            <Title text="Selections" level="H3" class="sapUiSmallMarginBottom"/>
            <!-- Selection cards rendered dynamically -->
            <Button
                id="editAddSelectionBtn"
                text="{i18n>btnAddSelection}"
                press=".onAddSelection"
                class="sapUiSmallMarginTop"/>
        </l:VerticalLayout>

    </l:HorizontalLayout>
</mvc:View>
```

- [ ] **Step 2: Create controller/EditBet.controller.js**

```javascript
sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/VBox",
    "sap/m/HBox",
    "sap/m/Select",
    "sap/m/Input",
    "sap/m/DateTimePicker",
    "sap/m/Button",
    "sap/m/Label",
    "sap/m/Title",
    "sap/ui/core/Item",
    "sap/ui/layout/VerticalLayout",
    "sap/m/MessageToast",
    "sap/m/MessageBox"
], function (Controller, VBox, HBox, Select, Input, DateTimePicker,
             Button, Label, Title, Item, VerticalLayout, MessageToast, MessageBox) {
    "use strict";

    var BASE_URL = "/bet-tracker-service";
    var RESULT_OPTIONS = ["PENDING", "WIN", "LOSS", "VOID", "HALF_WIN", "HALF_LOSS", "CANCELLED"];

    return Controller.extend("bettracker.controller.EditBet", {

        onInit: function () {
            this._currentBet = null;
            this._selections = [];      // { ID, matchId, competitionId, description, sport, marketType, pick, odds, result, _deleted }
            this._selectionControls = [];
            this._newSelections = [];   // selections added in edit (no ID yet)
        },

        _getAppController: function () {
            return this.getView().getParent().getParent().getController();
        },

        _getAppModel: function () {
            return this.getView().getModel("appModel");
        },

        // Called by App.controller when edit tab is activated
        loadBet: function (sBetId) {
            var that = this;
            fetch(BASE_URL + "/Bets('" + sBetId + "')?$expand=selections($expand=match($expand=homeTeam,awayTeam,competition),competition),bookmaker,tipster,bankroll")
                .then(function (r) { return r.json(); })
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
                .catch(function (err) { MessageBox.error("Failed to load bet: " + err.message); });
        },

        _populateHeader: function (oBet) {
            var oView = this.getView();
            oView.byId("editBankroll").setSelectedKey(oBet.bankroll_ID || "");
            oView.byId("editBookmaker").setSelectedKey(oBet.bookmaker_ID || "");
            oView.byId("editTipster").setSelectedKey(oBet.tipster_ID || "");
            oView.byId("editBetType").setSelectedKey(oBet.betType || "SINGLE");
            oView.byId("editDirection").setSelectedKey(oBet.betDirection || "BACK");
            oView.byId("editStake").setValue(String(oBet.stake || ""));
            oView.byId("editNotes").setValue(oBet.notes || "");
            if (oBet.placedAt) {
                oView.byId("editPlacedAt").setDateValue(new Date(oBet.placedAt));
            }
        },

        _renderSelections: function () {
            var oView = this.getView();
            var oContainer = oView.byId("editSelectionsContainer");
            var aContent = oContainer.getContent();
            for (var i = aContent.length - 1; i >= 0; i--) {
                if (aContent[i] instanceof VBox) { oContainer.removeContent(aContent[i]); }
            }
            this._selectionControls = [];
            var that = this;
            this._selections.forEach(function (oSel, iIdx) {
                if (oSel._deleted) { return; }
                var oCard = that._buildSelectionCard(oSel, iIdx);
                var nPos = oContainer.getContent().length - 1;
                oContainer.insertContent(oCard, nPos);
            });
        },

        _buildSelectionCard: function (oSel, iIdx) {
            var oAppModel = this._getAppModel();
            var that = this;

            var oCard = new VBox({ class: "sapUiSmallMarginBottom sapUiTinyMargin", renderType: "Bare" });
            oCard.addItem(new Title({ text: "Selection " + (iIdx + 1), level: "H5" }));

            // Match
            var oMatchRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop" });
            var oMatchSelect = new Select({ width: "60%" });
            oMatchSelect.addItem(new Item({ key: "", text: "— none —" }));
            (oAppModel.getProperty("/matches") || []).forEach(function (oM) {
                var sLabel = (oM.homeTeam ? oM.homeTeam.name : "?") + " vs " + (oM.awayTeam ? oM.awayTeam.name : "?");
                oMatchSelect.addItem(new Item({ key: oM.ID, text: sLabel }));
            });
            oMatchSelect.setSelectedKey(oSel.matchId || "");
            oMatchSelect.attachChange(function () {
                that._selections[iIdx].matchId = oMatchSelect.getSelectedKey();
            });
            oMatchRow.addItem(new Label({ text: "Match", width: "30%" }));
            oMatchRow.addItem(oMatchSelect);
            oCard.addItem(oMatchRow);

            // Competition
            var oCompRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop" });
            var oCompSelect = new Select({ width: "60%" });
            oCompSelect.addItem(new Item({ key: "", text: "— none —" }));
            (oAppModel.getProperty("/competitions") || []).forEach(function (oC) {
                oCompSelect.addItem(new Item({ key: oC.ID, text: oC.name }));
            });
            oCompSelect.setSelectedKey(oSel.competitionId || "");
            oCompSelect.attachChange(function () {
                that._selections[iIdx].competitionId = oCompSelect.getSelectedKey();
            });
            oCompRow.addItem(new Label({ text: "Competition", width: "30%" }));
            oCompRow.addItem(oCompSelect);
            oCard.addItem(oCompRow);

            // Text fields
            var fields = [
                { label: "Description", key: "description" },
                { label: "Sport", key: "sport" },
                { label: "Market Type", key: "marketType" },
                { label: "Pick *", key: "pick" }
            ];
            var oTextControls = {};
            fields.forEach(function (f) {
                var oRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop" });
                var oInput = new Input({ width: "60%", value: oSel[f.key] || "" });
                (function (sKey, oInput) {
                    oInput.attachChange(function (oE) { that._selections[iIdx][sKey] = oE.getParameter("value"); });
                })(f.key, oInput);
                oRow.addItem(new Label({ text: f.label, width: "30%" }));
                oRow.addItem(oInput);
                oCard.addItem(oRow);
                oTextControls[f.key] = oInput;
            });

            // Odds
            var oOddsRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop" });
            var oOddsInput = new Input({ width: "60%", type: "Number", value: String(oSel.odds || "") });
            oOddsInput.attachChange(function (oE) { that._selections[iIdx].odds = parseFloat(oE.getParameter("value")); });
            oOddsRow.addItem(new Label({ text: "Odds *", width: "30%" }));
            oOddsRow.addItem(oOddsInput);
            oCard.addItem(oOddsRow);

            // Result
            var oResultRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop" });
            var oResultSelect = new Select({ width: "60%" });
            RESULT_OPTIONS.forEach(function (sOpt) { oResultSelect.addItem(new Item({ key: sOpt, text: sOpt })); });
            oResultSelect.setSelectedKey(oSel.result || "PENDING");
            oResultSelect.attachChange(function () { that._selections[iIdx].result = oResultSelect.getSelectedKey(); });
            oResultRow.addItem(new Label({ text: "Result", width: "30%" }));
            oResultRow.addItem(oResultSelect);
            oCard.addItem(oResultRow);

            // Remove button
            var oRemoveBtn = new Button({
                text: "Remove Selection",
                type: "Negative",
                class: "sapUiTinyMarginTop",
                press: function () {
                    that._selections[iIdx]._deleted = true;
                    that._renderSelections();
                }
            });
            oCard.addItem(oRemoveBtn);

            this._selectionControls[iIdx] = {
                matchSelect: oMatchSelect,
                compSelect: oCompSelect,
                pickInput: oTextControls.pick,
                oddsInput: oOddsInput,
                resultSelect: oResultSelect
            };

            return oCard;
        },

        onAddSelection: function () {
            this._selections.push({
                ID: null, matchId: null, competitionId: null,
                description: "", sport: "", marketType: "", pick: "", odds: null,
                result: "PENDING", _deleted: false
            });
            this._renderSelections();
        },

        onNewBookmaker: function () {
            var oF = this.getView().byId("editNewBookmakerForm");
            oF.setVisible(!oF.getVisible());
        },

        onCreateBookmaker: function () {
            var oView = this.getView();
            var sName = oView.byId("editNewBookmakerName").getValue().trim();
            if (!sName) { MessageToast.show("Enter bookmaker name"); return; }
            var that = this;
            fetch(BASE_URL + "/Bookmakers", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: sName })
            })
                .then(function (r) { return r.json(); })
                .then(function (oNew) {
                    that._getAppController().reloadBookmakers();
                    var oSelect = oView.byId("editBookmaker");
                    oSelect.addItem(new Item({ key: oNew.ID, text: oNew.name }));
                    oSelect.setSelectedKey(oNew.ID);
                    oView.byId("editNewBookmakerForm").setVisible(false);
                    oView.byId("editNewBookmakerName").setValue("");
                })
                .catch(function (err) { MessageBox.error(err.message); });
        },

        onNewTipster: function () {
            var oF = this.getView().byId("editNewTipsterForm");
            oF.setVisible(!oF.getVisible());
        },

        onCreateTipster: function () {
            var oView = this.getView();
            var sName = oView.byId("editNewTipsterName").getValue().trim();
            if (!sName) { MessageToast.show("Enter tipster name"); return; }
            var that = this;
            fetch(BASE_URL + "/Tipsters", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: sName })
            })
                .then(function (r) { return r.json(); })
                .then(function (oNew) {
                    that._getAppController().reloadTipsters();
                    var oSelect = oView.byId("editTipster");
                    oSelect.addItem(new Item({ key: oNew.ID, text: oNew.name }));
                    oSelect.setSelectedKey(oNew.ID);
                    oView.byId("editNewTipsterForm").setVisible(false);
                    oView.byId("editNewTipsterName").setValue("");
                })
                .catch(function (err) { MessageBox.error(err.message); });
        },

        onSaveBet: function () {
            var oView = this.getView();
            var sBetId = this._currentBet.ID;

            var oPatch = {
                bankroll_ID: oView.byId("editBankroll").getSelectedKey(),
                bookmaker_ID: oView.byId("editBookmaker").getSelectedKey(),
                tipster_ID: oView.byId("editTipster").getSelectedKey() || null,
                betType: oView.byId("editBetType").getSelectedKey(),
                betDirection: oView.byId("editDirection").getSelectedKey(),
                stake: parseFloat(oView.byId("editStake").getValue()),
                notes: oView.byId("editNotes").getValue()
            };
            var oPlacedAt = oView.byId("editPlacedAt").getDateValue();
            if (oPlacedAt) { oPatch.placedAt = oPlacedAt.toISOString(); }

            var that = this;

            // PATCH bet header
            fetch(BASE_URL + "/Bets('" + sBetId + "')", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(oPatch)
            })
                .then(function (r) {
                    if (!r.ok) { return r.json().then(function (e) { throw new Error(e.error && e.error.message || "PATCH failed"); }); }
                    // Process selections
                    return that._saveSelections(sBetId);
                })
                .then(function () {
                    MessageToast.show("Bet updated");
                    that._getAppController().closeEditTab();
                    var oListView = that.getView().getParent().getParent().byId("listView");
                    if (oListView) { oListView.getController()._loadBets(); }
                })
                .catch(function (err) { MessageBox.error("Failed to save: " + err.message); });
        },

        _saveSelections: function (sBetId) {
            var aPromises = [];
            this._selections.forEach(function (oSel) {
                if (oSel._deleted && oSel.ID) {
                    aPromises.push(
                        fetch(BASE_URL + "/Selections('" + oSel.ID + "')", { method: "DELETE" })
                    );
                } else if (!oSel._deleted && oSel.ID) {
                    aPromises.push(
                        fetch(BASE_URL + "/Selections('" + oSel.ID + "')", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                                match_ID: oSel.matchId || null,
                                competition_ID: oSel.competitionId || null,
                                description: oSel.description,
                                sport: oSel.sport,
                                marketType: oSel.marketType,
                                pick: oSel.pick,
                                odds: oSel.odds,
                                result: oSel.result
                            })
                        })
                    );
                } else if (!oSel._deleted && !oSel.ID) {
                    aPromises.push(
                        fetch(BASE_URL + "/Selections", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                                bet_ID: sBetId,
                                match_ID: oSel.matchId || null,
                                competition_ID: oSel.competitionId || null,
                                description: oSel.description,
                                sport: oSel.sport,
                                marketType: oSel.marketType,
                                pick: oSel.pick,
                                odds: oSel.odds,
                                result: oSel.result || "PENDING"
                            })
                        })
                    );
                }
            });
            return Promise.all(aPromises);
        },

        onCancel: function () {
            this._getAppController().closeEditTab();
        }
    });
});
```

- [ ] **Step 3: Wire up App.controller to call loadBet on edit tab activation**

In `controller/App.controller.js`, update `openEditTab` to call `loadBet` on the edit view controller after switching tabs:

```javascript
openEditTab: function (sBetId) {
    var oAppModel = this.getView().getModel("appModel");
    oAppModel.setProperty("/selectedBetId", sBetId);
    this.getView().byId("editTab").setVisible(true);
    this.navigateTo("edit");
    // Load bet data into edit controller
    var oEditView = this.getView().byId("editView");
    if (oEditView) {
        oEditView.getController().loadBet(sBetId);
    }
},
```

- [ ] **Step 4: Verify in browser**

Open `http://localhost:4004/bet-tracker-service/webapp/`.

Expected:
- Click ✏️ on any bet row in List Bets
- Edit Bet tab appears and activates
- All bet header fields are pre-filled with the bet's current values
- Selections are rendered with their current values
- Save patches the bet and returns to List Bets
- Cancel returns to List Bets without saving
- Edit tab hides itself after save or cancel

- [ ] **Step 5: Commit**

```bash
git add bet-tracker/app/bet-tracker-service/view/EditBet.view.xml bet-tracker/app/bet-tracker-service/controller/EditBet.controller.js bet-tracker/app/bet-tracker-service/controller/App.controller.js
git commit -m "feat: add Edit Bet view with full field editing and selection management"
```

---

## Task 6: Seed Pedro Engel user and verify end-to-end

This task ensures Pedro Engel exists in the database so the app initialises correctly.

**Files:**
- Modify: `bet-tracker/db/data/` — add CSV seed files (or use the CAP `cds deploy` seed mechanism)

- [ ] **Step 1: Check if seed data directory exists**

```bash
ls bet-tracker/db/data/ 2>/dev/null || echo "no data dir"
```

- [ ] **Step 2: Create seed CSV files if the directory doesn't exist**

```bash
mkdir -p bet-tracker/db/data
```

Create `bet-tracker/db/data/bettracker-Users.csv`:

```csv
ID,name,email
00000000-0000-0000-0000-000000000001,Pedro Engel,pedro@bettracker.local
```

Create `bet-tracker/db/data/bettracker-Tipsters.csv`:

```csv
ID,name
00000000-0000-0000-0000-000000000010,Pedro Engel
```

Create `bet-tracker/db/data/bettracker-Bankrolls.csv`:

```csv
ID,user_ID,name,currency
00000000-0000-0000-0000-000000000020,00000000-0000-0000-0000-000000000001,Main Bankroll,BRL
```

- [ ] **Step 3: Restart and verify**

Stop and restart `cds watch` in the `bet-tracker/` directory. CAP auto-loads CSV seed data on startup with in-memory SQLite.

```bash
cd bet-tracker && cds watch
```

Open `http://localhost:4004/bet-tracker-service/webapp/`.

Expected:
- No error strip visible (Pedro Engel found)
- Register Bet tab is enabled
- Bankroll dropdown in Register Bet shows "Main Bankroll"
- Tipster dropdown defaults to "Pedro Engel"

- [ ] **Step 4: End-to-end smoke test**

1. Click **Register Bet**
2. Select "Main Bankroll", add a bookmaker (via "+ New"), select bet type SINGLE, enter stake 50, odds 1.85, pick "Home Win"
3. Click **Save Bet** — should show success toast and switch to List Bets
4. Verify the new bet appears in the table with result PENDING
5. Click the settle icon (▾) — selection dropdown appears
6. Set result to WIN, click Save Results — table refreshes with result WIN
7. Click ✏️ — Edit Bet tab appears with pre-filled fields
8. Change stake, click Save — returns to List Bets with updated stake

- [ ] **Step 5: Commit**

```bash
git add bet-tracker/db/data/
git commit -m "feat: add seed data for Pedro Engel user, tipster, and bankroll"
```
