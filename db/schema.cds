namespace processadvisor.db;

using { cuid, managed } from '@sap/cds/common';

// Core Business Process Types
type ProcessType : String enum {
    PURCHASE_REQUISITION = 'PURCHASE_REQUISITION';
    LEAVE_APPROVAL = 'LEAVE_APPROVAL';
    SALES_ORDER = 'SALES_ORDER';
    INVOICE_PROCESSING = 'INVOICE_PROCESSING';
    EXPENSE_CLAIM = 'EXPENSE_CLAIM';
    TRAVEL_REQUEST = 'TRAVEL_REQUEST';
    BUDGET_APPROVAL = 'BUDGET_APPROVAL';
    VENDOR_ONBOARDING = 'VENDOR_ONBOARDING';
    CUSTOM = 'CUSTOM';
}

// Process Status Types
type ProcessStatus : String enum {
    INITIATED = 'INITIATED';
    IN_PROGRESS = 'IN_PROGRESS';
    PENDING_APPROVAL = 'PENDING_APPROVAL';
    APPROVED = 'APPROVED';
    REJECTED = 'REJECTED';
    COMPLETED = 'COMPLETED';
    CANCELLED = 'CANCELLED';
    ON_HOLD = 'ON_HOLD';
}

// Recommendation Priority Levels
type RecommendationPriority : String enum {
    CRITICAL = 'CRITICAL';
    HIGH = 'HIGH';
    MEDIUM = 'MEDIUM';
    LOW = 'LOW';
}

// Recommendation Categories
type RecommendationCategory : String enum {
    AUTOMATION = 'AUTOMATION';
    UI_IMPROVEMENT = 'UI_IMPROVEMENT';
    APPROVAL_OPTIMIZATION = 'APPROVAL_OPTIMIZATION';
    PROCESS_SIMPLIFICATION = 'PROCESS_SIMPLIFICATION';
    MOBILE_ENABLEMENT = 'MOBILE_ENABLEMENT';
    INTEGRATION = 'INTEGRATION';
    PERFORMANCE = 'PERFORMANCE';
    COMPLIANCE = 'COMPLIANCE';
}

// User Roles
type UserRole : String enum {
    ADMIN = 'ADMIN';
    PROCESS_ANALYST = 'PROCESS_ANALYST';
    BUSINESS_USER = 'BUSINESS_USER';
    CONSULTANT = 'CONSULTANT';
    VIEWER = 'VIEWER';
}

// Users Entity
entity Users : cuid, managed {
    email           : String(255) @mandatory;
    firstName       : String(100) @mandatory;
    lastName        : String(100) @mandatory;
    role            : UserRole @mandatory;
    department      : String(100);
    isActive        : Boolean default true;
    lastLoginAt     : Timestamp;
    preferences     : LargeString; // JSON string for user preferences
    
    // Navigation
    queries         : Composition of many ProcessQueries on queries.user = $self;
}

// Business Process Templates
entity BusinessProcessTemplates : cuid, managed {
    name            : String(200) @mandatory;
    processType     : ProcessType @mandatory;
    description     : LargeString;
    version         : String(20) default '1.0';
    isActive        : Boolean default true;
    
    // Process Definition
    steps           : LargeString; // JSON array of process steps
    approvalLevels  : Integer default 1;
    slaHours        : Integer; // Service Level Agreement in hours
    
    // Metadata
    industry        : String(100);
    complexity      : String(20); // Simple, Medium, Complex
    estimatedDuration : Integer; // in minutes
    
    // Navigation
    processLogs     : Composition of many ProcessLogs on processLogs.processTemplate = $self;
}

// Process Execution Logs - Core entity for storing process data
entity ProcessLogs : cuid, managed {
    processInstanceId : String(100) @mandatory;
    processTemplate   : Association to BusinessProcessTemplates;
    processType       : ProcessType @mandatory;
    status            : ProcessStatus @mandatory;

    // Process Execution Details
    startedAt         : Timestamp @mandatory;
    completedAt       : Timestamp;
    currentStep       : String(200);
    totalSteps        : Integer;
    completedSteps    : Integer;

    // Performance Metrics
    processingTimeMinutes : Integer;
    waitingTimeMinutes    : Integer;
    approvalTimeMinutes   : Integer;
    manualInterventions   : Integer default 0;

    // Business Context
    businessValue     : Decimal(15,2);
    priority          : String(20);
    department        : String(100);
    region            : String(100);

    // Process Data (JSON)
    processData       : LargeString; // JSON containing process-specific data
    stepHistory       : LargeString; // JSON array of step execution history

    // Error and Issue Tracking
    errorCount        : Integer default 0;
    lastError         : LargeString;

    // User Context
    assignedTo        : Association to Users;

    // Navigation
    recommendations   : Composition of many Recommendations on recommendations.processLog = $self;
    analytics         : Composition of many ProcessAnalytics on analytics.processLog = $self;
}

// User Queries for Process Analysis
entity ProcessQueries : cuid, managed {
    user              : Association to Users @mandatory;
    queryText         : LargeString @mandatory;
    processType       : ProcessType;

    // Query Context
    department        : String(100);
    dateRange         : String(50); // e.g., "last_30_days", "last_quarter"
    filters           : LargeString; // JSON object with additional filters

    // Processing Status
    status            : String(20) default 'PENDING'; // PENDING, PROCESSING, COMPLETED, FAILED
    processingStartedAt : Timestamp;
    processingCompletedAt : Timestamp;

    // Results
    analysisResults   : LargeString; // JSON with analysis results
    recommendationCount : Integer default 0;

    // Navigation
    recommendations   : Composition of many Recommendations on recommendations.query = $self;
}

