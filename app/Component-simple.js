sap.ui.define([
    "sap/ui/core/UIComponent"
], function (UIComponent) {
    "use strict";

    return UIComponent.extend("processadvisor.Component", {

        metadata: {
            manifest: "json"
        },

        init: function () {
            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);

            // Redirect to the working enterprise application
            setTimeout(function() {
                window.location.href = "./enterprise.html";
            }, 100);
        }
    });
});
