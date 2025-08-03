sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator"
], function (Controller, MessageToast, MessageBox, Filter, FilterOperator) {
    "use strict";

    return Controller.extend("processadvisor.controller.Recommendations", {

        onInit: function () {
            this.oRouter = this.getOwnerComponent().getRouter();
            this.oModel = this.getOwnerComponent().getModel();
            this.oViewModel = this.getOwnerComponent().getModel("view");
            
            // Initialize recommendation data
            this._initializeRecommendationData();
            
            // Load recommendations
            this._loadRecommendations();
        },

        _initializeRecommendationData: function () {
            this.oViewModel.setProperty("/recommendationFilters", {
                searchText: "",
                category: "",
                priority: "",
                status: ""
            });

            this.oViewModel.setProperty("/selectedRecommendations", []);
            
            this.oViewModel.setProperty("/recommendationStats", {
                total: 0,
                active: 0,
                implemented: 0,
                avgConfidence: 0,
                totalSavings: 0,
                avgROI: 0
            });

            this.oViewModel.setProperty("/highPriorityRecommendations", []);
        },

        _loadRecommendations: function () {
            this.oViewModel.setProperty("/busy", true);
            
            this.oModel.read("/Recommendations", {
                urlParameters: {
                    "$orderby": "createdAt desc"
                },
                success: function (oData) {
                    this._processRecommendationData(oData.results);
                    this.oViewModel.setProperty("/busy", false);
                    MessageToast.show("Recommendations loaded successfully");
                }.bind(this),
                error: function (oError) {
                    this.oViewModel.setProperty("/busy", false);
                    console.error("Error loading recommendations:", oError);
                    
                    // Set empty data for demo
                    this._processRecommendationData([]);
                    MessageToast.show("No recommendations found - Generate some using AI Assistant!");
                }.bind(this)
            });
        },

        _processRecommendationData: function (aRecommendations) {
            // Calculate statistics
            var oStats = {
                total: aRecommendations.length,
                active: aRecommendations.filter(r => r.status === "ACTIVE" && !r.isImplemented).length,
                implemented: aRecommendations.filter(r => r.isImplemented).length,
                avgConfidence: 0,
                totalSavings: 0,
                avgROI: 0
            };

            if (aRecommendations.length > 0) {
                var fTotalConfidence = aRecommendations.reduce((sum, r) => sum + (r.confidenceScore || 0), 0);
                oStats.avgConfidence = Math.round((fTotalConfidence / aRecommendations.length) * 100);
                
                oStats.totalSavings = aRecommendations.reduce((sum, r) => sum + (r.estimatedSavings || 0), 0);
                
                var fTotalROI = aRecommendations.reduce((sum, r) => sum + (r.expectedROI || 0), 0);
                oStats.avgROI = Math.round(fTotalROI / aRecommendations.length);
            }

            this.oViewModel.setProperty("/recommendationStats", oStats);

            // Filter high priority recommendations
            var aHighPriority = aRecommendations.filter(r => 
                (r.priority === "CRITICAL" || r.priority === "HIGH") && 
                r.status === "ACTIVE" && 
                !r.isImplemented
            ).slice(0, 3); // Top 3 high priority

            this.oViewModel.setProperty("/highPriorityRecommendations", aHighPriority);
        },

        onSearch: function (oEvent) {
            var sQuery = oEvent.getParameter("newValue") || oEvent.getParameter("query");
            this._applyFilters();
        },

        onFilterChange: function () {
            this._applyFilters();
        },

        _applyFilters: function () {
            var oTable = this.byId("recommendationsTable");
            if (!oTable) {
                console.warn("Recommendations table not found");
                return;
            }

            var aFilters = [];
            var oFilters = this.oViewModel.getProperty("/recommendationFilters");

            // Search filter
            if (oFilters.searchText) {
                var oSearchFilter = new Filter({
                    filters: [
                        new Filter("title", FilterOperator.Contains, oFilters.searchText),
                        new Filter("description", FilterOperator.Contains, oFilters.searchText),
                        new Filter("category", FilterOperator.Contains, oFilters.searchText)
                    ],
                    and: false
                });
                aFilters.push(oSearchFilter);
            }

            // Category filter
            if (oFilters.category) {
                aFilters.push(new Filter("category", FilterOperator.EQ, oFilters.category));
            }

            // Priority filter
            if (oFilters.priority) {
                aFilters.push(new Filter("priority", FilterOperator.EQ, oFilters.priority));
            }

            // Status filter
            if (oFilters.status) {
                if (oFilters.status === "IMPLEMENTED") {
                    aFilters.push(new Filter("isImplemented", FilterOperator.EQ, true));
                } else {
                    aFilters.push(new Filter("status", FilterOperator.EQ, oFilters.status));
                }
            }

            var oBinding = oTable.getBinding("items");
            if (oBinding) {
                oBinding.filter(aFilters);
            }
        },

        onSelectionChange: function (oEvent) {
            var oTable = oEvent.getSource();
            var aSelectedItems = oTable.getSelectedItems();
            var aSelectedRecommendations = aSelectedItems.map(function (oItem) {
                return oItem.getBindingContext().getObject();
            });
            
            this.oViewModel.setProperty("/selectedRecommendations", aSelectedRecommendations);
        },

        onRecommendationPress: function (oEvent) {
            var oBindingContext = oEvent.getSource().getBindingContext() || 
                                  oEvent.getSource().getBindingContext("view");
            var oRecommendation = oBindingContext.getObject();
            
            // Mark as viewed
            this._markAsViewed(oRecommendation);
            
            // Set selected recommendation and show dialog
            this.oViewModel.setProperty("/recommendations/selectedItem", oRecommendation);
            this.oViewModel.setProperty("/recommendations/visible", true);
        },

        _markAsViewed: function (oRecommendation) {
            if (!oRecommendation.isViewed && oRecommendation.ID) {
                this.oModel.callFunction("/Recommendations('" + oRecommendation.ID + "')/markAsViewed", {
                    method: "POST",
                    success: function () {
                        // Update local data
                        oRecommendation.isViewed = true;
                    },
                    error: function (oError) {
                        console.error("Error marking recommendation as viewed:", oError);
                    }
                });
            }
        },

        onImplementRecommendation: function (oEvent) {
            var oBindingContext = oEvent.getSource().getBindingContext() || 
                                  oEvent.getSource().getBindingContext("view");
            var oRecommendation = oBindingContext.getObject();
            
            this._implementRecommendation(oRecommendation);
        },

        _implementRecommendation: function (oRecommendation) {
            var that = this;
            
            MessageBox.confirm("Mark recommendation '" + oRecommendation.title + "' as implemented?", {
                title: "Implement Recommendation",
                onClose: function (oAction) {
                    if (oAction === MessageBox.Action.OK) {
                        that.oModel.callFunction("/Recommendations('" + oRecommendation.ID + "')/markAsImplemented", {
                            method: "POST",
                            success: function () {
                                MessageToast.show("Recommendation marked as implemented!");
                                that._loadRecommendations();
                            },
                            error: function (oError) {
                                console.error("Error implementing recommendation:", oError);
                                MessageToast.show("Error updating recommendation status");
                            }
                        });
                    }
                }
            });
        },

        onProvideFeedback: function (oEvent) {
            var oBindingContext = oEvent.getSource().getBindingContext();
            var oRecommendation = oBindingContext.getObject();
            
            this._provideFeedback(oRecommendation);
        },

        _provideFeedback: function (oRecommendation) {
            var that = this;
            
            MessageBox.show("Was this recommendation helpful?", {
                icon: MessageBox.Icon.QUESTION,
                title: "Provide Feedback",
                actions: [MessageBox.Action.YES, MessageBox.Action.NO, "Partially", MessageBox.Action.CANCEL],
                onClose: function (oAction) {
                    if (oAction !== MessageBox.Action.CANCEL) {
                        var sFeedback = oAction === MessageBox.Action.YES ? "Helpful" : 
                                       oAction === MessageBox.Action.NO ? "Not Helpful" : "Partially Helpful";
                        
                        that.oModel.callFunction("/Recommendations('" + oRecommendation.ID + "')/provideFeedback", {
                            method: "POST",
                            urlParameters: {
                                feedback: sFeedback,
                                comments: ""
                            },
                            success: function () {
                                MessageToast.show("Thank you for your feedback!");
                            },
                            error: function (oError) {
                                console.error("Error submitting feedback:", oError);
                                MessageToast.show("Error submitting feedback");
                            }
                        });
                    }
                }
            });
        },

        onDismissRecommendation: function (oEvent) {
            var oBindingContext = oEvent.getSource().getBindingContext();
            var oRecommendation = oBindingContext.getObject();
            
            this._dismissRecommendation(oRecommendation);
        },

        _dismissRecommendation: function (oRecommendation) {
            var that = this;
            
            MessageBox.confirm("Dismiss recommendation '" + oRecommendation.title + "'?", {
                title: "Dismiss Recommendation",
                onClose: function (oAction) {
                    if (oAction === MessageBox.Action.OK) {
                        // Update recommendation status to dismissed
                        that.oModel.update("/Recommendations('" + oRecommendation.ID + "')", {
                            status: "DISMISSED"
                        }, {
                            success: function () {
                                MessageToast.show("Recommendation dismissed");
                                that._loadRecommendations();
                            },
                            error: function (oError) {
                                console.error("Error dismissing recommendation:", oError);
                                MessageToast.show("Error dismissing recommendation");
                            }
                        });
                    }
                }
            });
        },

        onExportRecommendation: function (oEvent) {
            var oBindingContext = oEvent.getSource().getBindingContext();
            var oRecommendation = oBindingContext.getObject();
            
            MessageToast.show("Exporting recommendation: " + oRecommendation.title + " - Feature coming soon!");
        },

        onGenerateNew: function () {
            // Open AI Assistant dialog
            this.oViewModel.setProperty("/queryPanel/visible", true);
            this.oViewModel.setProperty("/queryPanel/queryText", "Analyze all my business processes and generate comprehensive optimization recommendations.");
            
            // Delegate to App controller
            var oAppController = this.getOwnerComponent().getRootControl().getController();
            if (oAppController && oAppController.onAIQueryPress) {
                oAppController.onAIQueryPress();
            }
        },

        onBulkActions: function () {
            var aSelected = this.oViewModel.getProperty("/selectedRecommendations");
            var that = this;
            
            if (aSelected.length === 0) {
                MessageToast.show("Please select recommendations first");
                return;
            }

            MessageBox.show("Select bulk action for " + aSelected.length + " recommendations:", {
                icon: MessageBox.Icon.QUESTION,
                title: "Bulk Actions",
                actions: ["Mark as Implemented", "Dismiss", "Export", MessageBox.Action.CANCEL],
                onClose: function (sAction) {
                    if (sAction !== MessageBox.Action.CANCEL) {
                        that._performBulkAction(sAction, aSelected);
                    }
                }
            });
        },

        _performBulkAction: function (sAction, aRecommendations) {
            var that = this;
            var aRecommendationIds = aRecommendations.map(r => r.ID);
            var sBulkAction = "";

            switch (sAction) {
                case "Mark as Implemented":
                    sBulkAction = "MARK_IMPLEMENTED";
                    break;
                case "Dismiss":
                    sBulkAction = "ARCHIVE";
                    break;
                case "Export":
                    this._exportRecommendations(aRecommendations);
                    return;
            }

            this.oModel.callFunction("/bulkProcessRecommendations", {
                method: "POST",
                urlParameters: {
                    recommendationIds: JSON.stringify(aRecommendationIds),
                    action: sBulkAction
                },
                success: function (oData) {
                    var sMessage = "Bulk action completed: " + oData.processed + " processed";
                    if (oData.failed > 0) {
                        sMessage += ", " + oData.failed + " failed";
                    }
                    MessageToast.show(sMessage);
                    that._loadRecommendations();
                },
                error: function (oError) {
                    console.error("Bulk action error:", oError);
                    MessageToast.show("Bulk action failed");
                }
            });
        },

        onExportRecommendations: function () {
            var aSelected = this.oViewModel.getProperty("/selectedRecommendations");
            this._exportRecommendations(aSelected);
        },

        _exportRecommendations: function (aRecommendations) {
            var that = this;
            
            MessageBox.show("Select export format:", {
                icon: MessageBox.Icon.QUESTION,
                title: "Export Recommendations",
                actions: ["Excel", "PDF", "CSV", MessageBox.Action.CANCEL],
                onClose: function (sAction) {
                    if (sAction !== MessageBox.Action.CANCEL) {
                        var oExportData = {
                            format: sAction.toLowerCase(),
                            recommendations: aRecommendations.map(r => r.ID),
                            includeImplementationSteps: true,
                            includeMetrics: true
                        };

                        that.oModel.callFunction("/exportAnalytics", {
                            method: "POST",
                            urlParameters: {
                                format: sAction.toLowerCase(),
                                filters: JSON.stringify(oExportData)
                            },
                            success: function (oData) {
                                MessageToast.show("Export completed successfully!");
                                if (oData && oData.downloadUrl) {
                                    window.open(oData.downloadUrl, '_blank');
                                }
                            },
                            error: function (oError) {
                                console.error("Export error:", oError);
                                MessageToast.show("Export failed. Please try again.");
                            }
                        });
                    }
                }
            });
        }

    });
});
