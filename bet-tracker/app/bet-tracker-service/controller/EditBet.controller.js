sap.ui.define([
    "bettracker/utils/api",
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
], function (Api, Controller, VBox, HBox, Select, Input, DateTimePicker,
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
            return this.getOwnerComponent().getModel("appModel");
        },

        // Called by App.controller.openEditTab to populate the form with bet data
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

        // Fill header form controls from loaded bet data
        _populateHeader: function (oBet) {
            var oView = this.getView();
            oView.byId("editBankroll").setSelectedKey(oBet.bankroll_ID || "");
            oView.byId("editDirection").setSelectedKey(oBet.betDirection || "BACK");
            oView.byId("editStake").setValue(String(oBet.stake || ""));
            oView.byId("editNotes").setValue(oBet.notes || "");
            if (oBet.placedAt) {
                oView.byId("editPlacedAt").setDateValue(new Date(oBet.placedAt));
            }
            this._setSelectKeyWhenReady(oView.byId("editBookmaker"), oBet.bookmaker_ID || "");
            this._setSelectKeyWhenReady(oView.byId("editTipster"), oBet.tipster_ID || "");
        },

        // Poll until a bound Select has its items rendered, then apply the key
        _setSelectKeyWhenReady: function (oSelect, sKey) {
            if (!sKey) { return; }
            var iAttempts = 0;
            var fn = function () {
                if (oSelect.getItems().length > 0) {
                    oSelect.setSelectedKey(sKey);
                } else if (iAttempts++ < 60) {
                    setTimeout(fn, 50);
                }
            };
            fn();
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

            var oCard = new VBox({ renderType: "Bare" }).addStyleClass("sapUiTinyMargin sapUiSmallMarginBottom bt-selection-card");
            oCard.addItem(new Title({ text: "Selection " + (iIdx + 1), level: "H5" }));

            // Match select with inline "+ New Match" option
            var oMatchRow = new HBox({ alignItems: "Center", width: "100%" }).addStyleClass("sapUiTinyMarginTop");
            var oMatchSelect = new Select({ width: "100%" });
            oMatchSelect.setLayoutData(new sap.m.FlexItemData({ growFactor: 1 }));
            oMatchSelect.addItem(new Item({ key: "", text: "— none —" }));
            (oAppModel.getProperty("/matches") || []).forEach(function (oM) {
                var sLabel = (oM.homeTeam ? oM.homeTeam.name : "?") + " vs " + (oM.awayTeam ? oM.awayTeam.name : "?");
                oMatchSelect.addItem(new Item({ key: oM.ID, text: sLabel }));
            });
            oMatchSelect.addItem(new Item({ key: "__new__", text: "+ New Match" }));
            oMatchSelect.setSelectedKey(oSel.matchId || "");
            var oNewMatchForm = that._buildNewMatchForm(iIdx, oMatchSelect);
            oNewMatchForm.setVisible(false);
            oMatchSelect.attachChange(function () {
                if (oMatchSelect.getSelectedKey() === "__new__") {
                    oNewMatchForm.setVisible(true);
                    oMatchSelect.setSelectedKey("");
                } else {
                    that._selections[iIdx].matchId = oMatchSelect.getSelectedKey();
                    oNewMatchForm.setVisible(false);
                }
            });
            oMatchRow.addItem(new Label({ text: "Match", width: "8rem" }));
            oMatchRow.addItem(oMatchSelect);
            oCard.addItem(oMatchRow);
            oCard.addItem(oNewMatchForm);

            // Competition select with inline "+ New Competition" option
            var oCompRow = new HBox({ alignItems: "Center", width: "100%" }).addStyleClass("sapUiTinyMarginTop");
            var oCompSelect = new Select({ width: "100%" });
            oCompSelect.setLayoutData(new sap.m.FlexItemData({ growFactor: 1 }));
            oCompSelect.addItem(new Item({ key: "", text: "— none —" }));
            (oAppModel.getProperty("/competitions") || []).forEach(function (oC) {
                oCompSelect.addItem(new Item({ key: oC.ID, text: oC.name }));
            });
            oCompSelect.addItem(new Item({ key: "__new__", text: "+ New Competition" }));
            oCompSelect.setSelectedKey(oSel.competitionId || "");
            var oNewCompForm = that._buildInlineCompetitionForm(oCompSelect);
            oNewCompForm.setVisible(false);
            oCompSelect.attachChange(function () {
                if (oCompSelect.getSelectedKey() === "__new__") {
                    oNewCompForm.setVisible(true);
                    oCompSelect.setSelectedKey("");
                } else {
                    that._selections[iIdx].competitionId = oCompSelect.getSelectedKey();
                    oNewCompForm.setVisible(false);
                }
            });
            oCompRow.addItem(new Label({ text: "Competition", width: "8rem" }));
            oCompRow.addItem(oCompSelect);
            oCard.addItem(oCompRow);
            oCard.addItem(oNewCompForm);

            // Text fields: description, sport, marketType, pick
            var aTextFields = [
                { label: "Description", key: "description" },
                { label: "Sport", key: "sport" },
                { label: "Market Type", key: "marketType" },
                { label: "Pick *", key: "pick" }
            ];
            var oTextControls = {};
            aTextFields.forEach(function (f) {
                var oRow = new HBox({ alignItems: "Center", width: "100%" }).addStyleClass("sapUiTinyMarginTop");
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
            var oOddsRow = new HBox({ alignItems: "Center", width: "100%" }).addStyleClass("sapUiTinyMarginTop");
            var oOddsInput = new Input({ width: "100%", type: "Number", value: String(oSel.odds || "") });
            oOddsInput.setLayoutData(new sap.m.FlexItemData({ growFactor: 1 }));
            oOddsInput.attachChange(function (oE) { that._selections[iIdx].odds = parseFloat(oE.getParameter("value")); });
            oOddsRow.addItem(new Label({ text: "Odds *", width: "8rem" }));
            oOddsRow.addItem(oOddsInput);
            oCard.addItem(oOddsRow);

            // Result
            var oResultRow = new HBox({ alignItems: "Center", width: "100%" }).addStyleClass("sapUiTinyMarginTop");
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
                press: function () {
                    that._selections[iIdx]._deleted = true;
                    that._renderSelections();
                }
            });
            oRemoveBtn.addStyleClass("sapUiTinyMarginTop");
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
            Api.apiFetch(BASE_URL + "/Bookmakers", {
                method: "POST",
                body: JSON.stringify({ name: sName })
            })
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
            Api.apiFetch(BASE_URL + "/Tipsters", {
                method: "POST",
                body: JSON.stringify({ name: sName })
            })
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
                betType: iActiveCount === 1 ? "SINGLE" : "MULTIPLE",
                betDirection: oView.byId("editDirection").getSelectedKey(),
                stake: parseFloat(oView.byId("editStake").getValue()),
                notes: oView.byId("editNotes").getValue()
            };
            var oPlacedAt = oView.byId("editPlacedAt").getDateValue();
            if (oPlacedAt) { oPatch.placedAt = oPlacedAt.toISOString(); }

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
                    var oListView = that._getAppController().getView().byId("listView");
                    if (oListView) { oListView.getController()._loadBets(); }
                })
                .catch(function (err) { MessageBox.error("Failed to save: " + err.message); })
                .finally(function () { that.getView().setBusy(false); });
        },

        // Process each selection: DELETE marked, PATCH existing, POST new
        _saveSelections: function (sBetId) {
            var aPromises = [];
            this._selections.forEach(function (oSel) {
                if (oSel._deleted && oSel.ID) {
                    aPromises.push(
                        Api.apiFetch(BASE_URL + "/Selections('" + oSel.ID + "')", { method: "DELETE" })
                    );
                } else if (!oSel._deleted && oSel.ID) {
                    aPromises.push(
                        Api.apiFetch(BASE_URL + "/Selections('" + oSel.ID + "')", {
                            method: "PATCH",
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
                        Api.apiFetch(BASE_URL + "/Selections", {
                            method: "POST",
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

        // Inline form to create a new match (home team, away team, competition, start time)
        _buildNewMatchForm: function (iIdx, oMatchSelect) {
            var oAppModel = this._getAppModel();
            var that = this;
            var oForm = new VerticalLayout({ width: "100%" }).addStyleClass("sapUiTinyMarginTop sapUiTinyMarginBegin bt-inline-form");

            var oHomeRow = new HBox({ alignItems: "Center", width: "100%" });
            var oHomeSelect = new Select({ width: "100%" });
            oHomeSelect.setLayoutData(new sap.m.FlexItemData({ growFactor: 1 }));
            oHomeSelect.addItem(new Item({ key: "", text: "— Home Team —" }));
            (oAppModel.getProperty("/teams") || []).forEach(function (t) {
                oHomeSelect.addItem(new Item({ key: t.ID, text: t.name }));
            });
            oHomeSelect.addItem(new Item({ key: "__new__", text: "+ New Team" }));
            var oNewHomeForm = that._buildInlineTeamForm(oHomeSelect);
            oNewHomeForm.setVisible(false);
            oHomeSelect.attachChange(function () {
                if (oHomeSelect.getSelectedKey() === "__new__") {
                    oNewHomeForm.setVisible(true);
                    oHomeSelect.setSelectedKey("");
                } else {
                    oNewHomeForm.setVisible(false);
                }
            });
            oHomeRow.addItem(new Label({ text: "Home Team", width: "8rem" }));
            oHomeRow.addItem(oHomeSelect);
            oForm.addContent(oHomeRow);
            oForm.addContent(oNewHomeForm);

            var oAwayRow = new HBox({ alignItems: "Center", width: "100%" }).addStyleClass("sapUiTinyMarginTop");
            var oAwaySelect = new Select({ width: "100%" });
            oAwaySelect.setLayoutData(new sap.m.FlexItemData({ growFactor: 1 }));
            oAwaySelect.addItem(new Item({ key: "", text: "— Away Team —" }));
            (oAppModel.getProperty("/teams") || []).forEach(function (t) {
                oAwaySelect.addItem(new Item({ key: t.ID, text: t.name }));
            });
            oAwaySelect.addItem(new Item({ key: "__new__", text: "+ New Team" }));
            var oNewAwayForm = that._buildInlineTeamForm(oAwaySelect);
            oNewAwayForm.setVisible(false);
            oAwaySelect.attachChange(function () {
                if (oAwaySelect.getSelectedKey() === "__new__") {
                    oNewAwayForm.setVisible(true);
                    oAwaySelect.setSelectedKey("");
                } else {
                    oNewAwayForm.setVisible(false);
                }
            });
            oAwayRow.addItem(new Label({ text: "Away Team", width: "8rem" }));
            oAwayRow.addItem(oAwaySelect);
            oForm.addContent(oAwayRow);
            oForm.addContent(oNewAwayForm);

            var oCompRow = new HBox({ alignItems: "Center", width: "100%" }).addStyleClass("sapUiTinyMarginTop");
            var oMatchCompSelect = new Select({ width: "100%" });
            oMatchCompSelect.setLayoutData(new sap.m.FlexItemData({ growFactor: 1 }));
            oMatchCompSelect.addItem(new Item({ key: "", text: "— Competition —" }));
            (oAppModel.getProperty("/competitions") || []).forEach(function (c) {
                oMatchCompSelect.addItem(new Item({ key: c.ID, text: c.name }));
            });
            oMatchCompSelect.addItem(new Item({ key: "__new__", text: "+ New Competition" }));
            var oNewMatchCompForm = that._buildInlineCompetitionForm(oMatchCompSelect);
            oNewMatchCompForm.setVisible(false);
            oMatchCompSelect.attachChange(function () {
                if (oMatchCompSelect.getSelectedKey() === "__new__") {
                    oNewMatchCompForm.setVisible(true);
                    oMatchCompSelect.setSelectedKey("");
                } else {
                    oNewMatchCompForm.setVisible(false);
                }
            });
            oCompRow.addItem(new Label({ text: "Competition", width: "8rem" }));
            oCompRow.addItem(oMatchCompSelect);
            oForm.addContent(oCompRow);
            oForm.addContent(oNewMatchCompForm);

            var oTimeRow = new HBox({ alignItems: "Center", width: "100%" }).addStyleClass("sapUiTinyMarginTop");
            var oStartTime = new DateTimePicker({ width: "100%" });
            oStartTime.setLayoutData(new sap.m.FlexItemData({ growFactor: 1 }));
            oTimeRow.addItem(new Label({ text: "Start Time", width: "8rem" }));
            oTimeRow.addItem(oStartTime);
            oForm.addContent(oTimeRow);

            var oBtnRow = new HBox({}).addStyleClass("sapUiTinyMarginTop");
            var oSaveBtn = new Button({
                text: "Save Match",
                type: "Emphasized",
                press: function () {
                    var sHomeId = oHomeSelect.getSelectedKey();
                    var sAwayId = oAwaySelect.getSelectedKey();
                    var sCompId = oMatchCompSelect.getSelectedKey();
                    var oStartDate = oStartTime.getDateValue();
                    if (!sHomeId || !sAwayId || !sCompId || !oStartDate) {
                        MessageToast.show("Please fill all match fields");
                        return;
                    }
                    Api.apiFetch(BASE_URL + "/Matches", {
                        method: "POST",
                        body: JSON.stringify({
                            homeTeam_ID: sHomeId,
                            awayTeam_ID: sAwayId,
                            competition_ID: sCompId,
                            startTime: oStartDate.toISOString()
                        })
                    })
                        .then(function (oNewMatch) {
                            that._getAppController().reloadMatches();
                            var aTeams = oAppModel.getProperty("/teams") || [];
                            var oHome = aTeams.find(function (t) { return t.ID === sHomeId; });
                            var oAway = aTeams.find(function (t) { return t.ID === sAwayId; });
                            var sLabel = (oHome ? oHome.name : "?") + " vs " + (oAway ? oAway.name : "?");
                            oMatchSelect.insertItem(new Item({ key: oNewMatch.ID, text: sLabel }), oMatchSelect.getItems().length - 1);
                            oMatchSelect.setSelectedKey(oNewMatch.ID);
                            that._selections[iIdx].matchId = oNewMatch.ID;
                            oForm.setVisible(false);
                            oHomeSelect.setSelectedKey("");
                            oAwaySelect.setSelectedKey("");
                            oMatchCompSelect.setSelectedKey("");
                            oStartTime.setDateValue(null);
                        })
                        .catch(function (err) { MessageBox.error("Failed to create match: " + err.message); });
                }
            });
            var oCancelBtn = new Button({
                text: "Cancel",
                press: function () {
                    oForm.setVisible(false);
                    oHomeSelect.setSelectedKey("");
                    oAwaySelect.setSelectedKey("");
                    oMatchCompSelect.setSelectedKey("");
                    oStartTime.setDateValue(null);
                }
            });
            oBtnRow.addItem(oSaveBtn);
            oBtnRow.addItem(oCancelBtn.addStyleClass("sapUiSmallMarginBegin"));
            oForm.addContent(oBtnRow);
            return oForm;
        },

        // Inline team name input with Create and Cancel buttons
        _buildInlineTeamForm: function (oParentSelect) {
            var that = this;
            var oForm = new HBox({ alignItems: "Center", width: "100%" }).addStyleClass("sapUiTinyMarginTop bt-inline-form");
            var oNameInput = new Input({ placeholder: "Team name", width: "50%" });
            var oCreateBtn = new Button({
                text: "Create",
                press: function () {
                    var sName = oNameInput.getValue().trim();
                    if (!sName) { MessageToast.show("Enter team name"); return; }
                    Api.apiFetch(BASE_URL + "/Teams", {
                        method: "POST",
                        body: JSON.stringify({ name: sName })
                    })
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
            var oCancelBtn = new Button({
                text: "Cancel",
                press: function () { oForm.setVisible(false); oNameInput.setValue(""); }
            });
            oForm.addItem(oNameInput);
            oForm.addItem(oCreateBtn);
            oForm.addItem(oCancelBtn.addStyleClass("sapUiSmallMarginBegin"));
            return oForm;
        },

        // Inline competition form with name, sport, country inputs
        _buildInlineCompetitionForm: function (oParentSelect) {
            var that = this;
            var oForm = new VerticalLayout({ width: "100%" }).addStyleClass("sapUiTinyMarginTop bt-inline-form");
            var oNameInput = new Input({ placeholder: "Competition name", width: "100%" });
            var oSportInput = new Input({ placeholder: "Sport", width: "100%" }).addStyleClass("sapUiTinyMarginTop");
            var oCountryInput = new Input({ placeholder: "Country", width: "100%" }).addStyleClass("sapUiTinyMarginTop");
            var oBtnRow = new HBox({}).addStyleClass("sapUiTinyMarginTop");
            var oCreateBtn = new Button({
                text: "Create",
                press: function () {
                    var sName = oNameInput.getValue().trim();
                    if (!sName) { MessageToast.show("Enter competition name"); return; }
                    Api.apiFetch(BASE_URL + "/Competitions", {
                        method: "POST",
                        body: JSON.stringify({ name: sName, sport: oSportInput.getValue(), country: oCountryInput.getValue() })
                    })
                        .then(function (oNew) {
                            that._getAppController().reloadCompetitions();
                            oParentSelect.insertItem(new Item({ key: oNew.ID, text: oNew.name }), oParentSelect.getItems().length - 1);
                            oParentSelect.setSelectedKey(oNew.ID);
                            oForm.setVisible(false);
                            oNameInput.setValue("");
                            oSportInput.setValue("");
                            oCountryInput.setValue("");
                        })
                        .catch(function (err) { MessageBox.error("Failed to create competition: " + err.message); });
                }
            });
            var oCancelBtn = new Button({
                text: "Cancel",
                press: function () {
                    oForm.setVisible(false);
                    oNameInput.setValue("");
                    oSportInput.setValue("");
                    oCountryInput.setValue("");
                }
            });
            oBtnRow.addItem(oCreateBtn);
            oBtnRow.addItem(oCancelBtn.addStyleClass("sapUiSmallMarginBegin"));
            oForm.addContent(oNameInput);
            oForm.addContent(oSportInput);
            oForm.addContent(oCountryInput);
            oForm.addContent(oBtnRow);
            return oForm;
        },

        onCancel: function () {
            this._getAppController().closeEditTab();
        }
    });
});
