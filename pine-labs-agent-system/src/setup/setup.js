#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log('🚀 Pine Labs AI Agent System Setup');
console.log('=====================================\n');

// Check if .env exists
const envPath = path.join(__dirname, '..', '..', '.env');
const envExamplePath = path.join(__dirname, '..', '..', '.env.example');

if (!fs.existsSync(envPath)) {
  console.log('📋 Creating .env file from template...');
  
  if (fs.existsSync(envExamplePath)) {
    fs.copyFileSync(envExamplePath, envPath);
    console.log('✅ .env file created');
  } else {
    console.log('❌ .env.example not found, creating basic .env file...');
    
    const defaultEnv = `# Pine Labs Agent System Environment Variables

# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key_here

# Pinecone Configuration  
PINECONE_API_KEY=your_pinecone_api_key_here
PINECONE_INDEX_NAME=pine-labs-support
PINECONE_ENVIRONMENT=gcp-starter

# Server Configuration
PORT=3001
NODE_ENV=development
API_BASE_URL=http://localhost:3001

# Agent Configuration
MAX_TOKENS=4000
TEMPERATURE=0.3
MODEL_NAME=gpt-4o-mini

# RAG Configuration
CHUNK_SIZE=1000
CHUNK_OVERLAP=200
TOP_K_RESULTS=5

# Logging
LOG_LEVEL=info

# Data Sources
DATA_PATH=../pl_online_hackathon_2025
`;
    
    fs.writeFileSync(envPath, defaultEnv);
    console.log('✅ Basic .env file created');
  }
} else {
  console.log('✅ .env file already exists');
}

// Check if data directory exists
const dataPath = path.join(__dirname, '..', '..', '..', 'pl_online_hackathon_2025');
if (fs.existsSync(dataPath)) {
  console.log('✅ Pine Labs data directory found');
  
  // List available data files
  const files = fs.readdirSync(dataPath);
  const csvFiles = files.filter(file => file.endsWith('.csv'));
  
  if (csvFiles.length > 0) {
    console.log('📊 Available data files:');
    csvFiles.forEach(file => {
      console.log(`   - ${file}`);
    });
  } else {
    console.log('⚠️  No CSV files found in data directory');
  }
} else {
  console.log('❌ Pine Labs data directory not found at:', dataPath);
  console.log('   Make sure pl_online_hackathon_2025 folder exists in the Airtribe Hackathon directory');
}

// Check Node.js version
const nodeVersion = process.version;
const majorVersion = parseInt(nodeVersion.substring(1).split('.')[0]);

if (majorVersion >= 18) {
  console.log(`✅ Node.js version ${nodeVersion} is compatible`);
} else {
  console.log(`❌ Node.js version ${nodeVersion} is too old. Please upgrade to Node.js 18+`);
}

console.log('\n🔧 Next Steps:');
console.log('1. Edit .env file with your API keys:');
console.log('   - Get OpenAI API key from https://platform.openai.com/api-keys');  
console.log('   - Get Pinecone API key from https://app.pinecone.io/');
console.log('2. Install dependencies: npm install');
console.log('3. Start the server: npm start');
console.log('4. Open http://localhost:3001 in your browser');
console.log('5. Click "Initialize System & Load Data"');

console.log('\n🎯 System Requirements:');
console.log('- OpenAI API access with GPT-4 availability');
console.log('- Pinecone account (free tier works)'); 
console.log('- At least 2GB RAM for vector processing');
console.log('- Node.js 18+ for ES modules support');

console.log('\n📚 Documentation:');
console.log('- README.md for detailed setup guide');
console.log('- API documentation at /api/health endpoint');
console.log('- Frontend interface for testing and management');

console.log('\n✨ Ready to build intelligent Pine Labs support! 🤖');
