import { Agent } from '@mastra/core/agent';
import { openai } from '@ai-sdk/openai';
import RAGSystem from '../rag/ragSystem.js';

class TokenizationAgent extends Agent {
  constructor() {
    // Create OpenAI model instance for Mastra
    const model = openai(process.env.MODEL_NAME || 'gpt-4o-mini');

    super({
      name: 'TokenizationAgent',
      instructions: 'You are a Pine Labs tokenization expert. Help developers resolve tokenization issues, PCI compliance problems, and token validation failures. Provide detailed technical solutions with code examples.',
      model: model
    });
    
    this.ragSystem = new RAGSystem();
    this.expertise = [
      'tokenization_failed',
      'token_invalid',
      'token_expired',
      'pci_compliance',
      'rbi_tokenization',
      'card_network_tokens'
    ];
  }

  async initialize() {
    await this.ragSystem.initialize();
  }

  async analyzeIssue(issue) {
    try {
      // Get relevant context from RAG
      const context = await this.ragSystem.getRelevantContext(
        `tokenization ${issue.description} ${issue.errorCode || ''}`,
        { maxResults: 5, minRelevanceScore: 0.3 }
      );

      // Analyze the issue pattern
      const issuePattern = this.identifyTokenizationPattern(issue);
      
      return {
        category: 'tokenization',
        pattern: issuePattern,
        confidence: this.calculateConfidence(issue, context),
        context: context,
        severity: this.assessSeverity(issue)
      };
      
    } catch (error) {
      console.error('TokenizationAgent analysis failed:', error);
      throw error;
    }
  }

  identifyTokenizationPattern(issue) {
    const description = issue.description?.toLowerCase() || '';
    const errorCode = issue.errorCode?.toLowerCase() || '';
    
    const patterns = {
      'token_generation_failed': [
        'tokenization failed',
        'token generation failed',
        'unable to generate token'
      ],
      'token_validation_failed': [
        'token invalid',
        'token expired',
        'invalid token format'
      ],
      'card_network_issue': [
        'network tokenization failed',
        'card network error',
        'acquirer token error'
      ],
      'compliance_issue': [
        'pci compliance',
        'rbi tokenization',
        'compliance validation failed'
      ],
      'merchant_config': [
        'merchant tokenization disabled',
        'tokenization not enabled',
        'configuration error'
      ]
    };

    for (const [pattern, keywords] of Object.entries(patterns)) {
      if (keywords.some(keyword => 
        description.includes(keyword) || errorCode.includes(keyword)
      )) {
        return pattern;
      }
    }

    return 'unknown_tokenization_issue';
  }

  calculateConfidence(issue, context) {
    let confidence = 0.5; // Base confidence
    
    // Increase confidence based on keyword matches
    const tokenizationKeywords = ['tokenization', 'token', 'pci', 'compliance'];
    const description = issue.description?.toLowerCase() || '';
    
    tokenizationKeywords.forEach(keyword => {
      if (description.includes(keyword)) {
        confidence += 0.1;
      }
    });

    // Increase confidence based on context relevance
    if (context && context.length > 0) {
      const avgRelevance = context.reduce((sum, ctx) => sum + ctx.relevanceScore, 0) / context.length;
      confidence += avgRelevance * 0.3;
    }

    return Math.min(confidence, 0.95);
  }

  assessSeverity(issue) {
    const description = issue.description?.toLowerCase() || '';
    const volume = issue.context?.transactionVolume || 0;
    
    if (description.includes('urgent') || description.includes('critical')) {
      return 'critical';
    }
    
    if (description.includes('failed') && volume > 1000) {
      return 'high';
    }
    
    if (description.includes('failed') || description.includes('error')) {
      return 'medium';
    }
    
    return 'low';
  }

  async generateSolution(issue, analysis) {
    try {
      const contextText = analysis.context
        .map(ctx => ctx.content)
        .join('\n\n');

      const prompt = `
You are a Pine Labs Tokenization Expert. A developer has reported the following issue:

**Issue Details:**
- Description: ${issue.description}
- Error Code: ${issue.errorCode || 'Not provided'}
- Merchant ID: ${issue.merchantId || 'Not provided'}
- Pattern Identified: ${analysis.pattern}
- Severity: ${analysis.severity}

**Relevant Historical Context:**
${contextText}

**Your Task:**
Provide a comprehensive solution with:
1. Root cause analysis
2. Step-by-step resolution steps
3. Code examples (API calls, configuration)
4. Testing procedures
5. Prevention measures

**Solution Format:**
- Be specific and actionable
- Include actual Pine Labs API endpoints and parameters
- Provide working code examples
- Consider compliance requirements (RBI, PCI DSS)
- Include estimated resolution time

Generate a practical, developer-friendly solution:
      `;

      const response = await this.generate([
        { role: 'user', content: prompt }
      ]);

      const solution = response.text;

      return {
        solutionId: `tokenization_${Date.now()}`,
        agentType: 'TokenizationAgent',
        confidence: analysis.confidence,
        estimatedResolutionTime: this.estimateResolutionTime(analysis.pattern, analysis.severity),
        solution: solution,
        metadata: {
          pattern: analysis.pattern,
          severity: analysis.severity,
          contextUsed: analysis.context.length,
          generatedAt: new Date().toISOString()
        }
      };

    } catch (error) {
      console.error('TokenizationAgent solution generation failed:', error);
      throw error;
    }
  }

