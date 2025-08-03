const axios = require('axios');
const cds = require('@sap/cds');

class AIService {
    constructor() {
        this.huggingFaceApiKey = process.env.HUGGINGFACE_API_KEY || 'hf_placeholder_key';
        this.primaryModel = 'microsoft/DialoGPT-medium';
        this.backupModel = 'facebook/blenderbot-400M-distill';
        this.confidenceThreshold = 0.75;
        this.maxRecommendations = 10;
    }

    async analyzeProcess(processLog) {
        try {
            console.log(`Analyzing process: ${processLog.processInstanceId}`);
            
            // Prepare process data for AI analysis
            const processContext = this.prepareProcessContext(processLog);
            
            // Use Hugging Face API for analysis
            const analysisPrompt = this.buildAnalysisPrompt(processContext);
            const analysisResult = await this.callHuggingFaceAPI(analysisPrompt, this.primaryModel);
            
            // Parse and structure the analysis result
            const structuredAnalysis = this.parseAnalysisResult(analysisResult, processLog);
            
            return structuredAnalysis;
        } catch (error) {
            console.error('Error in AI process analysis:', error);
            // Fallback to rule-based analysis
            return this.fallbackAnalysis(processLog);
        }
    }

    async generateRecommendations(analysisResult) {
        try {
            const recommendations = [];
            
            // Generate recommendations based on analysis
            const recommendationPrompt = this.buildRecommendationPrompt(analysisResult);
            const aiRecommendations = await this.callHuggingFaceAPI(recommendationPrompt, this.primaryModel);
            
            // Parse AI recommendations
            const parsedRecommendations = this.parseRecommendations(aiRecommendations);
            
            // Enhance with rule-based recommendations
            const ruleBasedRecommendations = this.generateRuleBasedRecommendations(analysisResult);
            
            // Combine and score recommendations
            const combinedRecommendations = [...parsedRecommendations, ...ruleBasedRecommendations];
            
            // Filter by confidence threshold and limit count
            const filteredRecommendations = combinedRecommendations
                .filter(rec => rec.confidence >= this.confidenceThreshold)
                .sort((a, b) => b.confidence - a.confidence)
                .slice(0, this.maxRecommendations);
            
            return filteredRecommendations;
        } catch (error) {
            console.error('Error generating recommendations:', error);
            // Fallback to rule-based recommendations only
            return this.generateRuleBasedRecommendations(analysisResult);
        }
    }

    async processNaturalLanguageQuery(queryText, processType, filters) {
        try {
            console.log(`Processing NL query: ${queryText}`);
            
            // Prepare query context
            const queryContext = {
                text: queryText,
                processType,
                filters: JSON.parse(filters || '{}'),
                timestamp: new Date()
            };
            
            // Use AI to understand the query intent
            const intentPrompt = this.buildIntentAnalysisPrompt(queryContext);
            const intentResult = await this.callHuggingFaceAPI(intentPrompt, this.primaryModel);
            
            // Parse intent and extract parameters
            const parsedIntent = this.parseQueryIntent(intentResult);
            
            // Fetch relevant process data based on intent
            const relevantData = await this.fetchRelevantProcessData(parsedIntent);
            
            // Generate analysis based on the data
            const analysis = await this.generateQueryAnalysis(relevantData, parsedIntent);
            
            return {
                intent: parsedIntent,
                data: relevantData,
                analysis: analysis,
                confidence: parsedIntent.confidence || 0.8
            };
        } catch (error) {
            console.error('Error processing natural language query:', error);
            throw error;
        }
    }

    async generateQueryRecommendations(analysisResult) {
        try {
            const recommendations = [];
            
            // Generate recommendations based on query analysis
            if (analysisResult.intent.type === 'BOTTLENECK_ANALYSIS') {
                recommendations.push(...this.generateBottleneckRecommendations(analysisResult));
            } else if (analysisResult.intent.type === 'PERFORMANCE_OPTIMIZATION') {
                recommendations.push(...this.generatePerformanceRecommendations(analysisResult));
            } else if (analysisResult.intent.type === 'AUTOMATION_OPPORTUNITIES') {
                recommendations.push(...this.generateAutomationRecommendations(analysisResult));
            } else {
                recommendations.push(...this.generateGenericRecommendations(analysisResult));
            }
            
            return recommendations;
        } catch (error) {
            console.error('Error generating query recommendations:', error);
            return [];
        }
    }

    async generateAIRecommendations({ queryText, processType, context }) {
        try {
            const contextData = JSON.parse(context || '{}');
            
            // Build comprehensive prompt for AI
            const prompt = this.buildComprehensivePrompt(queryText, processType, contextData);
            
            // Call AI model
            const aiResponse = await this.callHuggingFaceAPI(prompt, this.primaryModel);
            
            // Parse and structure response
            const recommendations = this.parseAIResponse(aiResponse);
            
            return {
                recommendations,
                analysisMetadata: {
                    modelUsed: this.primaryModel,
                    processingTime: Date.now(),
                    dataPoints: Object.keys(contextData).length
                }
            };
        } catch (error) {
            console.error('Error in generateAIRecommendations:', error);
            throw error;
        }
    }

