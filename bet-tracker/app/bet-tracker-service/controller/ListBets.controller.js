sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/Dialog",
    "sap/m/VBox",
    "sap/m/Select",
    "sap/ui/core/Item",
    "sap/m/Label",
    "sap/m/HBox",
    "sap/m/Button",
    "sap/m/MessageToast",
    "sap/m/MessageBox"
], function (Controller, JSONModel, Dialog, VBox, Select, Item, Label, HBox, Button, MessageToast, MessageBox) {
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

    return Controller.extend("bettracker.controller.ListBets", {

        onInit: function () {
            var oListModel = new JSONModel({ bets: [] });
            this.getView().setModel(oListModel, "listModel");
            this._currentSettleBetId = null;
            this._settleDialog = null;
            this._loadBets();
        },

        _getAppController: function () {
            // listView → IconTabBar → Page → App → root XMLView
            return this.getView().getParent().getParent().getParent().getParent().getController();
        },

        // Fetch all bets with selections and bookmaker expanded
        _loadBets: function () {
            var oView = this.getView();
            var oListModel = oView.getModel("listModel");

            fetch(BASE_URL + "/Bets?$expand=selections,bookmaker&$orderby=placedAt desc")
                .then(function (r) { return r.json(); })
                .then(function (data) {
                    var aBets = (data.value || []).map(function (oBet) {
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
                    oView.getController()._populateBookmakerFilter(aBets);
                }.bind(this))
                .catch(function (err) {
                    MessageBox.error("Failed to load bets: " + err.message);
                });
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

        // Open a dialog to settle a PENDING bet
        onOpenSettleDialog: function (oEvent) {
            var sBetId = oEvent.getSource().data("betId");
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
            var oContent = new VBox({ class: "sapUiContentPadding" });

            (oBet.selections || []).forEach(function (oSel) {
                var oSelBox = new VBox({ class: "sapUiSmallMarginBottom" });
                var oLabel = new Label({
                    text: oSel.pick + " (" + (oSel.marketType || "") + " @ " + oSel.odds + ")",
                    wrapping: true,
                    width: "100%"
                });
                var oSelect = new Select({ width: "100%" });
                RESULT_OPTIONS.forEach(function (oOpt) {
                    oSelect.addItem(new Item({ key: oOpt.key, text: oOpt.text }));
                });
                oSelect.setSelectedKey(oSel.result || "WIN");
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
                    if (that._settleDialog) { that._settleDialog.destroy(); that._settleDialog = null; }
                    that._currentSettleBetId = null;
                    that._loadBets();
                })
                .catch(function (err) {
                    MessageBox.error("Failed to save results: " + err.message);
                });
        },

        onCancelSettle: function () {
            if (this._settleDialog) { this._settleDialog.destroy(); this._settleDialog = null; }
            this._currentSettleBetId = null;
        }
    });
});
