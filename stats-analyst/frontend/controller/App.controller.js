sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/m/MessageBox"
], function (Controller, JSONModel, MessageToast, MessageBox) {
    "use strict";

    return Controller.extend("soccerstats.controller.App", {
        
        onInit: function () {
            // Initialize the model
            var oModel = new JSONModel({
                teams: [],
                matches: [],
                allMatches: [],
                selectedTeam: null,
                aggregatedStats: {
                    totalCorners: 0,
                    totalYellowCards: 0,
                    totalRedCards: 0,
                    avgPossession: 0
                }
            });
            this.getView().setModel(oModel);
            
            // Backend API URL
            this.API_URL = "http://localhost:5000/api";
        },
        
        onSearchTeam: function () {
            var oView = this.getView();
            var oModel = oView.getModel();
            var sTeamName = oView.byId("teamSearchField").getValue();
            
            if (!sTeamName) {
                MessageToast.show("Please enter a team name");
                return;
            }
            
            // Show loading
            oView.byId("loadingIndicator").setVisible(true);
            oView.byId("teamList").setVisible(false);
            
            // Search for teams
            fetch(this.API_URL + "/search-team?name=" + encodeURIComponent(sTeamName))
                .then(response => response.json())
                .then(data => {
                    oView.byId("loadingIndicator").setVisible(false);
                    
                    if (data.error) {
                        MessageBox.error("Error: " + data.error);
                        return;
                    }
                    
                    if (data.teams && data.teams.length > 0) {
                        oModel.setProperty("/teams", data.teams);
                        oView.byId("teamList").setVisible(true);
                        MessageToast.show(data.teams.length + " team(s) found");
                    } else {
                        MessageBox.information("No teams found. Please try a different search term.");
                    }
                })
                .catch(error => {
                    oView.byId("loadingIndicator").setVisible(false);
                    MessageBox.error("Failed to search teams. Make sure the backend server is running.\n\nError: " + error.message);
                });
        },
        
        onTeamSelect: function (oEvent) {
            var oSelectedItem = oEvent.getParameter("listItem");
            var oContext = oSelectedItem.getBindingContext();
            var oTeam = oContext.getObject();
            
            this.loadTeamStatistics(oTeam.id);
        },
        
        loadTeamStatistics: function (iTeamId) {
            var oView = this.getView();
            var oModel = oView.getModel();
            
            // Hide team list and show loading
            oView.byId("teamList").setVisible(false);
            oView.byId("loadingIndicator").setVisible(true);
            oView.byId("teamHeader").setVisible(false);
            oView.byId("statsOverview").setVisible(false);
            oView.byId("matchesTable").setVisible(false);
            
            // Fetch team statistics
            fetch(this.API_URL + "/team/" + iTeamId + "/matches")
                .then(response => response.json())
                .then(data => {
                    oView.byId("loadingIndicator").setVisible(false);
                    
                    if (data.error) {
                        MessageBox.error("Error: " + data.error);
                        return;
                    }
                    
                    // Set team data
                    oModel.setProperty("/selectedTeam", data.team);
                    oModel.setProperty("/matches", data.matches);
                    oModel.setProperty("/allMatches", data.matches);
                    
                    // Calculate aggregated statistics
                    this.calculateAggregatedStats(data.matches);
                    
                    // Show results
                    oView.byId("teamHeader").setVisible(true);
                    oView.byId("statsOverview").setVisible(true);
                    oView.byId("matchesTable").setVisible(true);
                    
                    MessageToast.show("Statistics loaded successfully");
                })
                .catch(error => {
                    oView.byId("loadingIndicator").setVisible(false);
                    MessageBox.error("Failed to load team statistics.\n\nError: " + error.message);
                });
        },
        
        calculateAggregatedStats: function (aMatches) {
            var oModel = this.getView().getModel();
            var iTotalCorners = 0;
            var iTotalYellowCards = 0;
            var iTotalRedCards = 0;
            var iTotalPossession = 0;
            var iMatchCount = aMatches.length;
            
            aMatches.forEach(function (oMatch) {
                var oStats = oMatch.statistics;
                iTotalCorners += oStats.corners.team;
                iTotalYellowCards += oStats.yellow_cards.team;
                iTotalRedCards += oStats.red_cards.team;
                iTotalPossession += oStats.possession.team;
            });
            
            oModel.setProperty("/aggregatedStats", {
                totalCorners: iTotalCorners,
                totalYellowCards: iTotalYellowCards,
                totalRedCards: iTotalRedCards,
                avgPossession: iMatchCount > 0 ? Math.round(iTotalPossession / iMatchCount) : 0
            });
        },
        
        onFilterChange: function (oEvent) {
            var sKey = oEvent.getParameter("item").getKey();
            var oModel = this.getView().getModel();
            var aAllMatches = oModel.getProperty("/allMatches");
            var oSelectedTeam = oModel.getProperty("/selectedTeam");
            var aFilteredMatches = [];
            
            if (sKey === "all") {
                aFilteredMatches = aAllMatches;
            } else if (sKey === "home") {
                aFilteredMatches = aAllMatches.filter(function (oMatch) {
                    return oMatch.home_team.id === oSelectedTeam.id;
                });
            } else if (sKey === "away") {
                aFilteredMatches = aAllMatches.filter(function (oMatch) {
                    return oMatch.away_team.id === oSelectedTeam.id;
                });
            }
            
            oModel.setProperty("/matches", aFilteredMatches);
            this.calculateAggregatedStats(aFilteredMatches);
        },
        
        formatDate: function (iTimestamp) {
            if (!iTimestamp) {
                return "";
            }
            
            var oDate = new Date(iTimestamp * 1000);
            var sDay = ("0" + oDate.getDate()).slice(-2);
            var sMonth = ("0" + (oDate.getMonth() + 1)).slice(-2);
            var sYear = oDate.getFullYear();
            
            return sDay + "/" + sMonth + "/" + sYear;
        },
        
        onTilePress: function () {
            MessageToast.show("Corners are highlighted as the most valuable statistic");
        }
    });
});