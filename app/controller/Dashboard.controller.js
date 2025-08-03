sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/m/MessageBox"
], function (Controller, MessageToast, MessageBox) {
    "use strict";

    return Controller.extend("processadvisor.controller.Dashboard", {

        onInit: function () {
            this.oRouter = this.getOwnerComponent().getRouter();
            this.oModel = this.getOwnerComponent().getModel();
            this.oViewModel = this.getOwnerComponent().getModel("view");
            
            // Load dashboard data
            this._loadDashboardData();
            
            // Set up auto-refresh
            this._setupAutoRefresh();
        },

        _loadDashboardData: function () {
            this.oViewModel.setProperty("/busy", true);
            
            // Load all required data
            Promise.all([
                this._loadProcessLogs(),
                this._loadRecommendations(),
                this._loadAnalytics()
            ]).then(function () {
                this.oViewModel.setProperty("/busy", false);
                MessageToast.show("Dashboard data refreshed");
            }.bind(this)).catch(function (oError) {
                this.oViewModel.setProperty("/busy", false);
                console.error("Error loading dashboard data:", oError);
                MessageToast.show("Error loading dashboard data");
            }.bind(this));
        },

        _loadProcessLogs: function () {
            return new Promise(function (resolve, reject) {
                this.oModel.read("/ProcessLogs", {
                    urlParameters: {
                        "$top": "10",
                        "$orderby": "modifiedAt desc"
                    },
                    success: function (oData) {
                        // Calculate KPIs from process data
                        this._calculateAndSetKPIs(oData.results);
                        resolve(oData);
                    }.bind(this),
                    error: function (oError) {
                        reject(oError);
                    }
                });
            }.bind(this));
        },

        _loadRecommendations: function () {
            return new Promise(function (resolve, reject) {
                this.oModel.read("/Recommendations", {
                    urlParameters: {
                        "$top": "3",
                        "$orderby": "createdAt desc",
                        "$filter": "status eq 'ACTIVE'"
                    },
                    success: function (oData) {
                        this.oViewModel.setProperty("/dashboardData/recentRecommendations", oData.results);
                        resolve(oData);
                    }.bind(this),
                    error: function (oError) {
                        // Set empty array if no recommendations found
                        this.oViewModel.setProperty("/dashboardData/recentRecommendations", []);
                        resolve([]); // Don't reject, just continue
                    }.bind(this)
                });
            }.bind(this));
        },

        _loadAnalytics: function () {
            return new Promise(function (resolve, reject) {
                this.oModel.read("/ProcessPerformanceKPIs", {
                    success: function (oData) {
                        this._processAnalyticsData(oData.results);
                        resolve(oData);
                    }.bind(this),
                    error: function (oError) {
                        // Set default data if analytics not available
                        this._setDefaultAnalyticsData();
                        resolve([]); // Don't reject, just continue
                    }.bind(this)
                });
            }.bind(this));
        },

        _calculateAndSetKPIs: function (aProcesses) {
            var iTotalProcesses = aProcesses.length;
            var iCompletedProcesses = aProcesses.filter(p => p.status === "COMPLETED").length;
            var iPendingProcesses = aProcesses.filter(p => 
                p.status === "IN_PROGRESS" || p.status === "PENDING_APPROVAL"
            ).length;
            
            var iTotalProcessingTime = aProcesses.reduce((sum, p) => sum + (p.processingTimeMinutes || 0), 0);
            var fAvgProcessingTime = iTotalProcesses > 0 ? iTotalProcessingTime / iTotalProcesses : 0;
            
            var fSLACompliance = this._calculateSLACompliance(aProcesses);
            var fAutomationRate = this._calculateAutomationRate(aProcesses);

            var oKPIs = {
                totalProcesses: iTotalProcesses,
                completedProcesses: iCompletedProcesses,
                pendingProcesses: iPendingProcesses,
                avgProcessingTime: Math.round(fAvgProcessingTime),
                slaCompliance: Math.round(fSLACompliance),
                automationRate: Math.round(fAutomationRate)
            };

            this.oViewModel.setProperty("/dashboardData/kpis", oKPIs);
        },

        _calculateSLACompliance: function (aProcesses) {
            var iCompliantProcesses = aProcesses.filter(p => {
                if (p.status === "COMPLETED" && p.processingTimeMinutes) {
                    // Assume 24 hours (1440 minutes) SLA for all processes
                    return p.processingTimeMinutes <= 1440;
                }
                return true; // Pending processes are considered compliant for now
            }).length;
            
            return aProcesses.length > 0 ? (iCompliantProcesses / aProcesses.length) * 100 : 100;
        },

        _calculateAutomationRate: function (aProcesses) {
            var iTotalSteps = aProcesses.reduce((sum, p) => sum + (p.totalSteps || 0), 0);
            var iManualSteps = aProcesses.reduce((sum, p) => sum + (p.manualInterventions || 0), 0);
            var iAutomatedSteps = iTotalSteps - iManualSteps;
            
            return iTotalSteps > 0 ? (iAutomatedSteps / iTotalSteps) * 100 : 0;
        },

        _processAnalyticsData: function (aAnalytics) {
            // Process analytics data for charts
            var aProcessDistribution = aAnalytics.map(function (oItem) {
                return {
                    processType: oItem.processType,
                    count: oItem.totalProcesses,
                    department: oItem.department
                };
            });

            this.oViewModel.setProperty("/dashboardData/processDistribution", aProcessDistribution);
        },

        _setDefaultAnalyticsData: function () {
            // Set default data when analytics are not available
            var aDefaultDistribution = [
                { processType: "PURCHASE_REQUISITION", count: 45, department: "Finance" },
                { processType: "LEAVE_APPROVAL", count: 32, department: "HR" },
                { processType: "SALES_ORDER", count: 28, department: "Sales" },
                { processType: "INVOICE_PROCESSING", count: 20, department: "Finance" },
                { processType: "EXPENSE_CLAIM", count: 15, department: "Finance" }
            ];

            this.oViewModel.setProperty("/dashboardData/processDistribution", aDefaultDistribution);
        },

        _setupAutoRefresh: function () {
            // Auto-refresh dashboard every 5 minutes
            setInterval(function () {
                this._loadDashboardData();
            }.bind(this), 300000); // 5 minutes
        },

        // Event Handlers
        onProcessPress: function (oEvent) {
            var oBindingContext = oEvent.getSource().getBindingContext();
            var sProcessId = oBindingContext.getProperty("ID");
            
            MessageToast.show("Process details for ID: " + sProcessId);
            // Navigate to process details (to be implemented)
        },

        onRecommendationPress: function (oEvent) {
            var oBindingContext = oEvent.getSource().getBindingContext("view");
            var oRecommendation = oBindingContext.getObject();
            
            // Set selected recommendation and show dialog
            this.oViewModel.setProperty("/recommendations/selectedItem", oRecommendation);
            this.oViewModel.setProperty("/recommendations/visible", true);
        },

        onViewAllRecommendations: function () {
            this.oRouter.navTo("recommendations");
        },

        onAIQueryPress: function () {
            // Delegate to App controller
            var oAppController = this.getOwnerComponent().getRootControl().getController();
            if (oAppController && oAppController.onAIQueryPress) {
                oAppController.onAIQueryPress();
            }
        },

        onAnalyzeProcesses: function () {
            this.oViewModel.setProperty("/queryPanel/visible", true);
            this.oViewModel.setProperty("/queryPanel/queryText", "Analyze all my business processes and identify the top 3 optimization opportunities.");
            
            // Delegate to App controller
            var oAppController = this.getOwnerComponent().getRootControl().getController();
            if (oAppController && oAppController.onAIQueryPress) {
                oAppController.onAIQueryPress();
            }
        },

        onViewAllProcesses: function () {
            this.oRouter.navTo("processes");
        },

        onExportAnalytics: function () {
            var that = this;
            
            MessageBox.show("Select export format:", {
                icon: MessageBox.Icon.QUESTION,
                title: "Export Analytics",
                actions: ["Excel", "PDF", "CSV", MessageBox.Action.CANCEL],
                onClose: function (sAction) {
                    if (sAction !== MessageBox.Action.CANCEL) {
                        that._exportAnalytics(sAction);
                    }
                }
            });
        },

        _exportAnalytics: function (sFormat) {
            var oFilters = {
                dateRange: "last_30_days",
                includeKPIs: true,
                includeRecommendations: true,
                includeProcessData: true
            };

            this.oModel.callFunction("/exportAnalytics", {
                method: "POST",
                urlParameters: {
                    format: sFormat.toLowerCase(),
                    filters: JSON.stringify(oFilters)
                },
                success: function (oData) {
                    if (oData && oData.downloadUrl) {
                        MessageToast.show("Export ready! Download will start automatically.");
                        // In a real implementation, trigger download
                        window.open(oData.downloadUrl, '_blank');
                    } else {
                        MessageToast.show("Export completed successfully!");
                    }
                },
                error: function (oError) {
                    console.error("Export error:", oError);
                    MessageToast.show("Export failed. Please try again.");
                }
            });
        },

        onSettings: function () {
            MessageToast.show("Settings functionality coming soon!");
        },

        onRefresh: function () {
            this._loadDashboardData();
        }

    });
});
