sap.ui.define([
    "bettracker/utils/api",
    "sap/ui/core/mvc/Controller"
], function (Api, Controller) {
    "use strict";

    var BASE_URL = "/odata/v4/bet-tracker";

    return Controller.extend("bettracker.controller.App", {

        // Initialize shared app state and load user + reference data
        onInit: function () {
            this._loadUser();
            this._loadReferenceData();
        },

        // Return the shared appModel registered on the component
        _getAppModel: function () {
            return this.getOwnerComponent().getModel("appModel");
        },

        // Fetch Pedro Engel user ID and their bankrolls; retries once after 2s on transient failure
        _loadUser: function (bRetry) {
            var oView = this.getView();
            var oAppModel = this._getAppModel();
            var that = this;

            Api.apiFetch(BASE_URL + "/Users?$filter=name eq 'Pedro Engel'&$top=1")
                .then(function (data) {
                    var aUsers = data.value || [];
                    if (aUsers.length === 0) {
                        oView.byId("userErrorStrip").setVisible(true);
                        return;
                    }
                    oAppModel.setProperty("/userId", aUsers[0].ID);
                    oAppModel.setProperty("/userLoaded", true);
                    oView.byId("userErrorStrip").setVisible(false);
                    return Api.apiFetch(BASE_URL + "/Bankrolls?$filter=user_ID eq '" + aUsers[0].ID + "'")
                        .then(function (d) {
                            oAppModel.setProperty("/bankrolls", d.value || []);
                        });
                })
                .catch(function () {
                    if (!bRetry) {
                        setTimeout(function () { that._loadUser(true); }, 2000);
                    } else {
                        oView.byId("userErrorStrip").setVisible(true);
                    }
                });
        },

        // Load bookmakers, tipsters, matches, teams, competitions in parallel
        _loadReferenceData: function () {
            var oAppModel = this._getAppModel();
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

        // Reload helpers called by child controllers after inline entity creation
        reloadBookmakers: function () {
            var oAppModel = this._getAppModel();
            Api.apiFetch(BASE_URL + "/Bookmakers")
                .then(function (d) { oAppModel.setProperty("/bookmakers", d.value || []); })
                .catch(function () {});
        },

        reloadTipsters: function () {
            var oAppModel = this._getAppModel();
            Api.apiFetch(BASE_URL + "/Tipsters")
                .then(function (d) { oAppModel.setProperty("/tipsters", d.value || []); })
                .catch(function () {});
        },

        reloadTeams: function () {
            var oAppModel = this._getAppModel();
            Api.apiFetch(BASE_URL + "/Teams")
                .then(function (d) { oAppModel.setProperty("/teams", d.value || []); })
                .catch(function () {});
        },

        reloadCompetitions: function () {
            var oAppModel = this._getAppModel();
            Api.apiFetch(BASE_URL + "/Competitions")
                .then(function (d) { oAppModel.setProperty("/competitions", d.value || []); })
                .catch(function () {});
        },

        reloadMatches: function () {
            var oAppModel = this._getAppModel();
            Api.apiFetch(BASE_URL + "/Matches?$expand=homeTeam,awayTeam,competition")
                .then(function (d) { oAppModel.setProperty("/matches", d.value || []); })
                .catch(function () {});
        },

        // Navigate to a tab by key
        navigateTo: function (sTabKey) {
            var oAppModel = this._getAppModel();
            oAppModel.setProperty("/activeTab", sTabKey);
            this.getView().byId("tabBar").setSelectedKey(sTabKey);
        },

        // Show edit tab, set selected bet, and load its data into the edit controller
        openEditTab: function (sBetId) {
            var oAppModel = this._getAppModel();
            oAppModel.setProperty("/selectedBetId", sBetId);
            this.getView().byId("editTab").setVisible(true);
            this.navigateTo("edit");
            // Refresh bookmakers/tipsters so the Edit selects always have fresh items
            this.reloadBookmakers();
            this.reloadTipsters();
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
            this._getAppModel().setProperty("/activeTab", sKey);
        }
    });
});