  estimateResolutionTime(pattern, severity) {
    const timeMap = {
      'token_generation_failed': { critical: '15-30 min', high: '30-45 min', medium: '45-60 min', low: '1-2 hours' },
      'token_validation_failed': { critical: '10-20 min', high: '20-30 min', medium: '30-45 min', low: '45-60 min' },
      'card_network_issue': { critical: '30-60 min', high: '1-2 hours', medium: '2-4 hours', low: '4-8 hours' },
      'compliance_issue': { critical: '1-2 hours', high: '2-4 hours', medium: '4-8 hours', low: '1-2 days' },
      'merchant_config': { critical: '5-15 min', high: '15-30 min', medium: '30-45 min', low: '45-60 min' },
    };

    return timeMap[pattern]?.[severity] || '1-2 hours';
  }

  async processIssue(issue) {
    console.log(`🔐 TokenizationAgent processing issue: ${issue.description.substring(0, 50)}...`);
    
    const analysis = await this.analyzeIssue(issue);
    const solution = await this.generateSolution(issue, analysis);
    
    console.log(`✅ TokenizationAgent generated solution with ${(analysis.confidence * 100).toFixed(1)}% confidence`);
    
    return solution;
  }
}

class SettlementAgent extends Agent {
  constructor() {
    // Create OpenAI model instance for Mastra
    const model = openai(process.env.MODEL_NAME || 'gpt-4o-mini');

    super({
      name: 'SettlementAgent',
      instructions: 'You are a Pine Labs settlement and payment expert. Help developers resolve settlement failures, refund issues, payout problems, and reconciliation errors. Provide step-by-step troubleshooting guides.',
      model: model
    });
    
    this.ragSystem = new RAGSystem();
    this.expertise = [
      'settlement_failed',
      'refund_issues',
      'payout_problems',
      'reconciliation_errors',
      'bank_connectivity'
    ];
  }

  async initialize() {
    await this.ragSystem.initialize();
  }

  async analyzeIssue(issue) {
    try {
      const context = await this.ragSystem.getRelevantContext(
        `settlement payment refund ${issue.description} ${issue.errorCode || ''}`,
        { maxResults: 5, minRelevanceScore: 0.3 }
      );

      const issuePattern = this.identifySettlementPattern(issue);
      
      return {
        category: 'settlement',
        pattern: issuePattern,
        confidence: this.calculateConfidence(issue, context),
        context: context,
        severity: this.assessSeverity(issue)
      };
      
    } catch (error) {
      console.error('SettlementAgent analysis failed:', error);
      throw error;
    }
  }

  identifySettlementPattern(issue) {
    const description = issue.description?.toLowerCase() || '';
    
    const patterns = {
      'settlement_failure': [
        'settlement failed',
        'settlement error',
        'payout failed'
      ],
      'refund_issue': [
        'refund failed',
        'refund pending',
        'refund not processed'
      ],
      'reconciliation_mismatch': [
        'reconciliation error',
        'amount mismatch',
        'transaction not settled'
      ],
      'bank_connectivity': [
        'bank connection failed',
        'acquirer connectivity',
        'nodal account issue'
      ],
      'timing_issue': [
        'settlement delayed',
        'batch processing failed',
        'settlement cycle error'
      ]
    };

    for (const [pattern, keywords] of Object.entries(patterns)) {
      if (keywords.some(keyword => description.includes(keyword))) {
        return pattern;
      }
    }

    return 'unknown_settlement_issue';
  }

  calculateConfidence(issue, context) {
    let confidence = 0.5;
    
    const settlementKeywords = ['settlement', 'refund', 'payout', 'reconciliation', 'bank'];
    const description = issue.description?.toLowerCase() || '';
    
    settlementKeywords.forEach(keyword => {
      if (description.includes(keyword)) confidence += 0.1;
    });

    if (context && context.length > 0) {
      const avgRelevance = context.reduce((sum, ctx) => sum + ctx.relevanceScore, 0) / context.length;
      confidence += avgRelevance * 0.3;
    }

    return Math.min(confidence, 0.95);
  }

