const cds = require('@sap/cds');

class AnalyticsService {
    constructor() {
        this.cacheTimeout = 300000; // 5 minutes
        this.cache = new Map();
    }

    async updateProcessAnalytics(processLog) {
        try {
            const { ProcessAnalytics } = cds.entities('processadvisor.db');
            
            // Calculate analytics for the completed process
            const analytics = await this.calculateProcessMetrics(processLog);
            
            // Save analytics to database
            await cds.run(INSERT.into(ProcessAnalytics).entries({
                processLog_ID: processLog.ID,
                analysisDate: new Date().toISOString().split('T')[0],
                analysisType: 'DAILY',
                avgProcessingTime: analytics.processingTime,
                avgWaitingTime: analytics.waitingTime,
                avgApprovalTime: analytics.approvalTime,
                totalProcesses: 1,
                completedProcesses: processLog.status === 'COMPLETED' ? 1 : 0,
                pendingProcesses: processLog.status === 'PENDING_APPROVAL' ? 1 : 0,
                failedProcesses: processLog.status === 'CANCELLED' ? 1 : 0,
                slaCompliance: analytics.slaCompliance,
                firstTimeRight: analytics.firstTimeRight,
                automationRate: analytics.automationRate,
                totalBusinessValue: processLog.businessValue || 0,
                costPerProcess: analytics.costPerProcess,
                trendData: JSON.stringify(analytics.trends),
                anomalies: JSON.stringify(analytics.anomalies)
            }));

            console.log(`Analytics updated for process ${processLog.processInstanceId}`);
        } catch (error) {
            console.error('Error updating process analytics:', error);
        }
    }

    async updateRecommendationMetrics(recommendation) {
        try {
            // Update recommendation implementation metrics
            console.log(`Updating metrics for implemented recommendation: ${recommendation.title}`);
            
            // Calculate ROI and impact metrics
            const metrics = await this.calculateRecommendationImpact(recommendation);
            
            // Update analytics tables with implementation data
            // This would typically update aggregated metrics tables
            
        } catch (error) {
            console.error('Error updating recommendation metrics:', error);
        }
    }

    async getProcessInsights({ processType, dateFrom, dateTo, department }) {
        try {
            const cacheKey = `insights_${processType}_${dateFrom}_${dateTo}_${department}`;
            
            // Check cache first
            if (this.cache.has(cacheKey)) {
                const cached = this.cache.get(cacheKey);
                if (Date.now() - cached.timestamp < this.cacheTimeout) {
                    return cached.data;
                }
            }

            const { ProcessLogs, Recommendations } = cds.entities('processadvisor.db');
            
            // Build query filters
            let whereClause = {};
            if (processType) whereClause.processType = processType;
            if (department) whereClause.department = department;
            if (dateFrom && dateTo) {
                whereClause.startedAt = { between: dateFrom, dateTo };
            }

            // Fetch process data
            const processes = await cds.run(
                SELECT.from(ProcessLogs).where(whereClause)
            );

            // Calculate insights
            const insights = await this.calculateInsights(processes);
            
            // Generate recommendations based on insights
            const recommendations = await this.generateInsightRecommendations(insights);
            
            // Calculate KPIs
            const kpis = this.calculateKPIs(processes);

            const result = {
                insights: JSON.stringify(insights),
                recommendations,
                kpis
            };

            // Cache the result
            this.cache.set(cacheKey, {
                data: result,
                timestamp: Date.now()
            });

            return result;
        } catch (error) {
            console.error('Error getting process insights:', error);
            throw error;
        }
    }

