sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/model/json/JSONModel"
], function (UIComponent, JSONModel) {
    "use strict";
    return UIComponent.extend("bettracker.Component", {
        metadata: { manifest: "json" },

        // Register appModel on the component so all controllers can access it via getOwnerComponent()
        init: function () {
            UIComponent.prototype.init.apply(this, arguments);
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
            this.setModel(oAppModel, "appModel");
        }
    });
});
