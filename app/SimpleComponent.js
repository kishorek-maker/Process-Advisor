sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/model/json/JSONModel"
], function (UIComponent, JSONModel) {
    "use strict";

    return UIComponent.extend("processadvisor.SimpleComponent", {
        
        init: function () {
            UIComponent.prototype.init.apply(this, arguments);
            
            // Create a simple view model
            var oViewModel = new JSONModel({
                title: "SAP Process Advisor",
                message: "Application is loading successfully!"
            });
            this.setModel(oViewModel, "view");
            
            // Create the router
            this.getRouter().initialize();
        },
        
        createContent: function() {
            // Create a simple page
            return sap.ui.xmlview({
                viewName: "processadvisor.view.Simple"
            });
        }
    });
});
