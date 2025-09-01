import fs from 'fs';
import path from 'path';
import csv from 'csv-parser';
import { Document } from '@langchain/core/documents';
import RAGSystem from '../rag/ragSystem.js';

class DataIngestionSystem {
  constructor() {
    this.ragSystem = new RAGSystem();
    this.dataPath = process.env.DATA_PATH || '../pl_online_hackathon_2025';
  }

  async processCSVFile(filePath, documentType) {
    return new Promise((resolve, reject) => {
      const documents = [];
      let rowCount = 0;
      const maxRows = 1000; // Limit rows to prevent memory issues
      const batchSize = 50; // Process in smaller batches
      let batch = [];

      console.log(`🔍 Reading CSV file: ${path.basename(filePath)}`);
      
      fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (data) => {
          if (rowCount >= maxRows) {
            console.log(`⚠️ Reached maximum rows limit (${maxRows}), stopping processing`);
            return;
          }
          
          rowCount++;
          
          // Create document from row
          const content = this.createDocumentContent(data, documentType);
          const metadata = this.createDocumentMetadata(data, documentType, rowCount, filePath);
          
          const doc = new Document({
            pageContent: content,
            metadata: metadata
          });
          
          batch.push(doc);
          
          // Process in smaller batches
          if (batch.length >= batchSize) {
            documents.push(...batch);
            batch = []; // Clear batch to free memory
            
            // Log progress
            if (rowCount % 100 === 0) {
              console.log(`📊 Processed ${rowCount} rows so far...`);
            }
          }
        })
        .on('end', () => {
          // Add remaining batch
          if (batch.length > 0) {
            documents.push(...batch);
          }
          
          console.log(`📊 Processed ${rowCount} records from ${path.basename(filePath)} (limited to ${Math.min(rowCount, maxRows)} rows)`);
          resolve(documents);
        })
        .on('error', (error) => {
          console.error(`❌ Error processing ${filePath}:`, error);
          reject(error);
        });
    });
  }

  createDocumentContent(row, documentType) {
    switch (documentType) {
      case 'support_data':
        return `
Support Case: ${row['Case Number']}
Date: ${row['Date/Time']}
Category: ${row.Category}
Issue: ${row.Subject}
Company: ${row['Corporate Name']}
Status: ${row.Resolution ? 'Resolved' : 'Pending'}
Resolution: ${row.Resolution || 'No resolution provided'}

Problem Context:
This is a ${row.Category} issue reported by ${row['Corporate Name']} on ${row['Date/Time']}.
The specific problem described is: ${row.Subject}
${row.Resolution ? `The issue was resolved with: ${row.Resolution}` : 'This issue is still pending resolution.'}
        `.trim();

      case 'settlement_data':
        return `
Settlement Transaction: ${row.transaction_id}
Merchant: ${row.merchant_display_name}
Status: ${row.txn_status_name}
Payment Mode: ${row.payment_mode_name}
Amount: ${row.amount}
Acquirer: ${row.acquirer_name}
Settlement Amount: ${row.settlement_amount}
Date: ${row.transaction_start_date_time}

Settlement Details:
This transaction involves ${row.merchant_display_name} processing a ${row.payment_mode_name} payment.
Transaction Status: ${row.txn_status_name}
Payment Amount: ${row.amount}
Settlement Amount: ${row.settlement_amount}
Acquirer: ${row.acquirer_name}
${row.payout_status ? `Payout Status: ${row.payout_status}` : ''}
        `.trim();

      case 'transaction_refunds':
        return `
Transaction: ${row.transaction_id}
Merchant: ${row.merchant_display_name}
Type: ${row.transaction_type_name}
Status: ${row.txn_status_name}
Payment Mode: ${row.payment_mode_name}
Amount: ${row.amount}
Response Code: ${row.acquirer_response_code}
Response Message: ${row.acquirer_response_description}
Completion Time: ${row.time_to_complete}

Transaction Details:
This ${row.transaction_type_name} transaction for ${row.merchant_display_name} had status: ${row.txn_status_name}
Payment Method: ${row.payment_mode_name}
Acquirer Response: ${row.acquirer_response_code} - ${row.acquirer_response_description}
Transaction Response: ${row.transaction_response_message}
Business Category: ${row.business_technical_decline || 'Not specified'}
        `.trim();

      default:
        // Generic content creation
        const contentParts = Object.entries(row)
          .filter(([key, value]) => value && value.toString().trim())
          .map(([key, value]) => `${key}: ${value}`)
          .join('\n');
        
        return `Document Type: ${documentType}\n${contentParts}`;
    }
  }

  createDocumentMetadata(row, documentType, index, filePath) {
    const baseMetadata = {
      documentType,
      sourceFile: path.basename(filePath),
      recordIndex: index,
      ingestedAt: new Date().toISOString()
    };

    switch (documentType) {
      case 'support_data':
        return {
          ...baseMetadata,
          caseNumber: row['Case Number'],
          category: row.Category,
          company: row['Corporate Name'],
          date: row['Date/Time'],
          isResolved: !!row.Resolution,
          severity: this.determineSeverity(row.Subject),
          issueType: this.determineIssueType(row.Subject)
        };

      case 'settlement_data':
        return {
          ...baseMetadata,
          transactionId: row.transaction_id,
          merchant: row.merchant_display_name,
          status: row.txn_status_name,
          paymentMode: row.payment_mode_name,
          amount: parseFloat(row.amount) || 0,
          acquirer: row.acquirer_name
        };

      case 'transaction_refunds':
        return {
          ...baseMetadata,
          transactionId: row.transaction_id,
          merchant: row.merchant_display_name,
          transactionType: row.transaction_type_name,
          status: row.txn_status_name,
          paymentMode: row.payment_mode_name,
          amount: parseFloat(row.amount) || 0,
          responseCode: row.acquirer_response_code,
          category: row.category
        };

      default:
        return baseMetadata;
    }
  }

  determineSeverity(subject) {
    if (!subject) return 'medium';
    
    const subjectLower = subject.toLowerCase();
    if (subjectLower.includes('urgent') || subjectLower.includes('critical')) {
      return 'high';
    }
    if (subjectLower.includes('failed') || subjectLower.includes('error')) {
      return 'high';
    }
    if (subjectLower.includes('spike') || subjectLower.includes('drop')) {
      return 'medium';
    }
    return 'low';
  }

  determineIssueType(subject) {
    if (!subject) return 'general';
    
    const subjectLower = subject.toLowerCase();
    if (subjectLower.includes('tokenization')) return 'tokenization';
    if (subjectLower.includes('settlement')) return 'settlement';
    if (subjectLower.includes('transaction') || subjectLower.includes('txn')) return 'transaction';
    if (subjectLower.includes('auth')) return 'authentication';
    if (subjectLower.includes('refund')) return 'refund';
    if (subjectLower.includes('api')) return 'api';
    if (subjectLower.includes('integration')) return 'integration';
    
    return 'general';
  }

  async ingestAllData() {
    try {
      console.log('🚀 Starting data ingestion process...');
      
      await this.ragSystem.initialize();
      
      console.log('Im here alone');
      // Clear existing data
      console.log('🗑️ Clearing existing vector store...');
      await this.ragSystem.clearIndex();
      console.log('✅ Vector store cleared');
      
      // Only process the specific files for Pine Labs support
      const dataFiles = [
        {
          file: 'Support Data(Sheet1).csv',
          type: 'support_data'
        },
        {
          file: 'settlement_data.csv',
          type: 'settlement_data'
        }
        // Removed txn_refunds.csv to prevent memory issues
      ];

      let totalDocuments = 0;
      const maxDocumentsPerBatch = 100; // Process in smaller batches

      for (const { file, type } of dataFiles) {
        const filePath = path.resolve(this.dataPath, file);
        
        if (!fs.existsSync(filePath)) {
          console.log(`⚠️ File not found: ${filePath}, skipping...`);
          continue;
        }

        console.log(`📁 Processing ${file} as ${type}...`);
        
        try {
          const documents = await this.processCSVFile(filePath, type);
          console.log(`📊 Processing ${documents.length} documents in batches of ${maxDocumentsPerBatch}`);
          
          // Process documents in smaller batches to prevent memory issues
          for (let i = 0; i < documents.length; i += maxDocumentsPerBatch) {
            const batch = documents.slice(i, i + maxDocumentsPerBatch);
            console.log(`🔄 Processing batch ${Math.floor(i/maxDocumentsPerBatch) + 1}/${Math.ceil(documents.length/maxDocumentsPerBatch)} (${batch.length} docs)...`);
            
            const chunksIngested = await this.ragSystem.ingestDocuments(batch);
            totalDocuments += batch.length;
            
            // Force garbage collection if available
            if (global.gc) {
              global.gc();
              console.log('🧠 Forced garbage collection');
            }
            
            // Small delay to prevent overwhelming the system
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
          
          console.log(`✅ Successfully processed all ${documents.length} documents from ${file}`);
          
        } catch (error) {
          console.error(`❌ Failed to process ${file}:`, error);
        }
      }

      // Get final stats
      const stats = await this.ragSystem.getIndexStats();
      
      console.log('🎉 Data ingestion completed!');
      console.log(`📊 Total documents processed: ${totalDocuments}`);
      console.log(`📊 Vector store stats:`, stats);
      
      return {
        success: true,
        totalDocuments,
        stats
      };
      
    } catch (error) {
      console.error('❌ Data ingestion failed:', error);
      throw error;
    }
  }

  async ingestSingleFile(filePath, documentType) {
    try {
      await this.ragSystem.initialize();
      
      const documents = await this.processCSVFile(filePath, documentType);
      const chunksIngested = await this.ragSystem.ingestDocuments(documents);
      
      return {
        success: true,
        documentsProcessed: documents.length,
        chunksIngested
      };
      
    } catch (error) {
      console.error(`❌ Failed to ingest single file ${filePath}:`, error);
      throw error;
    }
  }
}

export default DataIngestionSystem;

// CLI usage
if (process.argv[2] === 'ingest') {
  const ingestionSystem = new DataIngestionSystem();
  
  ingestionSystem.ingestAllData()
    .then((result) => {
      console.log('✅ Ingestion completed successfully:', result);
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Ingestion failed:', error);
      process.exit(1);
    });
}
