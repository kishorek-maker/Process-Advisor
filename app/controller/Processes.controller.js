sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator"
], function (Controller, MessageToast, MessageBox, Filter, FilterOperator) {
    "use strict";

    return Controller.extend("processadvisor.controller.Processes", {

        onInit: function () {
            this.oRouter = this.getOwnerComponent().getRouter();
            this.oModel = this.getOwnerComponent().getModel();
            this.oViewModel = this.getOwnerComponent().getModel("view");
            
            // Initialize process filters and stats
            this._initializeProcessData();
            
            // Load processes
            this._loadProcesses();
        },

        _initializeProcessData: function () {
            this.oViewModel.setProperty("/processFilters", {
                searchText: "",
                processType: "",
                status: "",
                department: ""
            });

            this.oViewModel.setProperty("/selectedProcesses", []);
            
            this.oViewModel.setProperty("/processStats", {
                total: 0,
                inProgress: 0,
                pendingApproval: 0,
                avgTime: 0,
                slaBreaches: 0
            });

            this.oViewModel.setProperty("/processDetails", {
                visible: false,
                selectedProcess: null
            });
        },

        _loadProcesses: function () {
            this.oViewModel.setProperty("/busy", true);
            
            this.oModel.read("/ProcessLogs", {
                urlParameters: {
                    "$orderby": "modifiedAt desc"
                },
                success: function (oData) {
                    this._calculateProcessStats(oData.results);
                    this.oViewModel.setProperty("/busy", false);
                    MessageToast.show("Processes loaded successfully");
                }.bind(this),
                error: function (oError) {
                    this.oViewModel.setProperty("/busy", false);
                    console.error("Error loading processes:", oError);
                    MessageToast.show("Error loading processes");
                }.bind(this)
            });
        },

        _calculateProcessStats: function (aProcesses) {
            var oStats = {
                total: aProcesses.length,
                inProgress: aProcesses.filter(p => p.status === "IN_PROGRESS").length,
                pendingApproval: aProcesses.filter(p => p.status === "PENDING_APPROVAL").length,
                avgTime: 0,
                slaBreaches: 0
            };

            if (aProcesses.length > 0) {
                var iTotalTime = aProcesses.reduce((sum, p) => sum + (p.processingTimeMinutes || 0), 0);
                oStats.avgTime = Math.round(iTotalTime / aProcesses.length);
                
                // Calculate SLA breaches (assuming 24 hours = 1440 minutes SLA)
                oStats.slaBreaches = aProcesses.filter(p => 
                    p.processingTimeMinutes > 1440 && p.status === "COMPLETED"
                ).length;
            }

            this.oViewModel.setProperty("/processStats", oStats);
        },

        onSearch: function (oEvent) {
            var sQuery = oEvent.getParameter("newValue") || oEvent.getParameter("query");
            this._applyFilters();
        },

        onFilterChange: function () {
            this._applyFilters();
        },

        _applyFilters: function () {
            var oTable = this.byId("processTable") || this.getView().byId("processTable");
            if (!oTable) {
                // Find table in the view
                var aTables = this.getView().findAggregatedObjects(true, function(oControl) {
                    return oControl.isA("sap.m.Table");
                });
                if (aTables.length > 0) {
                    oTable = aTables[0];
                }
            }

            if (!oTable) {
                console.warn("Process table not found");
                return;
            }

            var aFilters = [];
            var oFilters = this.oViewModel.getProperty("/processFilters");

            // Search filter
            if (oFilters.searchText) {
                var oSearchFilter = new Filter({
                    filters: [
                        new Filter("processInstanceId", FilterOperator.Contains, oFilters.searchText),
                        new Filter("processType", FilterOperator.Contains, oFilters.searchText),
                        new Filter("department", FilterOperator.Contains, oFilters.searchText)
                    ],
                    and: false
                });
                aFilters.push(oSearchFilter);
            }

            // Process type filter
            if (oFilters.processType) {
                aFilters.push(new Filter("processType", FilterOperator.EQ, oFilters.processType));
            }

            // Status filter
            if (oFilters.status) {
                aFilters.push(new Filter("status", FilterOperator.EQ, oFilters.status));
            }

            // Department filter
            if (oFilters.department) {
                aFilters.push(new Filter("department", FilterOperator.EQ, oFilters.department));
            }

            var oBinding = oTable.getBinding("items");
            if (oBinding) {
                oBinding.filter(aFilters);
            }
        },

        onSelectionChange: function (oEvent) {
            var oTable = oEvent.getSource();
            var aSelectedItems = oTable.getSelectedItems();
            var aSelectedProcesses = aSelectedItems.map(function (oItem) {
                return oItem.getBindingContext().getObject();
            });
            
            this.oViewModel.setProperty("/selectedProcesses", aSelectedProcesses);
        },

        onProcessPress: function (oEvent) {
            var oBindingContext = oEvent.getSource().getBindingContext();
            var oProcess = oBindingContext.getObject();
            
            this.oViewModel.setProperty("/processDetails/selectedProcess", oProcess);
            this.oViewModel.setProperty("/processDetails/visible", true);
        },

        onProcessDetailsClose: function () {
            this.oViewModel.setProperty("/processDetails/visible", false);
            this.oViewModel.setProperty("/processDetails/selectedProcess", null);
        },

        onGenerateRecommendations: function (oEvent) {
            var oBindingContext = oEvent.getSource().getBindingContext();
            var oProcess = oBindingContext.getObject();
            
            this._generateRecommendationsForProcess(oProcess);
        },

        onGenerateRecommendationsFromDetails: function () {
            var oProcess = this.oViewModel.getProperty("/processDetails/selectedProcess");
            if (oProcess) {
                this._generateRecommendationsForProcess(oProcess);
            }
        },

        _generateRecommendationsForProcess: function (oProcess) {
            var that = this;
            
            MessageBox.confirm("Generate AI recommendations for process " + oProcess.processInstanceId + "?", {
                onClose: function (oAction) {
                    if (oAction === MessageBox.Action.OK) {
                        that._callGenerateRecommendations(oProcess);
                    }
                }
            });
        },

        _callGenerateRecommendations: function (oProcess) {
            var that = this;
            
            // Show loading
            this.oViewModel.setProperty("/busy", true);
            
            this.oModel.callFunction("/ProcessLogs('" + oProcess.ID + "')/generateRecommendations", {
                method: "POST",
                success: function (oData) {
                    that.oViewModel.setProperty("/busy", false);
                    MessageToast.show("Recommendations generated successfully!");
                    
                    // Navigate to recommendations view
                    that.oRouter.navTo("recommendations");
                },
                error: function (oError) {
                    that.oViewModel.setProperty("/busy", false);
                    console.error("Error generating recommendations:", oError);
                    MessageToast.show("Error generating recommendations");
                }
            });
        },

        onCompleteProcess: function (oEvent) {
            var oBindingContext = oEvent.getSource().getBindingContext();
            var oProcess = oBindingContext.getObject();
            
            this._completeProcess(oProcess);
        },

        _completeProcess: function (oProcess) {
            var that = this;
            
            MessageBox.confirm("Mark process " + oProcess.processInstanceId + " as completed?", {
                onClose: function (oAction) {
                    if (oAction === MessageBox.Action.OK) {
                        that.oModel.callFunction("/ProcessLogs('" + oProcess.ID + "')/completeProcess", {
                            method: "POST",
                            success: function () {
                                MessageToast.show("Process completed successfully!");
                                that._loadProcesses();
                            },
                            error: function (oError) {
                                console.error("Error completing process:", oError);
                                MessageToast.show("Error completing process");
                            }
                        });
                    }
                }
            });
        },

        onCancelProcess: function (oEvent) {
            var oBindingContext = oEvent.getSource().getBindingContext();
            var oProcess = oBindingContext.getObject();
            
            this._cancelProcess(oProcess);
        },

        _cancelProcess: function (oProcess) {
            var that = this;
            
            MessageBox.prompt("Reason for cancellation:", {
                title: "Cancel Process",
                onClose: function (oAction, sValue) {
                    if (oAction === MessageBox.Action.OK && sValue) {
                        that.oModel.callFunction("/ProcessLogs('" + oProcess.ID + "')/cancelProcess", {
                            method: "POST",
                            urlParameters: {
                                reason: sValue
                            },
                            success: function () {
                                MessageToast.show("Process cancelled successfully!");
                                that._loadProcesses();
                            },
                            error: function (oError) {
                                console.error("Error cancelling process:", oError);
                                MessageToast.show("Error cancelling process");
                            }
                        });
                    }
                }
            });
        },

        onViewTimeline: function (oEvent) {
            var oBindingContext = oEvent.getSource().getBindingContext();
            var oProcess = oBindingContext.getObject();
            
            MessageToast.show("Timeline view for " + oProcess.processInstanceId + " - Feature coming soon!");
        },

        onExportProcess: function (oEvent) {
            var oBindingContext = oEvent.getSource().getBindingContext();
            var oProcess = oBindingContext.getObject();
            
            MessageToast.show("Exporting process " + oProcess.processInstanceId + " - Feature coming soon!");
        },

        onExportProcessDetails: function () {
            var oProcess = this.oViewModel.getProperty("/processDetails/selectedProcess");
            if (oProcess) {
                MessageToast.show("Exporting details for " + oProcess.processInstanceId + " - Feature coming soon!");
            }
        },

        onAnalyzeSelected: function () {
            var aSelectedProcesses = this.oViewModel.getProperty("/selectedProcesses");
            
            if (aSelectedProcesses.length === 0) {
                MessageToast.show("Please select processes to analyze");
                return;
            }

            var sQueryText = "Analyze the following " + aSelectedProcesses.length + " processes and identify optimization opportunities: " +
                aSelectedProcesses.map(p => p.processInstanceId).join(", ");

            // Set AI query and open dialog
            this.oViewModel.setProperty("/queryPanel/queryText", sQueryText);
            this.oViewModel.setProperty("/queryPanel/visible", true);
            
            // Delegate to App controller
            var oAppController = this.getOwnerComponent().getRootControl().getController();
            if (oAppController && oAppController.onAIQueryPress) {
                oAppController.onAIQueryPress();
            }
        },

        onExportProcesses: function () {
            var that = this;
            
            MessageBox.show("Select export format:", {
                icon: MessageBox.Icon.QUESTION,
                title: "Export Processes",
                actions: ["Excel", "CSV", "PDF", MessageBox.Action.CANCEL],
                onClose: function (sAction) {
                    if (sAction !== MessageBox.Action.CANCEL) {
                        that._exportProcesses(sAction);
                    }
                }
            });
        },

        _exportProcesses: function (sFormat) {
            var aSelectedProcesses = this.oViewModel.getProperty("/selectedProcesses");
            var oFilters = this.oViewModel.getProperty("/processFilters");
            
            var oExportData = {
                format: sFormat.toLowerCase(),
                filters: oFilters,
                selectedProcesses: aSelectedProcesses.map(p => p.ID),
                includeTimeline: true,
                includeMetrics: true
            };

            this.oModel.callFunction("/exportAnalytics", {
                method: "POST",
                urlParameters: {
                    format: sFormat.toLowerCase(),
                    filters: JSON.stringify(oExportData)
                },
                success: function (oData) {
                    MessageToast.show("Export completed successfully!");
                    if (oData && oData.downloadUrl) {
                        // In a real implementation, trigger download
                        window.open(oData.downloadUrl, '_blank');
                    }
                },
                error: function (oError) {
                    console.error("Export error:", oError);
                    MessageToast.show("Export failed. Please try again.");
                }
            });
        },

        onRefresh: function () {
            this._loadProcesses();
        }

    });
});
