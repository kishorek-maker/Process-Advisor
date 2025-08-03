sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/odata/v2/ODataModel"
], function (UIComponent, JSONModel, ODataModel) {
    "use strict";

    return UIComponent.extend("processadvisor.Component", {
        metadata: {
            manifest: "json"
        },

        init: function () {
            UIComponent.prototype.init.apply(this, arguments);

            // Initialize OData model
            var oDataModel = new ODataModel("http://localhost:4008/process-advisor/", {
                defaultBindingMode: "TwoWay",
                defaultCountMode: "Inline",
                useBatch: false
            });
            this.setModel(oDataModel);

            // Initialize view model with comprehensive data structure
            var oViewModel = new JSONModel({
                busy: false,
                delay: 0,
                currentUser: {
                    name: "Process Analyst",
                    role: "PROCESS_ANALYST",
                    department: "Operations",
                    email: "analyst@company.com"
                },
                dashboardData: {
                    kpis: {
                        totalProcesses: 0,
                        completedProcesses: 0,
                        pendingProcesses: 0,
                        avgProcessingTime: 0,
                        slaCompliance: 0,
                        automationRate: 0
                    },
                    recentRecommendations: [],
                    processDistribution: [],
                    performanceTrends: []
                },
                queryPanel: {
                    visible: false,
                    queryText: "",
                    processing: false,
                    results: null
                },
                recommendations: {
                    visible: false,
                    items: [],
                    selectedItem: null
                },
                navigation: {
                    selectedKey: "dashboard"
                },
                processFilters: {
                    searchText: "",
                    processType: "",
                    status: "",
                    department: ""
                },
                selectedProcesses: [],
                processStats: {
                    total: 0,
                    inProgress: 0,
                    pendingApproval: 0,
                    avgTime: 0,
                    slaBreaches: 0
                },
                processDetails: {
                    visible: false,
                    selectedProcess: null
                },
                recommendationFilters: {
                    searchText: "",
                    category: "",
                    priority: "",
                    status: ""
                },
                selectedRecommendations: [],
                recommendationStats: {
                    total: 0,
                    active: 0,
                    implemented: 0,
                    avgConfidence: 0,
                    totalSavings: 0,
                    avgROI: 0
                },
                highPriorityRecommendations: [],
                analyticsFilters: {
                    timeRange: "last_30_days",
                    department: "",
                    processType: ""
                },
                analyticsData: {
                    summary: {
                        totalProcesses: 0,
                        avgCycleTime: 0,
                        slaCompliance: 0,
                        automationRate: 0,
                        costSavings: 0,
                        errorRate: 0,
                        improvementOpportunities: 0
                    },
                    bottlenecks: [],
                    aiInsights: [],
                    processDetails: []
                }
            });
            this.setModel(oViewModel, "view");

            // Initialize router
            this.getRouter().initialize();

            // Load initial data
            this._loadInitialData();
        },

        _loadInitialData: function () {
            var oViewModel = this.getModel("view");
            oViewModel.setProperty("/busy", true);

            // Load all required data
            Promise.all([
                this._loadDashboardData(),
                this._loadUserPreferences()
            ]).then(function () {
                oViewModel.setProperty("/busy", false);
                console.log("Initial data loaded successfully");
            }.bind(this)).catch(function (oError) {
                oViewModel.setProperty("/busy", false);
                console.error("Error loading initial data:", oError);
                // Continue with mock data
                this._loadMockData();
            }.bind(this));
        },

        _loadDashboardData: function () {
            return new Promise(function (resolve, reject) {
                var oModel = this.getModel();
                var oViewModel = this.getModel("view");

                // Load process logs to calculate KPIs
                oModel.read("/ProcessLogs", {
                    urlParameters: {
                        "$top": "50",
                        "$orderby": "modifiedAt desc"
                    },
                    success: function (oData) {
                        var aProcesses = oData.results;
                        var oKPIs = this._calculateKPIs(aProcesses);
                        oViewModel.setProperty("/dashboardData/kpis", oKPIs);
                        
                        // Set process distribution
                        var aDistribution = this._calculateProcessDistribution(aProcesses);
                        oViewModel.setProperty("/dashboardData/processDistribution", aDistribution);
                        
                        resolve(oData);
                    }.bind(this),
                    error: function (oError) {
                        reject(oError);
                    }
                });
            }.bind(this));
        },

        _loadUserPreferences: function () {
            return new Promise(function (resolve) {
                // In a real implementation, load user preferences from backend
                var oViewModel = this.getModel("view");
                var oPreferences = {
                    theme: "sap_horizon",
                    language: "en",
                    timezone: "UTC",
                    dashboardRefreshInterval: 300,
                    notifications: {
                        email: true,
                        push: true,
                        sms: false
                    }
                };
                
                oViewModel.setProperty("/currentUser/preferences", oPreferences);
                resolve(oPreferences);
            }.bind(this));
        },

        _calculateKPIs: function (aProcesses) {
            var iTotalProcesses = aProcesses.length;
            var iCompletedProcesses = aProcesses.filter(p => p.status === "COMPLETED").length;
            var iPendingProcesses = aProcesses.filter(p => 
                p.status === "IN_PROGRESS" || p.status === "PENDING_APPROVAL"
            ).length;
            
            var iTotalProcessingTime = aProcesses.reduce((sum, p) => sum + (p.processingTimeMinutes || 0), 0);
            var fAvgProcessingTime = iTotalProcesses > 0 ? iTotalProcessingTime / iTotalProcesses : 0;
            
            var fSLACompliance = this._calculateSLACompliance(aProcesses);
            var fAutomationRate = this._calculateAutomationRate(aProcesses);

            return {
                totalProcesses: iTotalProcesses,
                completedProcesses: iCompletedProcesses,
                pendingProcesses: iPendingProcesses,
                avgProcessingTime: Math.round(fAvgProcessingTime),
                slaCompliance: Math.round(fSLACompliance),
                automationRate: Math.round(fAutomationRate)
            };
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

        _calculateProcessDistribution: function (aProcesses) {
            var oDistribution = {};
            
            aProcesses.forEach(function (oProcess) {
                var sKey = oProcess.processType + "_" + oProcess.department;
                if (!oDistribution[sKey]) {
                    oDistribution[sKey] = {
                        processType: oProcess.processType,
                        department: oProcess.department,
                        count: 0
                    };
                }
                oDistribution[sKey].count++;
            });
            
            return Object.values(oDistribution);
        },

        _loadMockData: function () {
            var oViewModel = this.getModel("view");
            
            // Set mock KPIs
            var oMockKPIs = {
                totalProcesses: 1247,
                completedProcesses: 1089,
                pendingProcesses: 158,
                avgProcessingTime: 185,
                slaCompliance: 92,
                automationRate: 78
            };
            oViewModel.setProperty("/dashboardData/kpis", oMockKPIs);
            
            // Set mock process distribution
            var aMockDistribution = [
                { processType: "PURCHASE_REQUISITION", department: "Finance", count: 345 },
                { processType: "LEAVE_APPROVAL", department: "HR", count: 289 },
                { processType: "SALES_ORDER", department: "Sales", count: 234 },
                { processType: "INVOICE_PROCESSING", department: "Finance", count: 198 },
                { processType: "EXPENSE_CLAIM", department: "Finance", count: 181 }
            ];
            oViewModel.setProperty("/dashboardData/processDistribution", aMockDistribution);
            
            console.log("Mock data loaded for demo purposes");
        },

        createContent: function() {
            // Create the root view
            return sap.ui.xmlview({
                id: "app",
                viewName: "processadvisor.view.App"
            });
        },

        getRouter: function () {
            return this.getRouter();
        }
    });
});