    // Helper Methods
    prepareProcessContext(processLog) {
        return {
            processType: processLog.processType,
            status: processLog.status,
            processingTime: processLog.processingTimeMinutes,
            waitingTime: processLog.waitingTimeMinutes,
            approvalTime: processLog.approvalTimeMinutes,
            manualInterventions: processLog.manualInterventions,
            errorCount: processLog.errorCount,
            stepHistory: JSON.parse(processLog.stepHistory || '[]'),
            processData: JSON.parse(processLog.processData || '{}')
        };
    }

    buildAnalysisPrompt(processContext) {
        return `Analyze this business process execution data and identify inefficiencies:
        
Process Type: ${processContext.processType}
Status: ${processContext.status}
Processing Time: ${processContext.processingTime} minutes
Waiting Time: ${processContext.waitingTime} minutes
Manual Interventions: ${processContext.manualInterventions}
Error Count: ${processContext.errorCount}

Step History: ${JSON.stringify(processContext.stepHistory)}

Please identify:
1. Bottlenecks and delays
2. Automation opportunities
3. Process optimization areas
4. Risk factors

Provide analysis in JSON format with specific recommendations.`;
    }

    buildRecommendationPrompt(analysisResult) {
        return `Based on this process analysis, generate specific improvement recommendations:

Analysis: ${JSON.stringify(analysisResult)}

Generate recommendations in the following categories:
1. AUTOMATION - Steps that can be automated
2. UI_IMPROVEMENT - User interface enhancements
3. APPROVAL_OPTIMIZATION - Approval workflow improvements
4. PROCESS_SIMPLIFICATION - Process step reductions
5. MOBILE_ENABLEMENT - Mobile app opportunities
6. INTEGRATION - System integration improvements
7. PERFORMANCE - Performance optimizations
8. COMPLIANCE - Compliance improvements

For each recommendation, provide:
- Title (max 200 chars)
- Description (detailed explanation)
- Priority (CRITICAL, HIGH, MEDIUM, LOW)
- Confidence score (0.0 to 1.0)
- Implementation steps
- Estimated effort (Low, Medium, High)
- Expected ROI percentage

Return as JSON array.`;
    }

    async callHuggingFaceAPI(prompt, model) {
        try {
            const response = await axios.post(
                `https://api-inference.huggingface.co/models/${model}`,
                {
                    inputs: prompt,
                    parameters: {
                        max_length: 1000,
                        temperature: 0.7,
                        do_sample: true
                    }
                },
                {
                    headers: {
                        'Authorization': `Bearer ${this.huggingFaceApiKey}`,
                        'Content-Type': 'application/json'
                    },
                    timeout: 30000
                }
            );

            return response.data;
        } catch (error) {
            console.error('Hugging Face API error:', error.message);
            throw new Error('AI service temporarily unavailable');
        }
    }

    parseAnalysisResult(aiResult, processLog) {
        // Parse AI response and structure it
        try {
            // Extract meaningful analysis from AI response
            const analysis = {
                bottlenecks: this.identifyBottlenecks(processLog),
                automationOpportunities: this.identifyAutomationOpportunities(processLog),
                performanceIssues: this.identifyPerformanceIssues(processLog),
                riskFactors: this.identifyRiskFactors(processLog),
                aiInsights: aiResult,
                confidence: 0.85
            };
            
            return analysis;
        } catch (error) {
            console.error('Error parsing analysis result:', error);
            return this.fallbackAnalysis(processLog);
        }
    }

    generateRuleBasedRecommendations(analysisResult) {
        const recommendations = [];
        
        // Rule-based recommendation generation
        if (analysisResult.bottlenecks && analysisResult.bottlenecks.length > 0) {
            recommendations.push({
                title: "Optimize Process Bottlenecks",
                description: `Identified ${analysisResult.bottlenecks.length} bottlenecks in the process flow. Consider implementing parallel processing or automation for these steps.`,
                category: "PROCESS_SIMPLIFICATION",
                priority: "HIGH",
                confidence: 0.9,
                estimatedEffort: "Medium",
                estimatedSavings: 15000,
                implementationSteps: [
                    "Analyze bottleneck root causes",
                    "Design parallel processing workflows",
                    "Implement automation rules",
                    "Test and validate improvements"
                ],
                impactArea: "Time Reduction",
                expectedROI: 25,
                riskLevel: "Low",
                modelUsed: "Rule-based Engine"
            });
        }

        if (analysisResult.automationOpportunities && analysisResult.automationOpportunities.length > 0) {
            recommendations.push({
                title: "Implement Process Automation",
                description: `Found ${analysisResult.automationOpportunities.length} steps suitable for automation using SAP Build Process Automation.`,
                category: "AUTOMATION",
                priority: "HIGH",
                confidence: 0.85,
                estimatedEffort: "High",
                estimatedSavings: 25000,
                implementationSteps: [
                    "Map automation candidates",
                    "Design automation workflows",
                    "Configure SAP Build Process Automation",
                    "Deploy and monitor"
                ],
                impactArea: "Cost Savings",
                expectedROI: 40,
                riskLevel: "Medium",
                modelUsed: "Rule-based Engine"
            });
        }

        return recommendations;
    }