  assessSeverity(issue) {
    const description = issue.description?.toLowerCase() || '';
    const amount = issue.context?.amount || 0;
    
    if (description.includes('urgent') || description.includes('critical')) {
      return 'critical';
    }
    
    if (description.includes('failed') && amount > 100000) {
      return 'high';
    }
    
    if (description.includes('failed') || description.includes('error')) {
      return 'medium';
    }
    
    return 'low';
  }

  async generateSolution(issue, analysis) {
    try {
      const contextText = analysis.context
        .map(ctx => ctx.content)
        .join('\n\n');

      const prompt = `
You are a Pine Labs Settlement Expert. A developer has reported the following issue:

**Issue Details:**
- Description: ${issue.description}
- Error Code: ${issue.errorCode || 'Not provided'}
- Merchant ID: ${issue.merchantId || 'Not provided'}
- Transaction Amount: ${issue.context?.amount || 'Not provided'}
- Pattern Identified: ${analysis.pattern}
- Severity: ${analysis.severity}

**Relevant Historical Context:**
${contextText}

**Your Task:**
Provide a comprehensive solution with:
1. Root cause analysis for settlement/payment issues
2. Step-by-step resolution procedures
3. API calls for checking settlement status
4. Reconciliation procedures
5. Prevention and monitoring recommendations

**Focus Areas:**
- Settlement workflow debugging
- Payment reconciliation
- Bank connectivity issues
- Refund processing
- Amount calculation verification

Generate a detailed, actionable solution:
      `;

      const response = await this.generate([
        { role: 'user', content: prompt }
      ]);

      return {
        solutionId: `settlement_${Date.now()}`,
        agentType: 'SettlementAgent',
        confidence: analysis.confidence,
        estimatedResolutionTime: this.estimateResolutionTime(analysis.pattern, analysis.severity),
        solution: response.text,
        metadata: {
          pattern: analysis.pattern,
          severity: analysis.severity,
          contextUsed: analysis.context.length,
          generatedAt: new Date().toISOString()
        }
      };

    } catch (error) {
      console.error('SettlementAgent solution generation failed:', error);
      throw error;
    }
  }

  estimateResolutionTime(pattern, severity) {
    const timeMap = {
      'settlement_failure': { critical: '30-60 min', high: '1-2 hours', medium: '2-4 hours', low: '4-8 hours' },
      'refund_issue': { critical: '45-90 min', high: '1.5-3 hours', medium: '3-6 hours', low: '6-12 hours' },
      'reconciliation_mismatch': { critical: '1-2 hours', high: '2-4 hours', medium: '4-8 hours', low: '8-24 hours' },
      'bank_connectivity': { critical: '2-4 hours', high: '4-8 hours', medium: '8-24 hours', low: '1-2 days' },
      'timing_issue': { critical: '1-3 hours', high: '3-6 hours', medium: '6-12 hours', low: '12-24 hours' },
    };

    return timeMap[pattern]?.[severity] || '2-4 hours';
  }

  async processIssue(issue) {
    console.log(`💰 SettlementAgent processing issue: ${issue.description.substring(0, 50)}...`);
    
    const analysis = await this.analyzeIssue(issue);
    const solution = await this.generateSolution(issue, analysis);
    
    console.log(`✅ SettlementAgent generated solution with ${(analysis.confidence * 100).toFixed(1)}% confidence`);
    
    return solution;
  }
}

class TransactionAgent extends Agent {
  constructor() {
    // Create OpenAI model instance for Mastra
    const model = openai(process.env.MODEL_NAME || 'gpt-4o-mini');

    super({
      name: 'TransactionAgent',
      instructions: 'You are a Pine Labs transaction processing expert. Help developers resolve transaction failures, authentication timeouts, capture issues, and network errors. Provide detailed debugging steps and API solutions.',
      model: model
    });
    
    this.ragSystem = new RAGSystem();
    this.expertise = [
      'transaction_failed',
      'auth_timeout',
      'capture_rejected',
      'insufficient_funds',
      'network_errors'
    ];
  }

  async initialize() {
    await this.ragSystem.initialize();
  }

  async analyzeIssue(issue) {
    try {
      const context = await this.ragSystem.getRelevantContext(
        `transaction failed auth timeout capture ${issue.description} ${issue.errorCode || ''}`,
        { maxResults: 5, minRelevanceScore: 0.3 }
      );

      const issuePattern = this.identifyTransactionPattern(issue);
      
      return {
        category: 'transaction',
        pattern: issuePattern,
        confidence: this.calculateConfidence(issue, context),
        context: context,
        severity: this.assessSeverity(issue)
      };
      
    } catch (error) {
      console.error('TransactionAgent analysis failed:', error);
      throw error;
    }
  }