    async getDashboardData({ userId, dashboardType, filters }) {
        try {
            const { ProcessLogs, Recommendations, ProcessAnalytics } = cds.entities('processadvisor.db');
            
            const widgets = [];
            
            // Process Overview Widget
            const processOverview = await this.getProcessOverviewData(filters);
            widgets.push({
                id: 'process-overview',
                type: 'KPI_TILES',
                title: 'Process Overview',
                data: JSON.stringify(processOverview),
                config: JSON.stringify({
                    layout: 'tiles',
                    refreshInterval: 300
                })
            });

            // Performance Trends Widget
            const performanceTrends = await this.getPerformanceTrendsData(filters);
            widgets.push({
                id: 'performance-trends',
                type: 'LINE_CHART',
                title: 'Performance Trends',
                data: JSON.stringify(performanceTrends),
                config: JSON.stringify({
                    xAxis: 'date',
                    yAxis: 'avgProcessingTime',
                    showTrendLine: true
                })
            });

            // Recommendations Widget
            const recommendationsData = await this.getRecommendationsData(filters);
            widgets.push({
                id: 'recommendations',
                type: 'LIST',
                title: 'Top Recommendations',
                data: JSON.stringify(recommendationsData),
                config: JSON.stringify({
                    maxItems: 5,
                    sortBy: 'priority'
                })
            });

            // Process Distribution Widget
            const processDistribution = await this.getProcessDistributionData(filters);
            widgets.push({
                id: 'process-distribution',
                type: 'DONUT_CHART',
                title: 'Process Distribution',
                data: JSON.stringify(processDistribution),
                config: JSON.stringify({
                    groupBy: 'processType',
                    showPercentages: true
                })
            });

            // Bottlenecks Widget
            const bottlenecks = await this.getBottlenecksData(filters);
            widgets.push({
                id: 'bottlenecks',
                type: 'BAR_CHART',
                title: 'Process Bottlenecks',
                data: JSON.stringify(bottlenecks),
                config: JSON.stringify({
                    orientation: 'horizontal',
                    colorScheme: 'semantic'
                })
            });

            return {
                widgets,
                metadata: {
                    lastUpdated: new Date(),
                    refreshInterval: 300
                }
            };
        } catch (error) {
            console.error('Error getting dashboard data:', error);
            throw error;
        }
    }

    async exportAnalytics({ format, filters }) {
        try {
            // Generate export file based on format
            const data = await this.getExportData(filters);
            
            // Create temporary file URL (in real implementation, this would be a file service)
            const exportUrl = `/api/exports/${Date.now()}.${format}`;
            const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

            return {
                downloadUrl: exportUrl,
                expiresAt
            };
        } catch (error) {
            console.error('Error exporting analytics:', error);
            throw error;
        }
    }

    // Helper Methods
    async calculateProcessMetrics(processLog) {
        const metrics = {
            processingTime: processLog.processingTimeMinutes || 0,
            waitingTime: processLog.waitingTimeMinutes || 0,
            approvalTime: processLog.approvalTimeMinutes || 0,
            slaCompliance: this.calculateSLACompliance(processLog),
            firstTimeRight: processLog.errorCount === 0 ? 100 : 0,
            automationRate: this.calculateAutomationRate(processLog),
            costPerProcess: this.calculateCostPerProcess(processLog),
            trends: await this.calculateTrends(processLog),
            anomalies: this.detectAnomalies(processLog)
        };

        return metrics;
    }

    calculateSLACompliance(processLog) {
        if (!processLog.processTemplate || !processLog.processingTimeMinutes) {
            return 100;
        }
        
        // Assuming SLA is stored in hours, convert to minutes
        const slaMinutes = (processLog.processTemplate.slaHours || 24) * 60;
        const actualMinutes = processLog.processingTimeMinutes;
        
        if (actualMinutes <= slaMinutes) {
            return 100;
        } else {
            return Math.max(0, 100 - ((actualMinutes - slaMinutes) / slaMinutes * 100));
        }
    }

    calculateAutomationRate(processLog) {
        const totalSteps = processLog.totalSteps || 1;
        const manualSteps = processLog.manualInterventions || 0;
        const automatedSteps = totalSteps - manualSteps;
        
        return (automatedSteps / totalSteps) * 100;
    }

    calculateCostPerProcess(processLog) {
        // Simple cost calculation based on processing time
        const hourlyRate = 50; // Average hourly rate
        const hours = (processLog.processingTimeMinutes || 0) / 60;
        return hours * hourlyRate;
    }

    async calculateTrends(processLog) {
        // Calculate trends for similar processes
        return {
            processingTime: 'stable',
            errorRate: 'decreasing',
            automationRate: 'increasing'
        };
    }

    detectAnomalies(processLog) {
        const anomalies = [];
        
        // Detect unusual processing times
        if (processLog.processingTimeMinutes > 480) { // 8 hours
            anomalies.push({
                type: 'LONG_PROCESSING_TIME',
                severity: 'HIGH',
                description: 'Process took unusually long to complete'
            });
        }
        
        // Detect high error rates
        if (processLog.errorCount > 5) {
            anomalies.push({
                type: 'HIGH_ERROR_COUNT',
                severity: 'MEDIUM',
                description: 'Process encountered multiple errors'
            });
        }
        
        return anomalies;
    }

