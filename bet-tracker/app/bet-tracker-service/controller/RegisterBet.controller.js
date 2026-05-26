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

    var BASE_URL = "/odata/v4/bet-tracker";

    return Controller.extend("bettracker.controller.RegisterBet", {

        onInit: function () {
            // _selections: data state; _selectionControls: parallel UI control refs
            this._selections = [];
            this._selectionControls = [];
            // Note: appModel is not yet available here (set by parent App.controller)
            // Selection rendering is deferred to onBeforeRendering
        },

        _getAppController: function () {
            // registerView → IconTabBar → Page → App → root XMLView
            return this.getView().getParent().getParent().getParent().getParent().getController();
        },

        _getAppModel: function () {
            return this.getView().getModel("appModel");
        },

        // Reset form to initial state and set placedAt to now
        _initForm: function () {
            var oNow = new Date();
            this.getView().byId("regPlacedAt").setDateValue(oNow);
            this._selections = [];
            this._selectionControls = [];
            this._addSelection();
            this._renderSelections();
        },

        onBetTypeChange: function () {
            var sBetType = this.getView().byId("regBetType").getSelectedKey();
            this._selections = [];
            this._selectionControls = [];
            this._addSelection();
            if (sBetType !== "SINGLE") { this._addSelection(); }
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

        // Destroy and re-render all selection VBox cards inside the container
        _renderSelections: function () {
            var oView = this.getView();
            var oContainer = oView.byId("selectionsContainer");
            var sBetType = oView.byId("regBetType").getSelectedKey();

            var aContent = oContainer.getContent();
            for (var i = aContent.length - 1; i >= 0; i--) {
                if (aContent[i] instanceof VBox) { oContainer.removeContent(aContent[i]); }
            }

            this._selectionControls = [];
            this._selections.forEach(function (oSel, iIdx) {
                var oCard = this._buildSelectionCard(oSel, iIdx);
                var nPos = oContainer.getContent().length - 1;
                oContainer.insertContent(oCard, nPos);
            }.bind(this));

            oView.byId("addSelectionBtn").setVisible(sBetType !== "SINGLE");
        },

        // Build a single selection card with all input fields and inline entity forms
        _buildSelectionCard: function (oSel, iIdx) {
            var oAppModel = this._getAppModel();
            var that = this;

            var oCard = new VBox({ class: "sapUiTinyMargin sapUiSmallMarginBottom bt-selection-card", renderType: "Bare" });
            oCard.addItem(new Title({ text: "Selection " + (iIdx + 1), level: "H5" }));

            // Match select with inline "+ New Match" option
            var oMatchRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop", width: "100%" });
            var oMatchSelect = new Select({ width: "100%" });
            oMatchSelect.setLayoutData(new sap.m.FlexItemData({ growFactor: 1 }));
            oMatchSelect.addItem(new Item({ key: "", text: "— select —" }));
            (oAppModel.getProperty("/matches") || []).forEach(function (oM) {
                var sLabel = (oM.homeTeam ? oM.homeTeam.name : "?") + " vs " + (oM.awayTeam ? oM.awayTeam.name : "?");
                oMatchSelect.addItem(new Item({ key: oM.ID, text: sLabel }));
            });
            oMatchSelect.addItem(new Item({ key: "__new__", text: "+ New Match" }));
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
            var oCompRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop", width: "100%" });
            var oCompSelect = new Select({ width: "100%" });
            oCompSelect.setLayoutData(new sap.m.FlexItemData({ growFactor: 1 }));
            oCompSelect.addItem(new Item({ key: "", text: "— none —" }));
            (oAppModel.getProperty("/competitions") || []).forEach(function (oC) {
                oCompSelect.addItem(new Item({ key: oC.ID, text: oC.name }));
            });
            oCompSelect.addItem(new Item({ key: "__new__", text: "+ New Competition" }));
            var oNewCompForm = that._buildInlineCompetitionForm(oCompSelect);
            oNewCompForm.setVisible(false);
            oCompSelect.attachChange(function () {
                if (oCompSelect.getSelectedKey() === "__new__") {
                    oNewCompForm.setVisible(true);
                    oCompSelect.setSelectedKey("");
                } else {
                    that._selections[iIdx].competitionId = oCompSelect.getSelectedKey();
                }
            });
            oCompRow.addItem(new Label({ text: "Competition", width: "8rem" }));
            oCompRow.addItem(oCompSelect);
            oCard.addItem(oCompRow);
            oCard.addItem(oNewCompForm);

            // Text fields: description, sport, market type, pick, odds
            var oDescInput = that._buildLabeledInput("Description", 30, "");
            oDescInput.getItems()[1].attachChange(function (oE) { that._selections[iIdx].description = oE.getParameter("value"); });
            oCard.addItem(oDescInput);

            var oSportInput = that._buildLabeledInput("Sport", 30, "");
            oSportInput.getItems()[1].attachChange(function (oE) { that._selections[iIdx].sport = oE.getParameter("value"); });
            oCard.addItem(oSportInput);

            var oMarketInput = that._buildLabeledInput("Market Type", 30, "e.g. 1X2, BTTS");
            oMarketInput.getItems()[1].attachChange(function (oE) { that._selections[iIdx].marketType = oE.getParameter("value"); });
            oCard.addItem(oMarketInput);

            var oPickInput = that._buildLabeledInput("Pick *", 30, "e.g. Home Win");
            oPickInput.getItems()[1].attachChange(function (oE) { that._selections[iIdx].pick = oE.getParameter("value"); });
            oCard.addItem(oPickInput);

            var oOddsInput = that._buildLabeledInput("Odds *", 30, "1.85");
            oOddsInput.getItems()[1].setType("Number");
            oOddsInput.getItems()[1].attachChange(function (oE) { that._selections[iIdx].odds = parseFloat(oE.getParameter("value")); });
            oCard.addItem(oOddsInput);

            // Remove button only for MULTIPLE/SYSTEM with more than 2 selections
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

            this._selectionControls[iIdx] = {
                matchSelect: oMatchSelect,
                compSelect: oCompSelect,
                descInput: oDescInput.getItems()[1],
                sportInput: oSportInput.getItems()[1],
                marketInput: oMarketInput.getItems()[1],
                pickInput: oPickInput.getItems()[1],
                oddsInput: oOddsInput.getItems()[1]
            };

            return oCard;
        },

        // Helper: labeled input row
        _buildLabeledInput: function (sLabel, nLabelWidth, sPlaceholder) {
            var oRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop", width: "100%" });
            var oLabel = new Label({ text: sLabel, width: "8rem" });
            var oInput = new Input({ width: "100%", placeholder: sPlaceholder || "" });
            oInput.setLayoutData(new sap.m.FlexItemData({ growFactor: 1 }));
            oRow.addItem(oLabel);
            oRow.addItem(oInput);
            return oRow;
        },

        // Inline form to create a new match with home team, away team, competition, and start time
        _buildNewMatchForm: function (iIdx, oMatchSelect) {
            var oAppModel = this._getAppModel();
            var that = this;
            var oForm = new VerticalLayout({ class: "sapUiTinyMarginTop sapUiTinyMarginBegin bt-inline-form" });

            // Home Team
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

            // Away Team
            var oAwayRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop", width: "100%" });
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

            // Competition for match
            var oCompRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop", width: "100%" });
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

            // Start Time
            var oTimeRow = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop", width: "100%" });
            var oStartTime = new DateTimePicker({ width: "100%" });
            oStartTime.setLayoutData(new sap.m.FlexItemData({ growFactor: 1 }));
            oTimeRow.addItem(new Label({ text: "Start Time", width: "8rem" }));
            oTimeRow.addItem(oStartTime);
            oForm.addContent(oTimeRow);

            // Save Match — POST to /Matches then update the parent match select; Cancel hides the form and resets fields
            var oBtnRow = new HBox({ class: "sapUiTinyMarginTop" });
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
            var oCancelMatchBtn = new Button({
                text: "Cancel",
                class: "sapUiSmallMarginBegin",
                press: function () {
                    oForm.setVisible(false);
                    oHomeSelect.setSelectedKey("");
                    oAwaySelect.setSelectedKey("");
                    oMatchCompSelect.setSelectedKey("");
                    oStartTime.setDateValue(null);
                }
            });
            oBtnRow.addItem(oSaveBtn);
            oBtnRow.addItem(oCancelMatchBtn);
            oForm.addContent(oBtnRow);
            return oForm;
        },

        // Inline team name input with Create and Cancel buttons; sets parent select key on success
        _buildInlineTeamForm: function (oParentSelect) {
            var that = this;
            var oForm = new HBox({ alignItems: "Center", class: "sapUiTinyMarginTop bt-inline-form" });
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
            var oCancelBtn = new Button({
                text: "Cancel",
                class: "sapUiSmallMarginBegin",
                press: function () {
                    oForm.setVisible(false);
                    oNameInput.setValue("");
                }
            });
            oForm.addItem(oNameInput);
            oForm.addItem(oCreateBtn);
            oForm.addItem(oCancelBtn);
            return oForm;
        },

        // Inline competition form with name, sport, country inputs (VBox for full-width fields)
        _buildInlineCompetitionForm: function (oParentSelect) {
            var that = this;
            var oForm = new VerticalLayout({ class: "sapUiTinyMarginTop bt-inline-form", width: "100%" });
            var oNameInput = new Input({ placeholder: "Competition name", width: "100%" });
            var oSportInput = new Input({ placeholder: "Sport", width: "100%", class: "sapUiTinyMarginTop" });
            var oCountryInput = new Input({ placeholder: "Country", width: "100%", class: "sapUiTinyMarginTop" });
            var oBtnRow = new HBox({ class: "sapUiTinyMarginTop" });
            var oCreateBtn = new Button({
                text: "Create",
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
                            oNameInput.setValue("");
                            oSportInput.setValue("");
                            oCountryInput.setValue("");
                        })
                        .catch(function (err) { MessageBox.error("Failed to create competition: " + err.message); });
                }
            });
            var oCancelBtn = new Button({
                text: "Cancel",
                class: "sapUiSmallMarginBegin",
                press: function () {
                    oForm.setVisible(false);
                    oNameInput.setValue("");
                    oSportInput.setValue("");
                    oCountryInput.setValue("");
                }
            });
            oBtnRow.addItem(oCreateBtn);
            oBtnRow.addItem(oCancelBtn);
            oForm.addContent(oNameInput);
            oForm.addContent(oSportInput);
            oForm.addContent(oCountryInput);
            oForm.addContent(oBtnRow);
            return oForm;
        },

        onNewBookmaker: function () {
            var oForm = this.getView().byId("newBookmakerForm");
            oForm.setVisible(!oForm.getVisible());
        },

        onCancelBookmaker: function () {
            var oView = this.getView();
            oView.byId("newBookmakerForm").setVisible(false);
            oView.byId("newBookmakerName").setValue("");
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

        onCancelTipster: function () {
            var oView = this.getView();
            oView.byId("newTipsterForm").setVisible(false);
            oView.byId("newTipsterName").setValue("");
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

        // Auto-select Pedro Engel as tipster when the view first renders
        _autoSelectPedroTipster: function () {
            var oAppModel = this._getAppModel();
            var aTipsters = oAppModel.getProperty("/tipsters") || [];
            var oPedro = aTipsters.find(function (t) { return t.name === "Pedro Engel"; });
            if (oPedro) {
                this.getView().byId("regTipster").setSelectedKey(oPedro.ID);
            }
        },

        onBeforeRendering: function () {
            this._autoSelectPedroTipster();
            // First render: appModel is now available, initialize form and selections
            if (this._selections.length === 0) {
                this._initForm();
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
                    var oListView = that.getView().getParent().getParent().getParent().getParent().byId("listView");
                    if (oListView) { oListView.getController()._loadBets(); }
                })
                .catch(function (err) {
                    MessageBox.error("Failed to save bet: " + err.message);
                });
        }
    });
});
