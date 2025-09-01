import { Agent } from '@mastra/core/agent';
import { openai } from '@ai-sdk/openai';
import { TokenizationAgent, SettlementAgent, TransactionAgent } from './specializedAgents.js';
import RAGSystem from '../rag/ragSystem.js';

class MasterOrchestrator extends Agent {
  constructor() {
    // Create OpenAI model instance for Mastra
    const model = openai(process.env.MODEL_NAME || 'gpt-4o-mini');

    super({
      name: 'MasterOrchestrator',
      instructions: 'You are a Pine Labs support system master orchestrator. Analyze developer issues and route them to the appropriate specialized agent (tokenization, settlement, or transaction). Provide detailed analysis and routing decisions.',
      model: model
    });

    this.ragSystem = new RAGSystem();
    this.agents = new Map();
    this.processingQueue = new Map();
    this.solutionCache = new Map();
    
    // Initialize specialized agents
    this.initializeAgents();
  }

  async initializeAgents() {
    console.log('🚀 Initializing Master Orchestrator and specialized agents...');
    
    try {
      // Initialize RAG system
      await this.ragSystem.initialize();
      
      // Initialize specialized agents
      const tokenizationAgent = new TokenizationAgent();
      await tokenizationAgent.initialize();
      this.agents.set('tokenization', tokenizationAgent);
      
      const settlementAgent = new SettlementAgent();
      await settlementAgent.initialize();
      this.agents.set('settlement', settlementAgent);
      
      const transactionAgent = new TransactionAgent();
      await transactionAgent.initialize();
      this.agents.set('transaction', transactionAgent);
      
      console.log('✅ All agents initialized successfully');
      
    } catch (error) {
      console.error('❌ Failed to initialize agents:', error);
      throw error;
    }
  }

  async routeIssue(issue) {
    console.log(`🎯 Master Orchestrator routing issue: "${issue.description.substring(0, 60)}..."`);
    
    try {
      // First, analyze the issue to determine routing
      const routingDecision = await this.analyzeAndRoute(issue);
      
      // Check cache for similar issues
      const cachedSolution = this.checkSolutionCache(issue);
      if (cachedSolution && cachedSolution.confidence > 0.8) {
        console.log('💾 Found high-confidence cached solution');
        return {
          ...cachedSolution,
          fromCache: true,
          cacheHit: true
        };
      }
      
      // Route to appropriate agent
      const selectedAgent = this.agents.get(routingDecision.category);
      if (!selectedAgent) {
        console.log('⚠️ No specialized agent found, using general solution');
        return await this.generateGeneralSolution(issue);
      }
      
      // Process with specialized agent
      console.log(`📨 Routing to ${routingDecision.category} agent (confidence: ${(routingDecision.confidence * 100).toFixed(1)}%)`);
      const solution = await selectedAgent.processIssue(issue);
      
      // Cache the solution
      this.cacheSolution(issue, solution);
      
      // Add orchestrator metadata
      solution.orchestratorMetadata = {
        routingDecision,
        processingTime: Date.now() - issue.timestamp,
        agentUsed: routingDecision.category,
        masterOrchestratorVersion: this.version
      };
      
      return solution;
      
    } catch (error) {
      console.error('❌ Master Orchestrator routing failed:', error);
      
      // Fallback to general solution
      return await this.generateGeneralSolution(issue, error);
    }
  }

  async analyzeAndRoute(issue) {
    try {
      // Get relevant context from RAG
      const context = await this.ragSystem.getRelevantContext(
        issue.description,
        { maxResults: 3, minRelevanceScore: 0.4 }
      );
      
      // Use AI to make routing decision
      const routingPrompt = `
You are the Master Orchestrator for Pine Labs developer support. Analyze this issue and determine which specialized agent should handle it.

**Issue Details:**
- Description: ${issue.description}
- Error Code: ${issue.errorCode || 'Not provided'}
- Merchant: ${issue.merchantId || 'Not provided'}
- Context: ${JSON.stringify(issue.context || {})}

**Available Agents:**
1. **TokenizationAgent** - Handles: tokenization failures, token validation, PCI compliance, RBI regulations
2. **SettlementAgent** - Handles: payment settlements, refunds, reconciliation, payout issues
3. **TransactionAgent** - Handles: transaction failures, authentication issues, capture problems

**Historical Context:**
${context.map(ctx => ctx.content).join('\n\n')}

**Your Task:**
Determine which agent should handle this issue. Consider:
- Primary problem domain (tokenization, settlement, transaction)
- Error patterns from historical data
- Complexity and specialization required

**Response Format:**
{
  "category": "tokenization|settlement|transaction",
  "confidence": 0.0-1.0,
  "reasoning": "Brief explanation",
  "urgency": "low|medium|high|critical",
  "complexity": "simple|moderate|complex"
}

Respond with valid JSON only:
      `;

      const response = await this.generate([
        { role: 'user', content: routingPrompt }
      ]);

      const routingDecision = JSON.parse(response.text);
      
      // Validate routing decision
      if (!['tokenization', 'settlement', 'transaction'].includes(routingDecision.category)) {
        console.warn('⚠️ Invalid routing category, defaulting to transaction');
        routingDecision.category = 'transaction';
        routingDecision.confidence = 0.5;
      }
      
      console.log(`🧭 Routing decision: ${routingDecision.category} (${(routingDecision.confidence * 100).toFixed(1)}% confidence)`);
      console.log(`📋 Reasoning: ${routingDecision.reasoning}`);
      
      return routingDecision;
      
    } catch (error) {
      console.error('❌ Routing analysis failed:', error);
      
      // Fallback routing based on keywords
      return this.fallbackRouting(issue);
    }
  }

