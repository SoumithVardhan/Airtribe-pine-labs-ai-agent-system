import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import MasterOrchestrator from './agents/masterOrchestrator.js';
import DataIngestionSystem from './data/ingestion.js';
import RAGSystem from './rag/ragSystem.js';

// ES module compatibility
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

class PineLabsAgentServer {
  constructor() {
    this.app = express();
    this.port = process.env.PORT || 3002;
    this.masterOrchestrator = null;
    this.ragSystem = null;
    this.ingestionSystem = null;
    
    this.setupMiddleware();
    this.setupRoutes();
  }

  setupMiddleware() {
    // Security middleware
    this.app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'", "'unsafe-eval'"], // Needed for development
          imgSrc: ["'self'", "data:", "https:"],
          connectSrc: ["'self'", "ws:", "wss:"],
        },
      },
    }));
    
    // CORS configuration
    this.app.use(cors({
      origin: process.env.NODE_ENV === 'production' 
        ? ['https://your-production-domain.com'] 
        : ['http://localhost:3002', 'http://localhost:5173'],
      credentials: true
    }));
    
    // Body parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));
    
    // Request logging
    this.app.use((req, res, next) => {
      console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
      next();
    });

    // Serve static files from frontend directory
    this.app.use(express.static(path.join(__dirname, 'frontend', 'dist')));
  }

  setupRoutes() {
    // Health check
    this.app.get('/api/health', async (req, res) => {
      try {
        const health = this.masterOrchestrator 
          ? await this.masterOrchestrator.healthCheck()
          : { status: 'initializing' };
        
        res.json({
          status: 'ok',
          timestamp: new Date().toISOString(),
          service: 'pine-labs-agent-system',
          version: '1.0.0',
          orchestrator: health
        });
      } catch (error) {
        res.status(500).json({
          status: 'error',
          message: error.message
        });
      }
    });

    // Initialize system
    this.app.post('/api/initialize', async (req, res) => {
      try {
        console.log('🚀 Initializing Pine Labs Agent System...');
        
        // Initialize RAG system
        this.ragSystem = new RAGSystem();
        await this.ragSystem.initialize();
        
        // Initialize ingestion system
        this.ingestionSystem = new DataIngestionSystem();
        
        // Initialize master orchestrator
        this.masterOrchestrator = new MasterOrchestrator();
        await this.masterOrchestrator.initializeAgents();
        
        res.json({
          success: true,
          message: 'Pine Labs Agent System initialized successfully',
          timestamp: new Date().toISOString()
        });
        
      } catch (error) {
        console.error('❌ System initialization failed:', error);
        res.status(500).json({
          success: false,
          message: 'System initialization failed',
          error: error.message
        });
      }
    });

    // Data ingestion endpoint
    this.app.post('/api/ingest-data', async (req, res) => {
      try {
        if (!this.ingestionSystem) {
          this.ingestionSystem = new DataIngestionSystem();
        }
        
        console.log('📥 Starting data ingestion...');
        const result = await this.ingestionSystem.ingestAllData();
        
        res.json({
          success: true,
          message: 'Data ingestion completed successfully',
          result
        });
        
      } catch (error) {
        console.error('❌ Data ingestion failed:', error);
        res.status(500).json({
          success: false,
          message: 'Data ingestion failed',
          error: error.message
        });
      }
    });

    // Submit issue for processing
    this.app.post('/api/issues', async (req, res) => {
      try {
        if (!this.masterOrchestrator) {
          return res.status(503).json({
            success: false,
            message: 'System not initialized. Please call /api/initialize first.'
          });
        }

        const { description, errorCode, merchantId, context } = req.body;
        
        if (!description) {
          return res.status(400).json({
            success: false,
            message: 'Issue description is required'
          });
        }

        console.log(`📝 New issue submitted: "${description.substring(0, 50)}..."`);
        
        const issue = {
          description,
          errorCode: errorCode || null,
          merchantId: merchantId || null,
          context: context || {}
        };

        const result = await this.masterOrchestrator.processIssue(issue);
        
        res.json({
          success: true,
          message: 'Issue processed successfully',
          data: result
        });
        
      } catch (error) {
        console.error('❌ Issue processing failed:', error);
        res.status(500).json({
          success: false,
          message: 'Issue processing failed',
          error: error.message
        });
      }
    });

    // Get issue status
    this.app.get('/api/issues/:issueId/status', async (req, res) => {
      try {
        if (!this.masterOrchestrator) {
          return res.status(503).json({
            success: false,
            message: 'System not initialized'
          });
        }

        const { issueId } = req.params;
        const status = this.masterOrchestrator.getProcessingStatus(issueId);
        
        if (!status) {
          return res.status(404).json({
            success: false,
            message: 'Issue not found'
          });
        }

        res.json({
          success: true,
          data: status
        });
        
      } catch (error) {
        console.error('❌ Failed to get issue status:', error);
        res.status(500).json({
          success: false,
          error: error.message
        });
      }
    });

    // Get all processing status
    this.app.get('/api/issues/status/all', async (req, res) => {
      try {
        if (!this.masterOrchestrator) {
          return res.status(503).json({
            success: false,
            message: 'System not initialized'
          });
        }

        const allStatus = this.masterOrchestrator.getAllProcessingStatus();
        
        res.json({
          success: true,
          data: allStatus,
          total: allStatus.length
        });
        
      } catch (error) {
        console.error('❌ Failed to get all status:', error);
        res.status(500).json({
          success: false,
          error: error.message
        });
      }
    });

    // Get system statistics
    this.app.get('/api/stats', async (req, res) => {
      try {
        if (!this.masterOrchestrator) {
          return res.status(503).json({
            success: false,
            message: 'System not initialized'
          });
        }

        const stats = this.masterOrchestrator.getAgentStats();
        const ragStats = this.ragSystem ? await this.ragSystem.getIndexStats() : null;
        
        res.json({
          success: true,
          data: {
            orchestrator: stats,
            rag: ragStats,
            uptime: process.uptime(),
            memory: process.memoryUsage(),
            timestamp: new Date().toISOString()
          }
        });
        
      } catch (error) {
        console.error('❌ Failed to get stats:', error);
        res.status(500).json({
          success: false,
          error: error.message
        });
      }
    });

    // Search knowledge base
    this.app.post('/api/search', async (req, res) => {
      try {
        if (!this.ragSystem) {
          return res.status(503).json({
            success: false,
            message: 'RAG system not initialized'
          });
        }

        const { query, limit = 5, minRelevance = 0.3 } = req.body;
        
        if (!query) {
          return res.status(400).json({
            success: false,
            message: 'Search query is required'
          });
        }

        const results = await this.ragSystem.getRelevantContext(query, {
          maxResults: parseInt(limit),
          minRelevanceScore: parseFloat(minRelevance)
        });
        
        res.json({
          success: true,
          data: results,
          query: query,
          total: results.length
        });
        
      } catch (error) {
        console.error('❌ Search failed:', error);
        res.status(500).json({
          success: false,
          error: error.message
        });
      }
    });

    // Clear caches
    this.app.post('/api/admin/clear-cache', async (req, res) => {
      try {
        if (!this.masterOrchestrator) {
          return res.status(503).json({
            success: false,
            message: 'System not initialized'
          });
        }

        this.masterOrchestrator.clearCache();
        this.masterOrchestrator.clearProcessingHistory();
        
        res.json({
          success: true,
          message: 'Caches cleared successfully'
        });
        
      } catch (error) {
        console.error('❌ Cache clearing failed:', error);
        res.status(500).json({
          success: false,
          error: error.message
        });
      }
    });

    // Serve React app for all other routes
    this.app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'frontend', 'dist', 'index.html'));
    });

    // Global error handler
    this.app.use((error, req, res, next) => {
      console.error('🚨 Unhandled error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
      });
    });

    // 404 handler for API routes
    this.app.use('/api/*', (req, res) => {
      res.status(404).json({
        success: false,
        message: 'API endpoint not found'
      });
    });
  }

  async start() {
    try {
      // Start the server
      this.server = this.app.listen(this.port, () => {
        console.log('🌟 Pine Labs Agent System Server Started');
        console.log(`🚀 Server running on http://localhost:${this.port}`);
        console.log(`📚 API documentation available at http://localhost:${this.port}/api/health`);
        console.log('');
        console.log('📝 Available endpoints:');
        console.log('  POST /api/initialize        - Initialize the system');
        console.log('  POST /api/ingest-data       - Ingest Pine Labs data');
        console.log('  POST /api/issues            - Submit new issue');
        console.log('  GET  /api/issues/:id/status - Get issue status');
        console.log('  GET  /api/stats             - Get system statistics');
        console.log('  POST /api/search            - Search knowledge base');
        console.log('');
      });

      // Graceful shutdown
      process.on('SIGTERM', () => this.shutdown());
      process.on('SIGINT', () => this.shutdown());
      
    } catch (error) {
      console.error('❌ Server startup failed:', error);
      process.exit(1);
    }
  }

  async shutdown() {
    console.log('\n🛑 Gracefully shutting down Pine Labs Agent System...');
    
    if (this.server) {
      this.server.close(() => {
        console.log('✅ Server closed');
        process.exit(0);
      });
    } else {
      process.exit(0);
    }
  }
}

// Start the server
const server = new PineLabsAgentServer();
server.start();

export default PineLabsAgentServer;
