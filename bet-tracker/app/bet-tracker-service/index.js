sap.ui.define([
    "sap/ui/core/ComponentContainer"
], function (ComponentContainer) {
    "use strict";
    var oContainer = new ComponentContainer({
        name: "bettracker",
        settings: { id: "bettracker" },
        manifest: true,
        async: true
    });
    oContainer.placeAt("content");
});