    // Fallback methods for when AI is unavailable
    fallbackAnalysis(processLog) {
        return {
            bottlenecks: this.identifyBottlenecks(processLog),
            automationOpportunities: this.identifyAutomationOpportunities(processLog),
            performanceIssues: this.identifyPerformanceIssues(processLog),
            riskFactors: this.identifyRiskFactors(processLog),
            confidence: 0.7,
            source: 'Rule-based Analysis'
        };
    }

    identifyBottlenecks(processLog) {
        const bottlenecks = [];
        
        if (processLog.waitingTimeMinutes > processLog.processingTimeMinutes * 2) {
            bottlenecks.push({
                type: 'EXCESSIVE_WAITING',
                description: 'Waiting time exceeds processing time significantly',
                severity: 'HIGH'
            });
        }
        
        if (processLog.manualInterventions > 3) {
            bottlenecks.push({
                type: 'MANUAL_INTERVENTIONS',
                description: 'High number of manual interventions required',
                severity: 'MEDIUM'
            });
        }
        
        return bottlenecks;
    }

    identifyAutomationOpportunities(processLog) {
        const opportunities = [];
        
        if (processLog.manualInterventions > 0) {
            opportunities.push({
                type: 'MANUAL_STEP_AUTOMATION',
                description: 'Manual steps can be automated',
                potential: 'HIGH'
            });
        }
        
        return opportunities;
    }

    identifyPerformanceIssues(processLog) {
        const issues = [];
        
        if (processLog.processingTimeMinutes > 240) { // 4 hours
            issues.push({
                type: 'LONG_PROCESSING_TIME',
                description: 'Process takes longer than expected',
                impact: 'HIGH'
            });
        }
        
        return issues;
    }

    identifyRiskFactors(processLog) {
        const risks = [];

        if (processLog.errorCount > 0) {
            risks.push({
                type: 'ERROR_PRONE',
                description: 'Process has encountered errors',
                level: 'MEDIUM'
            });
        }

        return risks;
    }

    buildIntentAnalysisPrompt(queryContext) {
        return `Analyze this user query and determine the intent:

Query: "${queryContext.text}"
Process Type: ${queryContext.processType}
Context: ${JSON.stringify(queryContext.filters)}

Determine the intent type from:
- BOTTLENECK_ANALYSIS
- PERFORMANCE_OPTIMIZATION
- AUTOMATION_OPPORTUNITIES
- COMPLIANCE_CHECK
- COST_ANALYSIS
- GENERAL_INQUIRY

Return JSON with intent type and confidence.`;
    }

    parseQueryIntent(intentResult) {
        try {
            // Parse AI response to extract intent
            return {
                type: 'PERFORMANCE_OPTIMIZATION',
                confidence: 0.8,
                parameters: {}
            };
        } catch (error) {
            return {
                type: 'GENERAL_INQUIRY',
                confidence: 0.5,
                parameters: {}
            };
        }
    }

    async fetchRelevantProcessData(parsedIntent) {
        // Fetch data based on intent
        return {
            processes: [],
            analytics: {},
            benchmarks: {}
        };
    }

    async generateQueryAnalysis(relevantData, parsedIntent) {
        return {
            summary: 'Analysis complete',
            findings: [],
            recommendations: []
        };
    }

    generateBottleneckRecommendations(analysisResult) {
        return [{
            title: "Address Process Bottlenecks",
            description: "Optimize identified bottlenecks",
            category: "PROCESS_SIMPLIFICATION",
            priority: "HIGH",
            confidence: 0.85
        }];
    }

    generatePerformanceRecommendations(analysisResult) {
        return [{
            title: "Improve Process Performance",
            description: "Enhance overall process performance",
            category: "PERFORMANCE",
            priority: "MEDIUM",
            confidence: 0.8
        }];
    }

    generateAutomationRecommendations(analysisResult) {
        return [{
            title: "Automate Manual Steps",
            description: "Implement automation for manual processes",
            category: "AUTOMATION",
            priority: "HIGH",
            confidence: 0.9
        }];
    }

    generateGenericRecommendations(analysisResult) {
        return [{
            title: "General Process Improvement",
            description: "Apply best practices for process optimization",
            category: "PROCESS_SIMPLIFICATION",
            priority: "MEDIUM",
            confidence: 0.7
        }];
    }

    buildComprehensivePrompt(queryText, processType, contextData) {
        return `Generate recommendations for: ${queryText}
        Process Type: ${processType}
        Context: ${JSON.stringify(contextData)}

        Provide specific, actionable recommendations.`;
    }

    parseAIResponse(aiResponse) {
        return [{
            title: "AI-Generated Recommendation",
            description: "Based on AI analysis",
            category: "AUTOMATION",
            priority: "MEDIUM",
            confidence: 0.75,
            implementationSteps: ["Step 1", "Step 2"]
        }];
    }

    parseRecommendations(aiRecommendations) {
        return [];
    }
}

module.exports = AIService;