// AI-Generated Recommendations
entity Recommendations : cuid, managed {
    processLog        : Association to ProcessLogs;
    query             : Association to ProcessQueries;

    // Recommendation Details
    title             : String(200) @mandatory;
    description       : LargeString @mandatory;
    category          : RecommendationCategory @mandatory;
    priority          : RecommendationPriority @mandatory;

    // AI Analysis
    confidenceScore   : Decimal(3,2); // 0.00 to 1.00
    aiModel           : String(100); // Hugging Face model used
    analysisData      : LargeString; // JSON with detailed AI analysis

    // Implementation Details
    estimatedEffort   : String(50); // Low, Medium, High
    estimatedSavings  : Decimal(15,2); // Estimated cost/time savings
    implementationSteps : LargeString; // JSON array of step-by-step instructions

    // Business Impact
    impactArea        : String(100); // e.g., "Time Reduction", "Cost Savings"
    expectedROI       : Decimal(5,2); // Expected Return on Investment %
    riskLevel         : String(20); // Low, Medium, High

    // User Interaction
    isViewed          : Boolean default false;
    isImplemented     : Boolean default false;
    userFeedback      : String(20); // Helpful, Not Helpful, Implemented
    feedbackComments  : LargeString;

    // Status Tracking
    status            : String(20) default 'ACTIVE'; // ACTIVE, ARCHIVED, DISMISSED
    implementedAt     : Timestamp;
    implementedBy     : Association to Users;

    // Navigation
    actionItems       : Composition of many RecommendationActions on actionItems.recommendation = $self;
}

// Detailed Action Items for Recommendations
entity RecommendationActions : cuid, managed {
    recommendation    : Association to Recommendations @mandatory;

    // Action Details
    stepNumber        : Integer @mandatory;
    title             : String(200) @mandatory;
    description       : LargeString @mandatory;
    actionType        : String(50); // CONFIGURE, DEVELOP, TEST, DEPLOY, TRAIN

    // Implementation
    isCompleted       : Boolean default false;
    completedAt       : Timestamp;
    completedBy       : Association to Users;

    // Resources
    requiredSkills    : String(200);
    estimatedHours    : Decimal(5,2);
    resources         : LargeString; // JSON with required resources/tools

    // Dependencies
    dependsOn         : LargeString; // JSON array of prerequisite action IDs
    blockers          : LargeString; // JSON array of current blockers
}

// Process Analytics and KPIs
entity ProcessAnalytics : cuid, managed {
    processLog        : Association to ProcessLogs;

    // Time-based Analytics
    analysisDate      : Date @mandatory;
    analysisType      : String(50) @mandatory; // DAILY, WEEKLY, MONTHLY, QUARTERLY

    // Performance Metrics
    avgProcessingTime : Decimal(10,2);
    avgWaitingTime    : Decimal(10,2);
    avgApprovalTime   : Decimal(10,2);

    // Volume Metrics
    totalProcesses    : Integer;
    completedProcesses : Integer;
    pendingProcesses  : Integer;
    failedProcesses   : Integer;

    // Efficiency Metrics
    slaCompliance     : Decimal(5,2); // Percentage
    firstTimeRight    : Decimal(5,2); // Percentage
    automationRate    : Decimal(5,2); // Percentage

    // Business Metrics
    totalBusinessValue : Decimal(15,2);
    costPerProcess    : Decimal(10,2);

    // Trend Analysis
    trendData         : LargeString; // JSON with trend analysis
    anomalies         : LargeString; // JSON with detected anomalies

    // Benchmarking
    industryBenchmark : Decimal(5,2);
    performanceGap    : Decimal(5,2);
}

// Dashboard Configuration
entity DashboardConfigs : cuid, managed {
    user              : Association to Users @mandatory;
    name              : String(200) @mandatory;
    isDefault         : Boolean default false;

    // Layout Configuration
    layout            : LargeString; // JSON with dashboard layout
    widgets           : LargeString; // JSON array of widget configurations
    filters           : LargeString; // JSON with default filters

    // Sharing
    isShared          : Boolean default false;
    sharedWith        : LargeString; // JSON array of user IDs
}

// System Configuration and Settings
entity SystemConfigs : cuid, managed {
    configKey         : String(100) @mandatory;
    configValue       : LargeString @mandatory;
    description       : String(500);
    category          : String(50); // AI_MODELS, THRESHOLDS, INTEGRATIONS
    isActive          : Boolean default true;

    // Validation
    dataType          : String(20); // STRING, NUMBER, BOOLEAN, JSON
    validationRules   : LargeString; // JSON with validation rules
}

// Audit Trail for System Changes
entity AuditLogs : cuid, managed {
    entityName        : String(100) @mandatory;
    entityId          : String(36);
    action            : String(20) @mandatory; // CREATE, UPDATE, DELETE

    // Change Details
    oldValues         : LargeString; // JSON with old values
    newValues         : LargeString; // JSON with new values
    changedFields     : LargeString; // JSON array of changed field names

    // Context
    user              : Association to Users;
    sessionId         : String(100);
    ipAddress         : String(45);
    userAgent         : String(500);

    // Business Context
    businessReason    : String(500);
    approvedBy        : Association to Users;
}
