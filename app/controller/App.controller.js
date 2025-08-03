sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/m/MessageBox"
], function (Controller, MessageToast, MessageBox) {
    "use strict";

    return Controller.extend("processadvisor.controller.App", {

        onInit: function () {
            this.oRouter = this.getOwnerComponent().getRouter();
            this.oModel = this.getOwnerComponent().getModel();
            this.oViewModel = this.getOwnerComponent().getModel("view");
            
            // Navigate to dashboard by default
            this.oRouter.navTo("dashboard");
        },

        onNavigationChange: function (oEvent) {
            var sSelectedKey = oEvent.getParameter("item").getKey();
            this.oViewModel.setProperty("/navigation/selectedKey", sSelectedKey);
            this.oRouter.navTo(sSelectedKey);
        },

        onAIQueryPress: function () {
            this.oViewModel.setProperty("/queryPanel/visible", true);
            this.oViewModel.setProperty("/queryPanel/queryText", "");
            this.oViewModel.setProperty("/queryPanel/results", null);
            this.oViewModel.setProperty("/queryPanel/processing", false);
        },

        onAIQueryDialogClose: function () {
            this.oViewModel.setProperty("/queryPanel/visible", false);
        },

        onAnalyzeQuery: function () {
            var sQueryText = this.oViewModel.getProperty("/queryPanel/queryText");
            
            if (!sQueryText || sQueryText.length < 10) {
                MessageToast.show("Please enter a more detailed query (at least 10 characters)");
                return;
            }

            this.oViewModel.setProperty("/queryPanel/processing", true);
            this.oViewModel.setProperty("/queryPanel/results", null);

            // Call AI service
            this._callAIService(sQueryText);
        },

        _callAIService: function (sQueryText) {
            var that = this;
            
            // Simulate AI processing delay
            setTimeout(function () {
                // Call the backend AI service
                that.oModel.callFunction("/generateAIRecommendations", {
                    method: "POST",
                    urlParameters: {
                        queryText: sQueryText,
                        processType: "GENERAL",
                        context: JSON.stringify({
                            department: that.oViewModel.getProperty("/currentUser/department"),
                            role: that.oViewModel.getProperty("/currentUser/role")
                        })
                    },
                    success: function (oData) {
                        that._handleAIResponse(oData);
                    },
                    error: function (oError) {
                        that._handleAIError(oError);
                    }
                });
            }, 2000); // 2 second delay for demo
        },

        _handleAIResponse: function (oData) {
            this.oViewModel.setProperty("/queryPanel/processing", false);
            
            if (oData && oData.recommendations) {
                this.oViewModel.setProperty("/queryPanel/results", oData);
                MessageToast.show("AI analysis completed successfully!");
            } else {
                // Fallback with mock data for demo
                this._generateMockRecommendations();
            }
        },

        _generateMockRecommendations: function () {
            var aMockRecommendations = [
                {
                    title: "Automate Approval Workflows",
                    description: "Implement automated approval routing based on amount thresholds and department rules to reduce manual intervention by 60%.",
                    category: "AUTOMATION",
                    priority: "HIGH",
                    confidence: 92,
                    estimatedSavings: 25000,
                    expectedROI: 35,
                    estimatedEffort: "Medium",
                    implementationSteps: [
                        "Configure approval matrix in SAP Build Process Automation",
                        "Set up automated routing rules",
                        "Test with pilot group",
                        "Deploy to production",
                        "Monitor and optimize"
                    ]
                },
                {
                    title: "Implement Mobile Approvals",
                    description: "Enable mobile approval capabilities using SAP Fiori mobile apps to reduce approval delays by 40%.",
                    category: "MOBILE_ENABLEMENT",
                    priority: "MEDIUM",
                    confidence: 85,
                    estimatedSavings: 15000,
                    expectedROI: 25,
                    estimatedEffort: "Low",
                    implementationSteps: [
                        "Deploy SAP Fiori mobile apps",
                        "Configure push notifications",
                        "Train users on mobile workflows",
                        "Monitor adoption rates"
                    ]
                },
                {
                    title: "Optimize Data Validation",
                    description: "Implement intelligent data validation using AI to reduce errors and rework by 50%.",
                    category: "PERFORMANCE",
                    priority: "MEDIUM",
                    confidence: 78,
                    estimatedSavings: 12000,
                    expectedROI: 20,
                    estimatedEffort: "High",
                    implementationSteps: [
                        "Analyze current validation rules",
                        "Implement AI-powered validation",
                        "Create error prevention mechanisms",
                        "Deploy and monitor"
                    ]
                }
            ];

            this.oViewModel.setProperty("/queryPanel/results", {
                recommendations: aMockRecommendations,
                analysisMetadata: {
                    modelUsed: "GPT-4 Process Analyzer",
                    processingTime: 2.3,
                    dataPoints: 1250
                }
            });

            this.oViewModel.setProperty("/queryPanel/processing", false);
            MessageToast.show("AI analysis completed with mock data!");
        },

        _handleAIError: function (oError) {
            this.oViewModel.setProperty("/queryPanel/processing", false);
            console.error("AI Service Error:", oError);
            
            // Show error message and fallback to mock data
            MessageBox.warning("AI service is temporarily unavailable. Showing sample recommendations.", {
                onClose: function () {
                    this._generateMockRecommendations();
                }.bind(this)
            });
        },

        onImplementRecommendations: function () {
            var aRecommendations = this.oViewModel.getProperty("/queryPanel/results/recommendations");
            
            if (!aRecommendations || aRecommendations.length === 0) {
                MessageToast.show("No recommendations to implement");
                return;
            }

            // Save recommendations to backend
            this._saveRecommendations(aRecommendations);
        },

        _saveRecommendations: function (aRecommendations) {
            var that = this;
            var iSavedCount = 0;
            var iTotalCount = aRecommendations.length;

            aRecommendations.forEach(function (oRecommendation) {
                var oNewRecommendation = {
                    title: oRecommendation.title,
                    description: oRecommendation.description,
                    category: oRecommendation.category,
                    priority: oRecommendation.priority,
                    confidenceScore: oRecommendation.confidence / 100,
                    estimatedSavings: oRecommendation.estimatedSavings,
                    expectedROI: oRecommendation.expectedROI,
                    estimatedEffort: oRecommendation.estimatedEffort,
                    implementationSteps: JSON.stringify(oRecommendation.implementationSteps),
                    aiModel: "AI Process Analyzer",
                    status: "ACTIVE"
                };

                that.oModel.create("/Recommendations", oNewRecommendation, {
                    success: function () {
                        iSavedCount++;
                        if (iSavedCount === iTotalCount) {
                            MessageToast.show("All recommendations saved successfully!");
                            that.onAIQueryDialogClose();
                            // Navigate to recommendations view
                            that.oRouter.navTo("recommendations");
                        }
                    },
                    error: function (oError) {
                        console.error("Error saving recommendation:", oError);
                        MessageToast.show("Error saving some recommendations");
                    }
                });
            });
        },

        onRecommendationPress: function (oEvent) {
            var oBindingContext = oEvent.getSource().getBindingContext("view");
            var oRecommendation = oBindingContext.getObject();
            
            this.oViewModel.setProperty("/recommendations/selectedItem", oRecommendation);
            this.oViewModel.setProperty("/recommendations/visible", true);
        },

        onRecommendationDialogClose: function () {
            this.oViewModel.setProperty("/recommendations/visible", false);
            this.oViewModel.setProperty("/recommendations/selectedItem", null);
        },

        onMarkImplemented: function () {
            var oRecommendation = this.oViewModel.getProperty("/recommendations/selectedItem");
            
            if (!oRecommendation || !oRecommendation.ID) {
                MessageToast.show("No recommendation selected");
                return;
            }

            // Call backend to mark as implemented
            this.oModel.callFunction("/Recommendations(" + oRecommendation.ID + ")/markAsImplemented", {
                method: "POST",
                success: function () {
                    MessageToast.show("Recommendation marked as implemented!");
                    this.onRecommendationDialogClose();
                    // Refresh data
                    this._refreshRecommendations();
                }.bind(this),
                error: function (oError) {
                    console.error("Error marking recommendation as implemented:", oError);
                    MessageToast.show("Error updating recommendation status");
                }
            });
        },

        onProvideFeedback: function () {
            var that = this;
            var oRecommendation = this.oViewModel.getProperty("/recommendations/selectedItem");
            
            if (!oRecommendation) {
                MessageToast.show("No recommendation selected");
                return;
            }

            MessageBox.show("Was this recommendation helpful?", {
                icon: MessageBox.Icon.QUESTION,
                title: "Feedback",
                actions: [MessageBox.Action.YES, MessageBox.Action.NO, MessageBox.Action.CANCEL],
                onClose: function (oAction) {
                    if (oAction === MessageBox.Action.YES || oAction === MessageBox.Action.NO) {
                        var sFeedback = oAction === MessageBox.Action.YES ? "Helpful" : "Not Helpful";
                        that._submitFeedback(oRecommendation.ID, sFeedback);
                    }
                }
            });
        },

        _submitFeedback: function (sRecommendationId, sFeedback) {
            this.oModel.callFunction("/Recommendations(" + sRecommendationId + ")/provideFeedback", {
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
        },

        _refreshRecommendations: function () {
            // Refresh recommendations data
            this.oModel.refresh();
        },

        onHelpPress: function () {
            MessageBox.information("SAP Process Advisor Help\n\nThis application helps you analyze and optimize your business processes using AI-powered insights.\n\nFeatures:\n• AI-powered process analysis\n• Intelligent recommendations\n• Real-time analytics\n• Mobile-friendly interface");
        },

        onSettingsPress: function () {
            MessageToast.show("Settings functionality coming soon!");
        },

        onUserMenuPress: function () {
            MessageToast.show("User menu functionality coming soon!");
        }

    });
});
