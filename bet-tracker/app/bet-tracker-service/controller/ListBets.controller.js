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

        onRefresh: function () {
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

        // Show/hide the settle panel for a given bet row
        onToggleSettle: function (oEvent) {
            var sBetId = oEvent.getSource().data("betId");
            var oView = this.getView();
            var oPanel = oView.byId("settlePanel");

            if (this._currentSettleBetId === sBetId && oPanel.getVisible()) {
                oPanel.setVisible(false);
                this._currentSettleBetId = null;
                return;
            }

            this._currentSettleBetId = sBetId;
            this._buildSettleForm(sBetId);
            oPanel.setVisible(true);
        },

        // Render per-selection result dropdowns inside the settle panel
        _buildSettleForm: function (sBetId) {
            var oView = this.getView();
            var oContainer = oView.byId("settleSelections");
            oContainer.destroyContent();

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