  fallbackRouting(issue) {
    const description = issue.description?.toLowerCase() || '';
    
    if (description.includes('tokenization') || description.includes('token')) {
      return {
        category: 'tokenization',
        confidence: 0.7,
        reasoning: 'Keyword-based routing: tokenization detected',
        urgency: 'medium',
        complexity: 'moderate'
      };
    }
    
    if (description.includes('settlement') || description.includes('refund') || description.includes('payout')) {
      return {
        category: 'settlement',
        confidence: 0.7,
        reasoning: 'Keyword-based routing: settlement detected',
        urgency: 'medium',
        complexity: 'moderate'
      };
    }
    
    if (description.includes('transaction') || description.includes('auth') || description.includes('capture')) {
      return {
        category: 'transaction',
        confidence: 0.7,
        reasoning: 'Keyword-based routing: transaction detected',
        urgency: 'medium',
        complexity: 'moderate'
      };
    }
    
    // Default to transaction agent
    return {
      category: 'transaction',
      confidence: 0.5,
      reasoning: 'Default routing: no specific pattern detected',
      urgency: 'medium',
      complexity: 'moderate'
    };
  }

  checkSolutionCache(issue) {
    // Simple cache key based on issue pattern
    const cacheKey = this.generateCacheKey(issue);
    
    if (this.solutionCache.has(cacheKey)) {
      const cachedEntry = this.solutionCache.get(cacheKey);
      
      // Check if cache entry is still valid (24 hours)
      const age = Date.now() - cachedEntry.timestamp;
      const maxAge = 24 * 60 * 60 * 1000; // 24 hours
      
      if (age < maxAge) {
        console.log('💾 Cache hit for similar issue');
        return cachedEntry.solution;
      } else {
        console.log('🗑️ Removing expired cache entry');
        this.solutionCache.delete(cacheKey);
      }
    }
    
    return null;
  }

  generateCacheKey(issue) {
    // Generate a cache key based on issue characteristics
    const normalizedDescription = issue.description
      ?.toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    
    const keyParts = [
      normalizedDescription?.substring(0, 50),
      issue.errorCode,
      issue.merchantId
    ].filter(Boolean);
    
    return keyParts.join('|');
  }

  cacheSolution(issue, solution) {
    const cacheKey = this.generateCacheKey(issue);
    
    this.solutionCache.set(cacheKey, {
      solution,
      timestamp: Date.now(),
      issuePattern: cacheKey
    });
    
    // Limit cache size to prevent memory issues
    if (this.solutionCache.size > 1000) {
      // Remove oldest entries
      const entries = Array.from(this.solutionCache.entries());
      entries.sort((a, b) => a[1].timestamp - b[1].timestamp);
      
      // Remove oldest 200 entries
      for (let i = 0; i < 200; i++) {
        this.solutionCache.delete(entries[i][0]);
      }
    }
  }

