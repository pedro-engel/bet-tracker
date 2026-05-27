sap.ui.define([
    "bettracker/utils/api",
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/Dialog",
    "sap/m/VBox",
    "sap/m/Select",
    "sap/ui/core/Item",
    "sap/m/Label",
    "sap/m/HBox",
    "sap/m/Button",
    "sap/m/Text",
    "sap/m/ObjectStatus",
    "sap/m/ColumnListItem",
    "sap/m/MessageToast",
    "sap/m/MessageBox"
], function (Api, Controller, JSONModel, Dialog, VBox, Select, Item, Label, HBox, Button, Text, ObjectStatus, ColumnListItem, MessageToast, MessageBox) {
    "use strict";

    var BASE_URL = "/odata/v4/bet-tracker";
    var RESULT_STATES = {
        PENDING: "Warning",
        WIN: "Success",
        LOSS: "Error",
        VOID: "None",
        HALF_WIN: "None",
        HALF_LOSS: "None",
        CANCELLED: "None"
    };
    var RESULT_PILL_CLASSES = {
        PENDING:   "bt-status-pill bt-pill-pending",
        WIN:       "bt-status-pill bt-pill-win",
        LOSS:      "bt-status-pill bt-pill-loss",
        VOID:      "bt-status-pill bt-pill-void",
        HALF_WIN:  "bt-status-pill bt-pill-halfwin",
        HALF_LOSS: "bt-status-pill bt-pill-halfloss",
        CANCELLED: "bt-status-pill bt-pill-cancelled"
    };

    return Controller.extend("bettracker.controller.ListBets", {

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

        _getAppController: function () {
            // listView → IconTabBar → Page → App → root XMLView
            return this.getView().getParent().getParent().getParent().getParent().getController();
        },

        // Factory dispatches to bet-row or selection-row builder based on _type
        _rowFactory: function (sId, oContext) {
            var oItem = oContext.getObject();
            if (oItem._type === "selection") {
                return this._buildSelectionRow(sId, oItem);
            }
            return this._buildBetRow(sId, oItem);
        },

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
                    new Text({ text: oBet._tipsterName }),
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

        // Build an indented sub-row for one selection: pick, market, odds, status pill
        _buildSelectionRow: function (sId, oSel) {
            var oIndentBox = new HBox({
                alignItems: "Center",
                items: [
                    new Text({ text: oSel.pick || "(unnamed pick)" }).addStyleClass("sapUiSmallMarginEnd"),
                    new Text({ text: oSel.marketType || "" }).addStyleClass("sapUiSmallMarginEnd sapUiContentLabelColor"),
                    new Text({ text: "@ " + (oSel.odds != null ? oSel.odds : "—") }).addStyleClass("sapUiSmallMarginEnd"),
                    new ObjectStatus({
                        text: oSel.result || "PENDING",
                        state: RESULT_STATES[oSel.result || "PENDING"] || "None"
                    }).addStyleClass(RESULT_PILL_CLASSES[oSel.result] || "bt-status-pill bt-pill-pending")
                ]
            }).addStyleClass("bt-subrow-indent");

            // Table has 9 columns; sub-row content goes in col 2, rest are empty
            return new ColumnListItem(sId, {
                cells: [
                    new Text({ text: "" }),
                    oIndentBox,
                    new Text({ text: "" }),
                    new Text({ text: "" }),
                    new Text({ text: "" }),
                    new Text({ text: "" }),
                    new Text({ text: "" }),
                    new Text({ text: "" }),
                    new Text({ text: "" }),
                    new Text({ text: "" })
                ]
            });
        },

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

        // Fetch all bets with selections and bookmaker expanded
        _loadBets: function () {
            var that = this;
            this.getView().setBusy(true);
            Api.apiFetch(BASE_URL + "/Bets?$expand=selections,bookmaker,tipster&$orderby=placedAt desc")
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

        // Build a row-model object from a raw bet (used by _loadBets and onFilterChange)
        _mapBet: function (oBet) {
            var iCount = (oBet.selections || []).length;
            var sSummary;
            if (iCount === 0) {
                sSummary = "(no selections)";
            } else if (iCount === 1) {
                sSummary = oBet.selections[0].pick || "(unnamed pick)";
            } else {
                var sFirst = oBet.selections[0].pick || "(unnamed)";
                sSummary = sFirst + " + " + (iCount - 1) + " more";
            }
            return Object.assign({}, oBet, {
                _type: "bet",
                _expanded: false,
                _selectionCount: iCount,
                _selectionsSummary: sSummary,
                _bookmakerName: oBet.bookmaker ? oBet.bookmaker.name : "",
                _tipsterName: oBet.tipster ? oBet.tipster.name : "",
                _placedAtFormatted: oBet.placedAt ? new Date(oBet.placedAt).toLocaleDateString("pt-BR") : ""
            });
        },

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

        // Build bookmaker filter items from loaded bets
        _populateBookmakerFilter: function (aBets) {
            var oSelect = this.getView().byId("filterBookmaker");
            var aSeen = {};
            while (oSelect.getItems().length > 1) { oSelect.removeItem(1); }
            aBets.forEach(function (oBet) {
                if (oBet._bookmakerName && !aSeen[oBet._bookmakerName]) {
                    aSeen[oBet._bookmakerName] = true;
                    oSelect.addItem(new Item({ key: oBet._bookmakerName, text: oBet._bookmakerName }));
                }
            });
        },

        // Reset all three filters to "All" and reload
        onClearFilters: function () {
            var oView = this.getView();
            oView.byId("filterResult").setSelectedKey("");
            oView.byId("filterBookmaker").setSelectedKey("");
            oView.byId("filterType").setSelectedKey("");
            this._loadBets();
        },

        // Re-fetch and apply active filters
        onFilterChange: function () {
            var oView = this.getView();
            var sResult = oView.byId("filterResult").getSelectedKey();
            var sBookmaker = oView.byId("filterBookmaker").getSelectedKey();
            var sType = oView.byId("filterType").getSelectedKey();
            var oListModel = oView.getModel("listModel");
            var that = this;

            this.getView().setBusy(true);
            Api.apiFetch(BASE_URL + "/Bets?$expand=selections,bookmaker,tipster&$orderby=placedAt desc")
                .then(function (data) {
                    var aBets = (data.value || []).map(function (oBet) {
                        return that._mapBet(oBet);
                    }).filter(function (oBet) {
                        if (sResult && oBet.result !== sResult) { return false; }
                        if (sBookmaker && oBet._bookmakerName !== sBookmaker) { return false; }
                        if (sType && oBet.betType !== sType) { return false; }
                        return true;
                    });
                    oListModel.setProperty("/bets", aBets);
                    oListModel.setProperty("/displayItems", that._buildDisplayItems(aBets));
                })
                .catch(function (err) { MessageBox.error("Failed to filter bets: " + err.message); })
                .finally(function () { that.getView().setBusy(false); });
        },

        // Open a dialog to settle a bet
        _openSettleDialogForBet: function (sBetId) {
            var aBets = this.getView().getModel("listModel").getProperty("/bets");
            var oBet = aBets.find(function (b) { return b.ID === sBetId; });
            if (!oBet) { return; }

            this._currentSettleBetId = sBetId;
            this._settleSelections = [];

            var RESULT_OPTIONS = [
                { key: "WIN",        text: "Win" },
                { key: "LOSS",       text: "Loss" },
                { key: "VOID",       text: "Void" },
                { key: "HALF_WIN",   text: "Half Win" },
                { key: "HALF_LOSS",  text: "Half Loss" },
                { key: "CANCELLED",  text: "Cancelled" }
            ];
            var oContent = new VBox({}).addStyleClass("sapUiContentPadding");

            (oBet.selections || []).forEach(function (oSel) {
                var oSelBox = new VBox({}).addStyleClass("sapUiSmallMarginBottom bt-settle-item");
                var oLabel = new Label({
                    text: oSel.pick + " (" + (oSel.marketType || "") + " @ " + oSel.odds + ")",
                    wrapping: true,
                    width: "100%"
                }).addStyleClass("sapUiTinyMarginBottom");
                var oSelect = new Select({ width: "100%", forceSelection: false });
                oSelect.addItem(new Item({ key: "", text: "— Select result —" }));
                RESULT_OPTIONS.forEach(function (oOpt) {
                    oSelect.addItem(new Item({ key: oOpt.key, text: oOpt.text }));
                });
                // Use existing result as default; for unsettled bets leave blank so user must choose
                oSelect.setSelectedKey(oSel.result || "");
                oSelBox.addItem(oLabel);
                oSelBox.addItem(oSelect);
                oContent.addItem(oSelBox);
                this._settleSelections.push({ id: oSel.ID, select: oSelect });
            }.bind(this));

            var that = this;
            this._settleDialog = new Dialog({
                title: "Settle Bet",
                contentWidth: "32rem",
                content: [oContent],
                beginButton: new Button({
                    text: "Save",
                    type: "Emphasized",
                    press: function () { that.onSaveResults(); }
                }),
                endButton: new Button({
                    text: "Cancel",
                    press: function () { that.onCancelSettle(); }
                })
            });
            this._settleDialog.open();
        },

        onSaveResults: function () {
            if (!this._currentSettleBetId) { return; }

            var aSelections = this._settleSelections.map(function (oItem) {
                return { id: oItem.id, result: oItem.select.getSelectedKey() };
            });

            var that = this;
            that.getView().setBusy(true);
            Api.apiFetch(BASE_URL + "/updateBetResult", {
                method: "POST",
                body: JSON.stringify({ betId: this._currentSettleBetId, selections: aSelections })
            })
                .then(function () {
                    MessageToast.show("Results saved");
                    if (that._settleDialog) { that._settleDialog.destroy(); that._settleDialog = null; }
                    that._currentSettleBetId = null;
                    that._loadBets();
                })
                .catch(function (err) {
                    MessageBox.error("Failed to save results: " + err.message);
                })
                .finally(function () { that.getView().setBusy(false); });
        },

        onCancelSettle: function () {
            if (this._settleDialog) { this._settleDialog.destroy(); this._settleDialog = null; }
            this._currentSettleBetId = null;
        }
    });
});