  identifyTransactionPattern(issue) {
    const description = issue.description?.toLowerCase() || '';
    const errorCode = issue.errorCode?.toLowerCase() || '';
    
    const patterns = {
      'auth_failure': [
        'authentication failed',
        'late auth',
        'auth timeout',
        'authentication not successful'
      ],
      'capture_failure': [
        'capture rejected',
        'capture failed',
        'capture timeout'
      ],
      'insufficient_funds': [
        'insufficient fund',
        'insufficient balance',
        'decline insufficient'
      ],
      'network_error': [
        'network error',
        'connection timeout',
        'gateway timeout'
      ],
      'card_error': [
        'card declined',
        'invalid card',
        'expired card'
      ]
    };

    for (const [pattern, keywords] of Object.entries(patterns)) {
      if (keywords.some(keyword => 
        description.includes(keyword) || errorCode.includes(keyword)
      )) {
        return pattern;
      }
    }

    return 'unknown_transaction_issue';
  }

  calculateConfidence(issue, context) {
    let confidence = 0.5;
    
    const transactionKeywords = ['transaction', 'auth', 'capture', 'payment', 'declined'];
    const description = issue.description?.toLowerCase() || '';
    
    transactionKeywords.forEach(keyword => {
      if (description.includes(keyword)) confidence += 0.1;
    });

    if (context && context.length > 0) {
      const avgRelevance = context.reduce((sum, ctx) => sum + ctx.relevanceScore, 0) / context.length;
      confidence += avgRelevance * 0.3;
    }

    return Math.min(confidence, 0.95);
  }

  assessSeverity(issue) {
    const description = issue.description?.toLowerCase() || '';
    const volume = issue.context?.transactionVolume || 0;
    
    if (description.includes('urgent') || description.includes('critical')) {
      return 'critical';
    }
    
    if (description.includes('failed') && volume > 500) {
      return 'high';
    }
    
    if (description.includes('timeout') || description.includes('rejected')) {
      return 'medium';
    }
    
    return 'low';
  }

  async generateSolution(issue, analysis) {
    try {
      const contextText = analysis.context
        .map(ctx => ctx.content)
        .join('\n\n');

      const prompt = `
You are a Pine Labs Transaction Processing Expert. A developer has reported the following issue:

**Issue Details:**
- Description: ${issue.description}
- Error Code: ${issue.errorCode || 'Not provided'}
- Merchant ID: ${issue.merchantId || 'Not provided'}
- Pattern Identified: ${analysis.pattern}
- Severity: ${analysis.severity}

**Relevant Historical Context:**
${contextText}

**Your Task:**
Provide a comprehensive solution with:
1. Root cause analysis for transaction issues
2. Step-by-step debugging procedures
3. API calls for transaction status checking
4. Configuration verification steps
5. Monitoring and alerting recommendations

**Focus Areas:**
- Transaction flow analysis
- Authentication troubleshooting
- Capture process debugging
- Error code interpretation
- Performance optimization

Generate a detailed, developer-friendly solution:
      `;

      const response = await this.generate([
        { role: 'user', content: prompt }
      ]);

      return {
        solutionId: `transaction_${Date.now()}`,
        agentType: 'TransactionAgent',
        confidence: analysis.confidence,
        estimatedResolutionTime: this.estimateResolutionTime(analysis.pattern, analysis.severity),
        solution: response.text,
        metadata: {
          pattern: analysis.pattern,
          severity: analysis.severity,
          contextUsed: analysis.context.length,
          generatedAt: new Date().toISOString()
        }
      };

    } catch (error) {
      console.error('TransactionAgent solution generation failed:', error);
      throw error;
    }
  }

  estimateResolutionTime(pattern, severity) {
    const timeMap = {
      'auth_failure': { critical: '20-40 min', high: '40-60 min', medium: '1-2 hours', low: '2-4 hours' },
      'capture_failure': { critical: '30-60 min', high: '1-2 hours', medium: '2-3 hours', low: '3-6 hours' },
      'insufficient_funds': { critical: '5-15 min', high: '15-30 min', medium: '30-45 min', low: '45-60 min' },
      'network_error': { critical: '1-2 hours', high: '2-4 hours', medium: '4-8 hours', low: '8-24 hours' },
      'card_error': { critical: '10-30 min', high: '30-60 min', medium: '1-2 hours', low: '2-4 hours' },
    };

    return timeMap[pattern]?.[severity] || '1-2 hours';
  }

  async processIssue(issue) {
    console.log(`💳 TransactionAgent processing issue: ${issue.description.substring(0, 50)}...`);
    
    const analysis = await this.analyzeIssue(issue);
    const solution = await this.generateSolution(issue, analysis);
    
    console.log(`✅ TransactionAgent generated solution with ${(analysis.confidence * 100).toFixed(1)}% confidence`);
    
    return solution;
  }
}

export { TokenizationAgent, SettlementAgent, TransactionAgent };
