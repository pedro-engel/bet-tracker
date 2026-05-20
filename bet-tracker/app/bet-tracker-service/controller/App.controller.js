sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel"
], function (Controller, JSONModel) {
    "use strict";

    var BASE_URL = "/odata/v4/bet-tracker";

    return Controller.extend("bettracker.controller.App", {

        // Initialize shared app state and load user + reference data
        onInit: function () {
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
            this.getView().setModel(oAppModel, "appModel");

            this._loadUser();
            this._loadReferenceData();
        },

        // Fetch Pedro Engel user ID and their bankrolls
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

        // Load bookmakers, tipsters, matches, teams, competitions in parallel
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

        // Reload helpers called by child controllers after inline entity creation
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

        // Show edit tab, set selected bet, and load its data into the edit controller
        openEditTab: function (sBetId) {
            var oAppModel = this.getView().getModel("appModel");
            oAppModel.setProperty("/selectedBetId", sBetId);
            this.getView().byId("editTab").setVisible(true);
            this.navigateTo("edit");
            var oEditView = this.getView().byId("editView");
            if (oEditView) {
                oEditView.getController().loadBet(sBetId);
            }
        },

        // Hide edit tab and return to list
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
