sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/m/MessageBox"
], function (Controller, MessageToast, MessageBox) {
    "use strict";

    return Controller.extend("processadvisor.controller.Analytics", {

        onInit: function () {
            this.oRouter = this.getOwnerComponent().getRouter();
            this.oModel = this.getOwnerComponent().getModel();
            this.oViewModel = this.getOwnerComponent().getModel("view");
            
            // Initialize analytics data
            this._initializeAnalyticsData();
            
            // Load analytics
            this._loadAnalyticsData();
        },

        _initializeAnalyticsData: function () {
            this.oViewModel.setProperty("/analyticsFilters", {
                timeRange: "last_30_days",
                department: "",
                processType: ""
            });

            this.oViewModel.setProperty("/analyticsData", {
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
            });
        },

        _loadAnalyticsData: function () {
            this.oViewModel.setProperty("/busy", true);
            
            Promise.all([
                this._loadProcessAnalytics(),
                this._loadBottleneckAnalysis(),
                this._loadProcessDetails()
            ]).then(function () {
                this.oViewModel.setProperty("/busy", false);
                MessageToast.show("Analytics data loaded successfully");
            }.bind(this)).catch(function (oError) {
                this.oViewModel.setProperty("/busy", false);
                console.error("Error loading analytics:", oError);
                
                // Load mock data for demo
                this._loadMockAnalyticsData();
                MessageToast.show("Loaded demo analytics data");
            }.bind(this));
        },

        _loadProcessAnalytics: function () {
            return new Promise(function (resolve, reject) {
                this.oModel.read("/ProcessPerformanceKPIs", {
                    success: function (oData) {
                        this._processAnalyticsData(oData.results);
                        resolve(oData);
                    }.bind(this),
                    error: function (oError) {
                        reject(oError);
                    }
                });
            }.bind(this));
        },

        _loadBottleneckAnalysis: function () {
            return new Promise(function (resolve, reject) {
                // In a real implementation, this would call a specific analytics service
                // For now, we'll generate mock bottleneck data
                this._generateBottleneckData();
                resolve();
            }.bind(this));
        },

        _loadProcessDetails: function () {
            return new Promise(function (resolve, reject) {
                this.oModel.read("/ProcessLogs", {
                    success: function (oData) {
                        this._processDetailedAnalytics(oData.results);
                        resolve(oData);
                    }.bind(this),
                    error: function (oError) {
                        reject(oError);
                    }
                });
            }.bind(this));
        },

        _processAnalyticsData: function (aAnalytics) {
            var oSummary = {
                totalProcesses: aAnalytics.reduce((sum, item) => sum + item.totalProcesses, 0),
                avgCycleTime: 0,
                slaCompliance: 0,
                automationRate: 0,
                costSavings: 125000,
                errorRate: 0,
                improvementOpportunities: 8
            };

            if (aAnalytics.length > 0) {
                var fTotalTime = aAnalytics.reduce((sum, item) => sum + (item.avgProcessingTime || 0), 0);
                oSummary.avgCycleTime = Math.round((fTotalTime / aAnalytics.length) / 60 * 10) / 10; // Convert to hours

                var fTotalCompliance = aAnalytics.reduce((sum, item) => sum + 95, 0); // Mock SLA compliance
                oSummary.slaCompliance = Math.round(fTotalCompliance / aAnalytics.length);

                oSummary.automationRate = 78; // Mock automation rate
                oSummary.errorRate = 2.3; // Mock error rate
            }

            this.oViewModel.setProperty("/analyticsData/summary", oSummary);
        },

        _generateBottleneckData: function () {
            var aBottlenecks = [
                {
                    step: "Manager Approval",
                    avgDelay: 145,
                    frequency: 23,
                    impact: "High"
                },
                {
                    step: "Document Review",
                    avgDelay: 89,
                    frequency: 18,
                    impact: "Medium"
                },
                {
                    step: "System Validation",
                    avgDelay: 67,
                    frequency: 15,
                    impact: "Medium"
                },
                {
                    step: "Data Entry",
                    avgDelay: 45,
                    frequency: 12,
                    impact: "Low"
                }
            ];

            this.oViewModel.setProperty("/analyticsData/bottlenecks", aBottlenecks);
        },

        _processDetailedAnalytics: function (aProcesses) {
            // Group processes by type and department
            var oGrouped = {};
            
            aProcesses.forEach(function (oProcess) {
                var sKey = oProcess.processType + "_" + oProcess.department;
                if (!oGrouped[sKey]) {
                    oGrouped[sKey] = {
                        processType: oProcess.processType,
                        department: oProcess.department,
                        processes: []
                    };
                }
                oGrouped[sKey].processes.push(oProcess);
            });

            // Calculate analytics for each group
            var aDetails = Object.keys(oGrouped).map(function (sKey) {
                var oGroup = oGrouped[sKey];
                var aProcs = oGroup.processes;
                
                var fAvgTime = aProcs.reduce((sum, p) => sum + (p.processingTimeMinutes || 0), 0) / aProcs.length;
                var iCompleted = aProcs.filter(p => p.status === "COMPLETED").length;
                var fSLACompliance = (iCompleted / aProcs.length) * 100;
                var fErrorRate = aProcs.reduce((sum, p) => sum + (p.errorCount || 0), 0) / aProcs.length;
                
                return {
                    processType: oGroup.processType,
                    department: oGroup.department,
                    volume: aProcs.length,
                    avgCycleTime: Math.round(fAvgTime / 60 * 10) / 10, // Convert to hours
                    slaCompliance: Math.round(fSLACompliance),
                    errorRate: Math.round(fErrorRate * 100) / 100,
                    costPerProcess: Math.round(fAvgTime * 0.5), // Mock cost calculation
                    trend: Math.random() > 0.5 ? "up" : Math.random() > 0.5 ? "down" : "stable"
                };
            });

            this.oViewModel.setProperty("/analyticsData/processDetails", aDetails);
        },

        _loadMockAnalyticsData: function () {
            // Load comprehensive mock data for demo
            var oMockData = {
                summary: {
                    totalProcesses: 1247,
                    avgCycleTime: 4.2,
                    slaCompliance: 92,
                    automationRate: 78,
                    costSavings: 125000,
                    errorRate: 2.3,
                    improvementOpportunities: 8
                },
                bottlenecks: [
                    { step: "Manager Approval", avgDelay: 145, frequency: 23, impact: "High" },
                    { step: "Document Review", avgDelay: 89, frequency: 18, impact: "Medium" },
                    { step: "System Validation", avgDelay: 67, frequency: 15, impact: "Medium" },
                    { step: "Data Entry", avgDelay: 45, frequency: 12, impact: "Low" }
                ],
                aiInsights: [],
                processDetails: [
                    { processType: "PURCHASE_REQUISITION", department: "Finance", volume: 245, avgCycleTime: 3.8, slaCompliance: 94, errorRate: 1.2, costPerProcess: 85, trend: "up" },
                    { processType: "LEAVE_APPROVAL", department: "HR", volume: 189, avgCycleTime: 1.2, slaCompliance: 98, errorRate: 0.5, costPerProcess: 25, trend: "stable" },
                    { processType: "SALES_ORDER", department: "Sales", volume: 156, avgCycleTime: 6.5, slaCompliance: 87, errorRate: 3.1, costPerProcess: 145, trend: "down" },
                    { processType: "INVOICE_PROCESSING", department: "Finance", volume: 134, avgCycleTime: 5.2, slaCompliance: 91, errorRate: 2.8, costPerProcess: 120, trend: "up" },
                    { processType: "EXPENSE_CLAIM", department: "Finance", volume: 98, avgCycleTime: 2.1, slaCompliance: 96, errorRate: 1.1, costPerProcess: 45, trend: "stable" }
                ]
            };

            this.oViewModel.setProperty("/analyticsData", oMockData);
        },

        onTimeRangeChange: function () {
            this._loadAnalyticsData();
        },

        onDepartmentChange: function () {
            this._loadAnalyticsData();
        },

        onProcessTypeChange: function () {
            this._loadAnalyticsData();
        },

        onGenerateAIInsights: function () {
            var that = this;
            
            this.oViewModel.setProperty("/busy", true);
            
            // Simulate AI processing
            setTimeout(function () {
                var aAIInsights = [
                    {
                        title: "Approval Bottleneck Detected",
                        insight: "Manager approval step shows 145-minute average delay across 23 processes. Implementing automated approval rules for amounts under $5,000 could reduce this by 60%.",
                        impact: "High",
                        confidence: 94,
                        category: "Process Optimization",
                        dataPoints: 156
                    },
                    {
                        title: "Automation Opportunity",
                        insight: "Document review process has high manual intervention rate. OCR and AI-powered document validation could automate 80% of routine reviews.",
                        impact: "Medium",
                        confidence: 87,
                        category: "Automation",
                        dataPoints: 89
                    },
                    {
                        title: "Performance Trend Analysis",
                        insight: "Sales order processing shows declining performance trend over last 30 days. Root cause analysis suggests system integration delays during peak hours.",
                        impact: "Medium",
                        confidence: 91,
                        category: "Performance",
                        dataPoints: 234
                    },
                    {
                        title: "Cost Optimization",
                        insight: "Invoice processing costs are 23% above industry benchmark. Implementing straight-through processing for standard invoices could save $45,000 annually.",
                        impact: "High",
                        confidence: 89,
                        category: "Cost Reduction",
                        dataPoints: 178
                    }
                ];

                that.oViewModel.setProperty("/analyticsData/aiInsights", aAIInsights);
                that.oViewModel.setProperty("/busy", false);
                MessageToast.show("AI insights generated successfully!");
            }, 3000);
        },

        onExportReport: function () {
            var that = this;
            
            MessageBox.show("Select report format:", {
                icon: MessageBox.Icon.QUESTION,
                title: "Export Analytics Report",
                actions: ["Executive Summary (PDF)", "Detailed Report (Excel)", "Charts (PowerPoint)", MessageBox.Action.CANCEL],
                onClose: function (sAction) {
                    if (sAction !== MessageBox.Action.CANCEL) {
                        that._exportReport(sAction);
                    }
                }
            });
        },

        _exportReport: function (sFormat) {
            var oFilters = this.oViewModel.getProperty("/analyticsFilters");
            var oAnalyticsData = this.oViewModel.getProperty("/analyticsData");
            
            var oExportData = {
                format: sFormat.toLowerCase().includes("pdf") ? "pdf" : 
                       sFormat.toLowerCase().includes("excel") ? "excel" : "pptx",
                timeRange: oFilters.timeRange,
                department: oFilters.department,
                processType: oFilters.processType,
                includeCharts: true,
                includeAIInsights: true,
                includeRecommendations: true,
                summary: oAnalyticsData.summary,
                insights: oAnalyticsData.aiInsights
            };

            this.oModel.callFunction("/exportAnalytics", {
                method: "POST",
                urlParameters: {
                    format: oExportData.format,
                    filters: JSON.stringify(oExportData)
                },
                success: function (oData) {
                    MessageToast.show("Analytics report exported successfully!");
                    if (oData && oData.downloadUrl) {
                        window.open(oData.downloadUrl, '_blank');
                    }
                },
                error: function (oError) {
                    console.error("Export error:", oError);
                    MessageToast.show("Export failed. Please try again.");
                }
            });
        },

        onDrillDown: function () {
            MessageToast.show("Drill-down functionality - Navigate to detailed process analysis");
        },

        onProcessDetailPress: function (oEvent) {
            var oBindingContext = oEvent.getSource().getBindingContext("view");
            var oProcessDetail = oBindingContext.getObject();
            
            MessageBox.information("Process Detail Analysis\n\n" +
                "Process Type: " + oProcessDetail.processType + "\n" +
                "Department: " + oProcessDetail.department + "\n" +
                "Volume: " + oProcessDetail.volume + " processes\n" +
                "Avg Cycle Time: " + oProcessDetail.avgCycleTime + " hours\n" +
                "SLA Compliance: " + oProcessDetail.slaCompliance + "%\n" +
                "Error Rate: " + oProcessDetail.errorRate + "%\n\n" +
                "Click 'AI Insights' to get detailed recommendations for this process type.");
        },

        onRefresh: function () {
            this._loadAnalyticsData();
        }

    });
});
