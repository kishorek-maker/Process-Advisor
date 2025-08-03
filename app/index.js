sap.ui.define([
    "sap/ui/core/ComponentContainer"
], function (ComponentContainer) {
    "use strict";

    new ComponentContainer({
        name: "processadvisor",
        settings: {
            id: "processadvisor"
        },
        async: true
    }).placeAt("app-container");
});
