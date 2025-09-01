import React, { useState } from 'react';

const AdminPanel = ({ onStatsUpdate }) => {
  const [isLoading, setIsLoading] = useState({
    clearCache: false,
    reingest: false,
    reinitialize: false
  });
  const [messages, setMessages] = useState([]);

  const addMessage = (type, text) => {
    const message = {
      id: Date.now(),
      type, // success, error, info, warning
      text,
      timestamp: new Date().toLocaleString()
    };
    
    setMessages(prev => [message, ...prev.slice(0, 9)]); // Keep last 10 messages
    
    // Auto-remove success messages after 5 seconds
    if (type === 'success') {
      setTimeout(() => {
        setMessages(prev => prev.filter(msg => msg.id !== message.id));
      }, 5000);
    }
  };

  const clearCache = async () => {
    setIsLoading(prev => ({ ...prev, clearCache: true }));
    
    try {
      const response = await fetch('/api/admin/clear-cache', { method: 'POST' });
      const result = await response.json();
      
      if (response.ok) {
        addMessage('success', '✅ Cache cleared successfully');
        if (onStatsUpdate) onStatsUpdate();
      } else {
        throw new Error(result.message || 'Failed to clear cache');
      }
    } catch (error) {
      addMessage('error', `❌ Failed to clear cache: ${error.message}`);
    } finally {
      setIsLoading(prev => ({ ...prev, clearCache: false }));
    }
  };

  const reingestData = async () => {
    setIsLoading(prev => ({ ...prev, reingest: true }));
    
    try {
      addMessage('info', '📥 Starting data re-ingestion...');
      
      const response = await fetch('/api/ingest-data', { method: 'POST' });
      const result = await response.json();
      
      if (response.ok) {
        addMessage('success', `✅ Data re-ingestion completed: ${result.result?.totalDocuments || 0} documents processed`);
        if (onStatsUpdate) onStatsUpdate();
      } else {
        throw new Error(result.message || 'Data ingestion failed');
      }
    } catch (error) {
      addMessage('error', `❌ Data re-ingestion failed: ${error.message}`);
    } finally {
      setIsLoading(prev => ({ ...prev, reingest: false }));
    }
  };

  const reinitializeSystem = async () => {
    if (!confirm('This will reinitialize the entire system including all agents. Continue?')) {
      return;
    }
    
    setIsLoading(prev => ({ ...prev, reinitialize: true }));
    
    try {
      addMessage('info', '🚀 Reinitializing system...');
      
      const response = await fetch('/api/initialize', { method: 'POST' });
      const result = await response.json();
      
      if (response.ok) {
        addMessage('success', '✅ System reinitialized successfully');
        
        // Also reingest data
        await reingestData();
        
        if (onStatsUpdate) onStatsUpdate();
      } else {
        throw new Error(result.message || 'System initialization failed');
      }
    } catch (error) {
      addMessage('error', `❌ System reinitialization failed: ${error.message}`);
    } finally {
      setIsLoading(prev => ({ ...prev, reinitialize: false }));
    }
  };

  const downloadSystemLogs = () => {
    const logData = {
      messages: messages,
      timestamp: new Date().toISOString(),
      systemInfo: {
        userAgent: navigator.userAgent,
        timestamp: Date.now()
      }
    };
    
    const blob = new Blob([JSON.stringify(logData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pine-labs-system-logs-${Date.now()}.json`;
    a.click();
    
    addMessage('info', '📁 System logs downloaded');
  };

  const getMessageAlert = (type) => {
    const alertTypes = {
      success: 'alert-success',
      error: 'alert-error',
      warning: 'alert-warning',
      info: 'alert-info'
    };
    return alertTypes[type] || 'alert-info';
  };

  return (
    <div>
      {/* Admin Actions */}
      <div className="card">
        <h2>⚙️ System Administration</h2>
        <p style={{ color: '#666', marginBottom: '30px' }}>
          Administrative controls for managing the Pine Labs AI Support System.
        </p>

        {/* Action Buttons */}
        <div className="grid grid-2">
          <div className="stat-card" style={{ textAlign: 'left' }}>
            <h3 style={{ color: '#667eea', marginBottom: '15px' }}>🗑️ Clear Cache</h3>
            <p style={{ color: '#666', fontSize: '0.9em', marginBottom: '15px' }}>
              Clear all cached solutions and processing history to free up memory.
            </p>
            <button 
              className="btn btn-secondary"
              onClick={clearCache}
              disabled={isLoading.clearCache}
              style={{ width: '100%' }}
            >
              {isLoading.clearCache ? (
                <>
                  <div className="spinner" style={{ width: '16px', height: '16px' }}></div>
                  Clearing...
                </>
              ) : (
                '🗑️ Clear All Caches'
              )}
            </button>
          </div>

          <div className="stat-card" style={{ textAlign: 'left' }}>
            <h3 style={{ color: '#26d0ce', marginBottom: '15px' }}>📥 Re-ingest Data</h3>
            <p style={{ color: '#666', fontSize: '0.9em', marginBottom: '15px' }}>
              Reload Pine Labs data into the vector database from source files.
            </p>
            <button 
              className="btn btn-success"
              onClick={reingestData}
              disabled={isLoading.reingest}
              style={{ width: '100%' }}
            >
              {isLoading.reingest ? (
                <>
                  <div className="spinner" style={{ width: '16px', height: '16px' }}></div>
                  Ingesting...
                </>
              ) : (
                '📥 Re-ingest Data'
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-2" style={{ marginTop: '20px' }}>
          <div className="stat-card" style={{ textAlign: 'left' }}>
            <h3 style={{ color: '#ff6b6b', marginBottom: '15px' }}>🚀 Reinitialize System</h3>
            <p style={{ color: '#666', fontSize: '0.9em', marginBottom: '15px' }}>
              Completely restart all AI agents and reload the system configuration.
            </p>
            <button 
              className="btn btn-danger"
              onClick={reinitializeSystem}
              disabled={isLoading.reinitialize}
              style={{ width: '100%' }}
            >
              {isLoading.reinitialize ? (
                <>
                  <div className="spinner" style={{ width: '16px', height: '16px' }}></div>
                  Reinitializing...
                </>
              ) : (
                '🚀 Reinitialize System'
              )}
            </button>
          </div>

          <div className="stat-card" style={{ textAlign: 'left' }}>
            <h3 style={{ color: '#ffc107', marginBottom: '15px' }}>📁 Download Logs</h3>
            <p style={{ color: '#666', fontSize: '0.9em', marginBottom: '15px' }}>
              Export system logs and admin messages for debugging and analysis.
            </p>
            <button 
              className="btn btn-secondary"
              onClick={downloadSystemLogs}
              style={{ width: '100%' }}
            >
              📁 Download System Logs
            </button>
          </div>
        </div>
      </div>

      {/* System Information */}
      <div className="card">
        <h3>ℹ️ System Information</h3>
        
        <div className="grid grid-2" style={{ marginTop: '20px' }}>
          <div>
            <h4>Application Details:</h4>
            <ul style={{ marginTop: '8px', paddingLeft: '20px', fontSize: '0.9em', color: '#666' }}>
              <li>Version: 1.0.0</li>
              <li>Framework: Mastra + React</li>
              <li>Database: Pinecone Vector DB</li>
              <li>AI Model: GPT-4o-mini</li>
              <li>Environment: {process.env.NODE_ENV || 'development'}</li>
            </ul>
          </div>
          
          <div>
            <h4>Agent Architecture:</h4>
            <ul style={{ marginTop: '8px', paddingLeft: '20px', fontSize: '0.9em', color: '#666' }}>
              <li>🤖 Master Orchestrator</li>
              <li>🔐 Tokenization Agent</li>
              <li>💰 Settlement Agent</li>
              <li>💳 Transaction Agent</li>
              <li>🧠 RAG Knowledge System</li>
            </ul>
          </div>
        </div>

        <div style={{ marginTop: '25px' }}>
          <h4>Data Sources:</h4>
          <div className="grid grid-3" style={{ marginTop: '10px' }}>
            <div className="stat-card">
              <span className="stat-number" style={{ fontSize: '1.5em', color: '#667eea' }}>1443</span>
              <div className="stat-label">Support Cases</div>
            </div>
            <div className="stat-card">
              <span className="stat-number" style={{ fontSize: '1.5em', color: '#26d0ce' }}>~2000</span>
              <div className="stat-label">Settlement Records</div>
            </div>
            <div className="stat-card">
              <span className="stat-number" style={{ fontSize: '1.5em', color: '#ffc107' }}>~1500</span>
              <div className="stat-label">Transaction Records</div>
            </div>
          </div>
        </div>
      </div>

      {/* Admin Messages Log */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3>📋 Admin Messages</h3>
          <button 
            className="btn btn-secondary"
            onClick={() => setMessages([])}
            style={{ padding: '8px 16px', fontSize: '14px' }}
            disabled={messages.length === 0}
          >
            🗑️ Clear Messages
          </button>
        </div>

        {messages.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <div style={{ fontSize: '3em', marginBottom: '20px', opacity: 0.3 }}>
              📋
            </div>
            <p style={{ color: '#666' }}>
              No admin messages yet. Perform an administrative action to see status messages here.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {messages.map((message) => (
              <div key={message.id} className={`alert ${getMessageAlert(message.type)}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <span>{message.text}</span>
                  <span style={{ fontSize: '0.8em', opacity: 0.7, whiteSpace: 'nowrap', marginLeft: '15px' }}>
                    {message.timestamp}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Warnings and Disclaimers */}
      <div className="alert alert-warning">
        <strong>⚠️ Important Notes:</strong>
        <ul style={{ marginTop: '10px', paddingLeft: '20px' }}>
          <li><strong>Reinitialize System:</strong> This will restart all agents and clear cached solutions</li>
          <li><strong>Re-ingest Data:</strong> This will reload all data from source files and may take several minutes</li>
          <li><strong>Clear Cache:</strong> This will remove all cached solutions, requiring regeneration for similar issues</li>
          <li><strong>Production Use:</strong> Test admin operations in development before using in production</li>
        </ul>
      </div>
    </div>
  );
};

export default AdminPanel;