  async generateGeneralSolution(issue, error = null) {
    try {
      const context = await this.ragSystem.getRelevantContext(
        issue.description,
        { maxResults: 5, minRelevanceScore: 0.3 }
      );

      const prompt = `
You are a Pine Labs General Support Expert. A developer has reported an issue that couldn't be routed to a specialized agent.

**Issue Details:**
- Description: ${issue.description}
- Error Code: ${issue.errorCode || 'Not provided'}
- Merchant ID: ${issue.merchantId || 'Not provided'}
- Error Context: ${error ? error.message : 'No routing errors'}

**Available Context:**
${context.map(ctx => ctx.content).join('\n\n')}

**Your Task:**
Provide a comprehensive general solution that covers:
1. Initial troubleshooting steps
2. Common Pine Labs debugging procedures
3. When to escalate to specific teams
4. Relevant documentation links
5. Next steps for the developer

Generate a helpful, structured response:
      `;

      const response = await this.generate([
        { role: 'user', content: prompt }
      ]);

      return {
        solutionId: `general_${Date.now()}`,
        agentType: 'GeneralSupport',
        confidence: 0.6,
        estimatedResolutionTime: '1-4 hours',
        solution: response.text,
        metadata: {
          pattern: 'general_support',
          severity: 'medium',
          contextUsed: context.length,
          generatedAt: new Date().toISOString(),
          routingFailed: !!error
        }
      };

    } catch (generalError) {
      console.error('❌ General solution generation failed:', generalError);
      
      return {
        solutionId: `fallback_${Date.now()}`,
        agentType: 'FallbackSupport',
        confidence: 0.3,
        estimatedResolutionTime: '2-8 hours',
        solution: `
I apologize, but I encountered difficulties processing your issue. Here are some immediate steps you can take:

**Immediate Actions:**
1. Check the Pine Labs status page for any ongoing issues
2. Verify your API credentials and configuration
3. Review recent changes to your integration
4. Check error logs for additional context

**Next Steps:**
1. Create a support ticket with Pine Labs technical team
2. Include complete error logs and transaction details
3. Specify your merchant ID and integration type
4. Mention any recent changes to your system

**Contact Information:**
- Technical Support: [Your Pine Labs support contact]
- Documentation: [Link to Pine Labs docs]
- Status Page: [Link to status page]

This issue has been flagged for manual review by our support team.
        `,
        metadata: {
          pattern: 'system_failure',
          severity: 'high',
          contextUsed: 0,
          generatedAt: new Date().toISOString(),
          systemError: true
        }
      };
    }
  }

  async processIssue(issueData) {
    // Add timestamp for processing metrics
    const issue = {
      ...issueData,
      timestamp: Date.now(),
      id: `issue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };

    console.log(`🎬 Master Orchestrator starting to process issue: ${issue.id}`);
    
    // Add to processing queue
    this.processingQueue.set(issue.id, {
      issue,
      status: 'processing',
      startTime: Date.now()
    });

    try {
      const solution = await this.routeIssue(issue);
      
      // Update processing queue
      this.processingQueue.set(issue.id, {
        issue,
        status: 'completed',
        startTime: this.processingQueue.get(issue.id).startTime,
        completedTime: Date.now(),
        solution
      });
      
      console.log(`✅ Master Orchestrator completed processing: ${issue.id}`);
      
      return {
        success: true,
        issueId: issue.id,
        ...solution
      };
      
    } catch (error) {
      console.error(`❌ Master Orchestrator failed to process: ${issue.id}`, error);
      
      // Update processing queue with error
      this.processingQueue.set(issue.id, {
        issue,
        status: 'failed',
        startTime: this.processingQueue.get(issue.id).startTime,
        failedTime: Date.now(),
        error: error.message
      });
      
      // Return fallback solution
      const fallbackSolution = await this.generateGeneralSolution(issue, error);
      
      return {
        success: false,
        issueId: issue.id,
        error: error.message,
        ...fallbackSolution
      };
    }
  }

  // Utility methods for monitoring and management
  getProcessingStatus(issueId) {
    return this.processingQueue.get(issueId);
  }

  getAllProcessingStatus() {
    return Array.from(this.processingQueue.values());
  }

  getAgentStats() {
    return {
      totalAgents: this.agents.size,
      availableAgents: Array.from(this.agents.keys()),
      cacheSize: this.solutionCache.size,
      processingQueueSize: this.processingQueue.size,
      systemStatus: 'operational'
    };
  }

  clearCache() {
    this.solutionCache.clear();
    console.log('🗑️ Solution cache cleared');
  }

  clearProcessingHistory() {
    // Keep only last 100 entries
    const entries = Array.from(this.processingQueue.entries());
    if (entries.length > 100) {
      entries.sort((a, b) => b[1].startTime - a[1].startTime);
      
      this.processingQueue.clear();
      entries.slice(0, 100).forEach(([key, value]) => {
        this.processingQueue.set(key, value);
      });
    }
    
    console.log(`🗑️ Processing history cleaned (kept last 100 entries)`);
  }

  async healthCheck() {
    try {
      // Check RAG system
      const ragStats = await this.ragSystem.getIndexStats();
      
      // Check agents
      const agentHealth = {
        tokenization: this.agents.has('tokenization'),
        settlement: this.agents.has('settlement'),
        transaction: this.agents.has('transaction')
      };
      
      return {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        ragSystem: ragStats,
        agents: agentHealth,
        cacheSize: this.solutionCache.size,
        processingQueue: this.processingQueue.size
      };
      
    } catch (error) {
      return {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error.message
      };
    }
  }
}

export default MasterOrchestrator;