    async calculateInsights(processes) {
        const insights = {
            totalProcesses: processes.length,
            avgProcessingTime: this.average(processes.map(p => p.processingTimeMinutes)),
            completionRate: (processes.filter(p => p.status === 'COMPLETED').length / processes.length) * 100,
            commonBottlenecks: this.identifyCommonBottlenecks(processes),
            automationOpportunities: this.identifyAutomationOpportunities(processes),
            performanceTrends: this.calculatePerformanceTrends(processes)
        };
        
        return insights;
    }

    async generateInsightRecommendations(insights) {
        const recommendations = [];
        
        if (insights.avgProcessingTime > 240) { // 4 hours
            recommendations.push({
                title: "Reduce Average Processing Time",
                description: `Current average processing time is ${insights.avgProcessingTime} minutes. Consider process optimization.`,
                priority: "HIGH",
                confidence: 0.85
            });
        }
        
        if (insights.completionRate < 80) {
            recommendations.push({
                title: "Improve Process Completion Rate",
                description: `Only ${insights.completionRate}% of processes complete successfully. Review failure points.`,
                priority: "CRITICAL",
                confidence: 0.9
            });
        }
        
        return recommendations;
    }

    calculateKPIs(processes) {
        return {
            avgProcessingTime: this.average(processes.map(p => p.processingTimeMinutes)),
            slaCompliance: this.average(processes.map(p => this.calculateSLACompliance(p))),
            automationOpportunities: processes.filter(p => p.manualInterventions > 0).length
        };
    }

    // Utility methods
    average(numbers) {
        if (numbers.length === 0) return 0;
        return numbers.reduce((sum, num) => sum + (num || 0), 0) / numbers.length;
    }

    identifyCommonBottlenecks(processes) {
        // Analyze processes to find common bottlenecks
        return ['Approval delays', 'Manual data entry', 'System integration issues'];
    }

    identifyAutomationOpportunities(processes) {
        // Find automation opportunities
        return processes.filter(p => p.manualInterventions > 2);
    }

    calculatePerformanceTrends(processes) {
        // Calculate performance trends over time
        return {
            trend: 'improving',
            changePercent: 5.2
        };
    }

    async getProcessOverviewData(filters) {
        // Mock data for process overview
        return {
            totalProcesses: 1250,
            completedProcesses: 1100,
            pendingProcesses: 120,
            failedProcesses: 30,
            avgProcessingTime: 185,
            slaCompliance: 92.5
        };
    }

    async getPerformanceTrendsData(filters) {
        // Mock data for performance trends
        return [
            { date: '2024-01-01', avgProcessingTime: 200 },
            { date: '2024-01-02', avgProcessingTime: 195 },
            { date: '2024-01-03', avgProcessingTime: 185 },
            { date: '2024-01-04', avgProcessingTime: 180 },
            { date: '2024-01-05', avgProcessingTime: 175 }
        ];
    }

    async getRecommendationsData(filters) {
        // Mock data for recommendations
        return [
            { title: 'Automate approval workflow', priority: 'HIGH', confidence: 0.95 },
            { title: 'Implement mobile interface', priority: 'MEDIUM', confidence: 0.85 },
            { title: 'Optimize data validation', priority: 'LOW', confidence: 0.75 }
        ];
    }

    async getProcessDistributionData(filters) {
        // Mock data for process distribution
        return [
            { processType: 'PURCHASE_REQUISITION', count: 450 },
            { processType: 'LEAVE_APPROVAL', count: 320 },
            { processType: 'SALES_ORDER', count: 280 },
            { processType: 'INVOICE_PROCESSING', count: 200 }
        ];
    }

    async getBottlenecksData(filters) {
        // Mock data for bottlenecks
        return [
            { step: 'Manager Approval', avgTime: 120, count: 85 },
            { step: 'Document Review', avgTime: 95, count: 72 },
            { step: 'System Validation', avgTime: 65, count: 58 }
        ];
    }

    async getExportData(filters) {
        // Generate export data based on filters
        return {
            summary: 'Analytics export data',
            timestamp: new Date(),
            filters: filters
        };
    }

    async calculateRecommendationImpact(recommendation) {
        // Calculate the impact of implemented recommendations
        return {
            timeSaved: 30, // minutes
            costSaved: 500, // dollars
            errorReduction: 15 // percentage
        };
    }
}

module.exports = AnalyticsService;
