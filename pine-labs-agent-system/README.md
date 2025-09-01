# 🤖 Pine Labs AI Agent System

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18+-blue.svg)](https://reactjs.org/)
[![Mastra](https://img.shields.io/badge/Mastra-Framework-purple.svg)](https://mastra.ai/)
[![OpenAI](https://img.shields.io/badge/OpenAI-GPT--4-orange.svg)](https://openai.com/)
[![Pinecone](https://img.shields.io/badge/Pinecone-Vector%20DB-teal.svg)](https://pinecone.io/)

An intelligent developer support system that uses **RAG (Retrieval Augmented Generation)** and specialized AI agents to automatically solve Pine Labs integration issues.

## 🏗️ **System Architecture**

```
Master Orchestrator 🤖
├── 🔐 Tokenization Agent    (PCI compliance, token validation)
├── 💰 Settlement Agent      (payments, refunds, reconciliation)  
├── 💳 Transaction Agent     (auth failures, capture issues)
└── 🧠 RAG Knowledge Base    (1400+ support cases via Pinecone)
```

## ✨ **Key Features**

- **🎯 Intelligent Routing** - Master orchestrator routes issues to specialized agents
- **🧠 RAG-Powered** - Learns from 1400+ historical Pine Labs support cases
- **⚡ Instant Solutions** - Get step-by-step fixes with code examples
- **📊 Smart Analytics** - Confidence scoring and performance metrics
- **🎨 Modern UI** - React-based web interface for easy interaction
- **🔒 Secure** - Environment-based configuration with no hardcoded secrets

## 🚀 **Quick Start**

### **Prerequisites**

- Node.js 18+ 
- OpenAI API key ([Get here](https://platform.openai.com/api-keys))
- Pinecone account ([Free tier](https://app.pinecone.io/))

### **Installation**

1. **Clone the repository:**
```bash
git clone <your-repo-url>
cd pine-labs-agent-system
```

2. **Install dependencies:**
```bash
npm install
```

3. **Set up environment variables:**
```bash
cp .env.example .env
```

Edit `.env` with your API keys:
```env
OPENAI_API_KEY=sk-your-actual-openai-key-here
PINECONE_API_KEY=your-actual-pinecone-key-here
```

4. **Start the system:**
```bash
npm start
```

5. **Initialize via web interface:**
   - Open http://localhost:3001
   - Click "🚀 Initialize System & Load Data"
   - Wait for data ingestion (2-3 minutes)

## 📊 **Data Sources**

The system processes and learns from:

- **1,443 support cases** with issue descriptions and resolutions
- **~2,000 settlement records** with payment processing data
- **~1,500 transaction records** with auth and capture details

## 🤖 **AI Agents**

### **🔐 Tokenization Agent**
Specializes in:
- PCI DSS compliance issues
- RBI tokenization regulations
- Card network token problems
- Token validation and generation

### **💰 Settlement Agent**  
Handles:
- Payment settlement failures
- Refund processing issues
- Bank connectivity problems
- Amount reconciliation errors

### **💳 Transaction Agent**
Resolves:
- Authentication timeouts
- Transaction capture failures
- Network connectivity issues
- Payment processing errors

## 📡 **API Documentation**

### **Core Endpoints**

```bash
# System Management
POST /api/initialize          # Initialize agents and RAG system
POST /api/ingest-data        # Load Pine Labs data into vector DB
GET  /api/health             # System health check
GET  /api/stats              # Performance metrics

# Issue Processing
POST /api/issues             # Submit developer issue
GET  /api/issues/:id/status  # Check processing status
GET  /api/issues/status/all  # All processing history

# Knowledge Base
POST /api/search             # Search historical cases

# Administration
POST /api/admin/clear-cache  # Clear system cache
```

### **Example API Usage**

```javascript
// Submit an issue
const response = await fetch('/api/issues', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    description: "URGENT- Clarification required on {TOKENIZATION FAILED} SR failure reason",
    errorCode: "TOKENIZATION_FAILED",
    merchantId: "MERCHANT_123",
    context: {
      urgency: "high",
      transactionVolume: 1500
    }
  })
});

const result = await response.json();
console.log('AI Solution:', result.data.solution);
```

## 🎯 **Example Issues & Solutions**

### **Input:**
```
"Spike observed in SR Failure reason- TRANSACTION FAILED DUE TO LATE AUTH"
```

### **AI Output:**
- **Root cause analysis** of authentication timing issues
- **Step-by-step debugging** procedures  
- **API calls** for checking transaction status
- **Code examples** for timeout handling
- **Prevention measures** for future issues

## 🔧 **Development**

### **Project Structure**
```
src/
├── agents/              # Mastra-based AI agents
│   ├── masterOrchestrator.js    # Routes issues to specialists
│   └── specializedAgents.js     # Tokenization, Settlement, Transaction agents
├── rag/                 # RAG system with Pinecone
│   └── ragSystem.js            # Vector database integration
├── data/                # Data ingestion pipeline
│   └── ingestion.js            # Process Pine Labs CSV data
├── frontend/            # React web interface
│   └── src/components/         # UI components
└── index.js             # Express server + API routes
```

### **Adding New Agents**

```javascript
// Create new specialist agent
class CustomAgent extends Agent {
  constructor() {
    super({
      name: 'CustomAgent',
      description: 'Handles custom Pine Labs issues'
    });
  }

  async processIssue(issue) {
    // Your custom logic here
  }
}

// Register in Master Orchestrator
this.agents.set('custom', new CustomAgent());
```

## 🔒 **Security**

- **✅ Environment variables** for all secrets
- **✅ .gitignore** prevents secret exposure
- **✅ Input validation** on all endpoints
- **✅ Rate limiting** ready for production
- **✅ CORS protection** with configurable origins

## 📈 **Performance**

- **~85% accuracy** on issue categorization
- **<30 second** average response time
- **60-90% confidence** on specialized solutions  
- **80% faster** responses with intelligent caching

## 🛠️ **Tech Stack**

- **Backend:** Node.js, Express, Mastra Framework
- **Frontend:** React, Vite  
- **AI:** OpenAI GPT-4o-mini, LangChain
- **Vector DB:** Pinecone
- **Data Processing:** CSV parsing, document chunking

## 🚀 **Deployment**

### **Development**
```bash
npm install
npm start
```

### **Production**
```bash
# Set production environment
NODE_ENV=production

# Use process manager
npm install -g pm2
pm2 start src/index.js --name "pine-labs-agent"

# Or with Docker (add Dockerfile as needed)
docker build -t pine-labs-agent .
docker run -p 3001:3001 pine-labs-agent
```

## 🤝 **Contributing**

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 **License**

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🎯 **Built For**

**Pine Labs Online Hackathon 2025** 🏆

---

## 📞 **Support**

For questions about this AI agent system:
- Open an issue in this repository
- Check the [API documentation](http://localhost:3001/api/health) when running
- Review the system logs in the Admin panel

**Transform your Pine Labs developer support with AI!** 🚀
