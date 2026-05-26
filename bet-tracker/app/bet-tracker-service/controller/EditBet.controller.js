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

    var BASE_URL = "/odata/v4/bet-tracker";
    var RESULT_OPTIONS = ["PENDING", "WIN", "LOSS", "VOID", "HALF_WIN", "HALF_LOSS", "CANCELLED"];

    return Controller.extend("bettracker.controller.EditBet", {

        onInit: function () {
            this._currentBet = null;
            // _selections: { ID, matchId, competitionId, description, sport, marketType, pick, odds, result, _deleted }
            this._selections = [];
            this._selectionControls = [];
        },

        _getAppController: function () {
            // editView → IconTabBar → Page → App → root XMLView
            return this.getView().getParent().getParent().getParent().getParent().getController();
        },

        _getAppModel: function () {
            return this.getView().getModel("appModel");
        },

        // Called by App.controller.openEditTab to populate the form with bet data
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

        // Fill header form controls from loaded bet data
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

        // Destroy and re-render all non-deleted selection cards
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

        // Build an editable selection card pre-filled with existing selection data
        _buildSelectionCard: function (oSel, iIdx) {
            var oAppModel = this._getAppModel();
            var that = this;

            var oCard = new VBox({ class: "sapUiTinyMargin sapUiSmallMarginBottom bt-selection-card", renderType: "Bare" });
            oCard.addItem(new Title({ text: "Selection " + (iIdx + 1), level: "H5" }));

            // Match
            var oMatchRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop", width: "100%" });
            var oMatchSelect = new Select({ width: "100%" });
            oMatchSelect.setLayoutData(new sap.m.FlexItemData({ growFactor: 1 }));
            oMatchSelect.addItem(new Item({ key: "", text: "— none —" }));
            (oAppModel.getProperty("/matches") || []).forEach(function (oM) {
                var sLabel = (oM.homeTeam ? oM.homeTeam.name : "?") + " vs " + (oM.awayTeam ? oM.awayTeam.name : "?");
                oMatchSelect.addItem(new Item({ key: oM.ID, text: sLabel }));
            });
            oMatchSelect.setSelectedKey(oSel.matchId || "");
            oMatchSelect.attachChange(function () {
                that._selections[iIdx].matchId = oMatchSelect.getSelectedKey();
            });
            oMatchRow.addItem(new Label({ text: "Match", width: "8rem" }));
            oMatchRow.addItem(oMatchSelect);
            oCard.addItem(oMatchRow);

            // Competition
            var oCompRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop", width: "100%" });
            var oCompSelect = new Select({ width: "100%" });
            oCompSelect.setLayoutData(new sap.m.FlexItemData({ growFactor: 1 }));
            oCompSelect.addItem(new Item({ key: "", text: "— none —" }));
            (oAppModel.getProperty("/competitions") || []).forEach(function (oC) {
                oCompSelect.addItem(new Item({ key: oC.ID, text: oC.name }));
            });
            oCompSelect.setSelectedKey(oSel.competitionId || "");
            oCompSelect.attachChange(function () {
                that._selections[iIdx].competitionId = oCompSelect.getSelectedKey();
            });
            oCompRow.addItem(new Label({ text: "Competition", width: "8rem" }));
            oCompRow.addItem(oCompSelect);
            oCard.addItem(oCompRow);

            // Text fields: description, sport, marketType, pick
            var aTextFields = [
                { label: "Description", key: "description" },
                { label: "Sport", key: "sport" },
                { label: "Market Type", key: "marketType" },
                { label: "Pick *", key: "pick" }
            ];
            var oTextControls = {};
            aTextFields.forEach(function (f) {
                var oRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop", width: "100%" });
                var oInput = new Input({ width: "100%", value: oSel[f.key] || "" });
                oInput.setLayoutData(new sap.m.FlexItemData({ growFactor: 1 }));
                (function (sKey, oInp) {
                    oInp.attachChange(function (oE) { that._selections[iIdx][sKey] = oE.getParameter("value"); });
                })(f.key, oInput);
                oRow.addItem(new Label({ text: f.label, width: "8rem" }));
                oRow.addItem(oInput);
                oCard.addItem(oRow);
                oTextControls[f.key] = oInput;
            });

            // Odds
            var oOddsRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop", width: "100%" });
            var oOddsInput = new Input({ width: "100%", type: "Number", value: String(oSel.odds || "") });
            oOddsInput.setLayoutData(new sap.m.FlexItemData({ growFactor: 1 }));
            oOddsInput.attachChange(function (oE) { that._selections[iIdx].odds = parseFloat(oE.getParameter("value")); });
            oOddsRow.addItem(new Label({ text: "Odds *", width: "8rem" }));
            oOddsRow.addItem(oOddsInput);
            oCard.addItem(oOddsRow);

            // Result
            var oResultRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop", width: "100%" });
            var oResultSelect = new Select({ width: "100%" });
            oResultSelect.setLayoutData(new sap.m.FlexItemData({ growFactor: 1 }));
            RESULT_OPTIONS.forEach(function (sOpt) { oResultSelect.addItem(new Item({ key: sOpt, text: sOpt })); });
            oResultSelect.setSelectedKey(oSel.result || "PENDING");
            oResultSelect.attachChange(function () { that._selections[iIdx].result = oResultSelect.getSelectedKey(); });
            oResultRow.addItem(new Label({ text: "Result", width: "8rem" }));
            oResultRow.addItem(oResultSelect);
            oCard.addItem(oResultRow);

            // Mark for deletion rather than removing from array (preserves index mapping)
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

        onCancelBookmaker: function () {
            var oView = this.getView();
            oView.byId("editNewBookmakerForm").setVisible(false);
            oView.byId("editNewBookmakerName").setValue("");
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

        onCancelTipster: function () {
            var oView = this.getView();
            oView.byId("editNewTipsterForm").setVisible(false);
            oView.byId("editNewTipsterName").setValue("");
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
            var iActiveCount = this._selections.filter(function (s) { return !s._deleted; }).length;
            if (iActiveCount === 0) {
                MessageBox.error("A bet must have at least one selection.");
                return;
            }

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
            fetch(BASE_URL + "/Bets('" + sBetId + "')", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(oPatch)
            })
                .then(function (r) {
                    if (!r.ok) { return r.json().then(function (e) { throw new Error(e.error && e.error.message || "PATCH failed"); }); }
                    return that._saveSelections(sBetId);
                })
                .then(function () {
                    MessageToast.show("Bet updated");
                    that._getAppController().closeEditTab();
                    var oListView = that.getView().getParent().getParent().getParent().getParent().byId("listView");
                    if (oListView) { oListView.getController()._loadBets(); }
                })
                .catch(function (err) { MessageBox.error("Failed to save: " + err.message); });
        },

        // Process each selection: DELETE marked, PATCH existing, POST new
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
