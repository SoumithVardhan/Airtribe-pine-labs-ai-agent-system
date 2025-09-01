import { Pinecone } from '@pinecone-database/pinecone';
import { OpenAIEmbeddings } from '@langchain/openai';
import { PineconeStore } from '@langchain/pinecone';
import { Document } from '@langchain/core/documents';
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';
import dotenv from 'dotenv';

dotenv.config();

class RAGSystem {
  constructor() {
    this.pinecone = null;
    this.index = null;
    this.embeddings = null;
    this.vectorStore = null;
    this.initialized = false;
  }

  async initialize() {
    try {
      // Initialize Pinecone
      this.pinecone = new Pinecone({
        apiKey: process.env.PINECONE_API_KEY,
      });

      // Get or create index
      const indexName = process.env.PINECONE_INDEX_NAME || 'pine-labs-support';
      
      try {
        // First check if the index actually exists
        const indexList = await this.pinecone.listIndexes();
        const indexExists = indexList.indexes?.some(idx => idx.name === indexName);
        
        if (indexExists) {
          this.index = this.pinecone.Index(indexName);
          console.log(`✅ Connected to existing Pinecone index: ${indexName}`);
        } else {
          throw new Error('Index does not exist');
        }
      } catch (error) {
        console.log(`📝 Creating new Pinecone index: ${indexName}`);
        await this.pinecone.createIndex({
          name: indexName,
          dimension: 1536, // OpenAI embeddings dimension
          metric: 'cosine',
          spec: {
            serverless: {
              cloud: 'aws',
              region: 'us-east-1'
            }
          }
        });
        
        // Wait for index to be ready
        console.log('⏳ Waiting for index to be ready...');
        let indexReady = false;
        let attempts = 0;
        const maxAttempts = 60; // 5 minutes maximum
        
        while (!indexReady && attempts < maxAttempts) {
          try {
            await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
            const indexStatus = await this.pinecone.describeIndex(indexName);
            if (indexStatus.status?.ready) {
              indexReady = true;
              console.log(`✅ Index ${indexName} is ready!`);
            } else {
              console.log(`⏳ Index still initializing... (attempt ${attempts + 1}/${maxAttempts})`);
            }
          } catch (statusError) {
            console.log(`⏳ Checking index status... (attempt ${attempts + 1}/${maxAttempts})`);
          }
          attempts++;
        }
        
        if (!indexReady) {
          throw new Error('Index creation timed out');
        }
        
        this.index = this.pinecone.Index(indexName);
      }

      // Initialize embeddings
      this.embeddings = new OpenAIEmbeddings({
        openAIApiKey: process.env.OPENAI_API_KEY,
        modelName: 'text-embedding-ada-002',
      });

      // Initialize vector store
      this.vectorStore = await PineconeStore.fromExistingIndex(
        this.embeddings,
        { pineconeIndex: this.index }
      );

      this.initialized = true;
      console.log('✅ RAG System initialized successfully');
      
    } catch (error) {
      console.error('❌ Failed to initialize RAG system:', error);
      throw error;
    }
  }

  async ingestDocuments(documents) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: parseInt(process.env.CHUNK_SIZE) || 1000,
        chunkOverlap: parseInt(process.env.CHUNK_OVERLAP) || 200,
      });

      console.log(`📄 Processing ${documents.length} documents for ingestion...`);
      
      const splitDocs = await textSplitter.splitDocuments(documents);
      console.log(`✂️ Split into ${splitDocs.length} chunks`);

      // Add documents to vector store
      await this.vectorStore.addDocuments(splitDocs);
      console.log(`✅ Successfully ingested ${splitDocs.length} document chunks`);
      
      return splitDocs.length;
    } catch (error) {
      console.error('❌ Failed to ingest documents:', error);
      throw error;
    }
  }

  async similaritySearch(query, k = 5) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      const results = await this.vectorStore.similaritySearch(query, k);
      console.log(`🔍 Found ${results.length} similar documents for query: "${query.substring(0, 50)}..."`);
      
      return results;
    } catch (error) {
      console.error('❌ Similarity search failed:', error);
      throw error;
    }
  }

  async similaritySearchWithScore(query, k = 5) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      const results = await this.vectorStore.similaritySearchWithScore(query, k);
      console.log(`🔍 Found ${results.length} similar documents with scores`);
      
      return results.map(([doc, score]) => ({
        document: doc,
        score: score,
        relevanceScore: Math.max(0, 1 - score) // Convert distance to relevance
      }));
    } catch (error) {
      console.error('❌ Similarity search with score failed:', error);
      throw error;
    }
  }

  async getRelevantContext(query, options = {}) {
    const {
      maxResults = parseInt(process.env.TOP_K_RESULTS) || 5,
      minRelevanceScore = 0.5,
      includeMetadata = true
    } = options;

    try {
      const searchResults = await this.similaritySearchWithScore(query, maxResults);
      
      // Filter by relevance score
      const relevantResults = searchResults.filter(
        result => result.relevanceScore >= minRelevanceScore
      );

      if (relevantResults.length === 0) {
        console.log(`⚠️ No relevant context found for query: "${query.substring(0, 50)}..."`);
        return [];
      }

      console.log(`📋 Retrieved ${relevantResults.length} relevant context chunks`);
      
      return relevantResults.map(result => ({
        content: result.document.pageContent,
        metadata: includeMetadata ? result.document.metadata : {},
        relevanceScore: result.relevanceScore
      }));
      
    } catch (error) {
      console.error('❌ Failed to get relevant context:', error);
      throw error;
    }
  }

  async clearIndex() {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      // Check if index exists and has vectors before trying to clear
      const stats = await this.index.describeIndexStats();
      if (stats.totalVectorCount > 0) {
        await this.index.deleteAll();
        console.log('🗑️ Cleared all vectors from index');
      } else {
        console.log('📋 Index is already empty, nothing to clear');
      }
    } catch (error) {
      // If we get a 404 or other error, the index might not exist or be empty
      if (error.message.includes('404')) {
        console.log('📋 Index appears to be empty or newly created');
      } else {
        console.error('❌ Failed to clear index:', error);
        throw error;
      }
    }
  }

  async getIndexStats() {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      const stats = await this.index.describeIndexStats();
      return stats;
    } catch (error) {
      if (error.message.includes('404')) {
        console.log('📋 Index is newly created, returning empty stats');
        return {
          totalVectorCount: 0,
          dimension: 1536,
          indexFullness: 0
        };
      } else {
        console.error('❌ Failed to get index stats:', error);
        throw error;
      }
    }
  }
}

export default RAGSystem;
