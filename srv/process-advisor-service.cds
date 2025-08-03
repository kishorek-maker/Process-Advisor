using { processadvisor.db as db } from '../db/schema';

namespace processadvisor.srv;

// Main Process Advisor Service
@path: '/process-advisor'
service ProcessAdvisorService {
    
    // Core Entities with OData Annotations
    @cds.redirection.target
    entity ProcessLogs as projection on db.ProcessLogs {
        *,
        assignedTo.firstName || ' ' || assignedTo.lastName as assignedToName : String,
        case
            when status = 'COMPLETED' then 3
            when status = 'IN_PROGRESS' then 2
            when status = 'PENDING_APPROVAL' then 1
            else 0
        end as statusPriority : Integer
    } actions {
        action completeProcess() returns ProcessLogs;
        action cancelProcess(reason: String) returns ProcessLogs;
        action generateRecommendations() returns array of Recommendations;
    };

    @readonly
    entity ProcessAnalytics as projection on db.ProcessAnalytics {
        *,
        case 
            when slaCompliance >= 95 then 'Excellent'
            when slaCompliance >= 80 then 'Good'
            when slaCompliance >= 60 then 'Fair'
            else 'Poor'
        end as performanceRating : String
    };

    @cds.redirection.target
    entity Recommendations as projection on db.Recommendations {
        *,
        processLog.processType as processType : String,
        processLog.department as department : String,
        case priority
            when 'CRITICAL' then 4
            when 'HIGH' then 3
            when 'MEDIUM' then 2
            else 1
        end as priorityOrder : Integer
    } actions {
        action markAsViewed() returns Recommendations;
        action markAsImplemented() returns Recommendations;
        action provideFeedback(feedback: String, comments: String) returns Recommendations;
    };

    entity RecommendationActions as projection on db.RecommendationActions {
        *
    } actions {
        action markCompleted() returns RecommendationActions;
    };

    entity ProcessQueries as projection on db.ProcessQueries {
        *,
        user.firstName || ' ' || user.lastName as userName : String
    } actions {
        action processQuery() returns ProcessQueries;
        action getRecommendations() returns array of Recommendations;
    };

    @readonly
    entity BusinessProcessTemplates as projection on db.BusinessProcessTemplates {
        *
    };

    entity Users as projection on db.Users {
        *
    } excluding { preferences };

    @readonly
    entity DashboardConfigs as projection on db.DashboardConfigs {
        *
    };

    // Analytics Views
    @readonly
    view ProcessPerformanceKPIs as select from db.ProcessLogs {
        key processType,
        key department,
        count(*) as totalProcesses : Integer,
        count(case when status = 'COMPLETED' then 1 end) as completedProcesses : Integer,
        count(case when status = 'PENDING_APPROVAL' then 1 end) as pendingProcesses : Integer,
        avg(processingTimeMinutes) as avgProcessingTime : Decimal(10,2),
        avg(waitingTimeMinutes) as avgWaitingTime : Decimal(10,2),
        sum(manualInterventions) as totalManualInterventions : Integer
    } group by processType, department;

    @readonly
    view RecommendationSummary as select from db.Recommendations {
        key category,
        key priority,
        count(*) as totalRecommendations : Integer,
        count(case when isImplemented = true then 1 end) as implementedCount : Integer,
        avg(confidenceScore) as avgConfidenceScore : Decimal(3,2),
        sum(estimatedSavings) as totalEstimatedSavings : Decimal(15,2)
    } group by category, priority;

    // Function Imports for Advanced Operations
    function getProcessInsights(
        processType: String,
        dateFrom: Date,
        dateTo: Date,
        department: String
    ) returns {
        insights: LargeString;
        recommendations: array of {
            title: String;
            description: String;
            priority: String;
            confidence: Decimal(3,2);
        };
        kpis: {
            avgProcessingTime: Decimal(10,2);
            slaCompliance: Decimal(5,2);
            automationOpportunities: Integer;
        };
    };

    function generateAIRecommendations(
        queryText: String,
        processType: String,
        context: LargeString
    ) returns {
        recommendations: array of {
            title: String;
            description: String;
            category: String;
            priority: String;
            confidence: Decimal(3,2);
            implementationSteps: array of String;
        };
        analysisMetadata: {
            modelUsed: String;
            processingTime: Integer;
            dataPoints: Integer;
        };
    };

    function getDashboardData(
        userId: String,
        dashboardType: String,
        filters: LargeString
    ) returns {
        widgets: array of {
            id: String;
            type: String;
            title: String;
            data: LargeString;
            config: LargeString;
        };
        metadata: {
            lastUpdated: Timestamp;
            refreshInterval: Integer;
        };
    };

    // Actions for Bulk Operations
    action bulkProcessRecommendations(
        recommendationIds: array of String,
        action: String
    ) returns {
        processed: Integer;
        failed: Integer;
        errors: array of String;
    };

    action exportAnalytics(
        format: String,
        filters: LargeString
    ) returns {
        downloadUrl: String;
        expiresAt: Timestamp;
    };
}
