import React, { useState, useEffect } from 'react';

const SystemStatus = ({ systemStats, onStatsUpdate }) => {
  const [processingHistory, setProcessingHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        fetchProcessingHistory();
        if (onStatsUpdate) {
          onStatsUpdate();
        }
      }, 10000); // Refresh every 10 seconds

      return () => clearInterval(interval);
    }
  }, [autoRefresh, onStatsUpdate]);

  useEffect(() => {
    fetchProcessingHistory();
  }, []);

  const fetchProcessingHistory = async () => {
    try {
      setLoadingHistory(true);
      const response = await fetch('/api/issues/status/all');
      
      if (response.ok) {
        const result = await response.json();
        setProcessingHistory(result.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch processing history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      processing: { class: 'status-processing', label: '🔄 Processing', color: '#ffc107' },
      completed: { class: 'status-completed', label: '✅ Completed', color: '#26d0ce' },
      failed: { class: 'status-failed', label: '❌ Failed', color: '#ff6b6b' }
    };

    const config = statusConfig[status] || statusConfig.processing;
    return (
      <span className={`status-indicator ${config.class}`}>
        {config.label}
      </span>
    );
  };

  const formatDuration = (startTime, endTime) => {
    const duration = (endTime || Date.now()) - startTime;
    if (duration < 1000) return `${duration}ms`;
    if (duration < 60000) return `${(duration / 1000).toFixed(1)}s`;
    return `${(duration / 60000).toFixed(1)}m`;
  };

  const getAgentIcon = (agentType) => {
    const icons = {
      TokenizationAgent: '🔐',
      SettlementAgent: '💰',
      TransactionAgent: '💳',
      GeneralSupport: '🤖',
      FallbackSupport: '⚠️'
    };
    return icons[agentType] || '🤖';
  };

  if (!systemStats) {
    return (
      <div className="card">
        <div className="loading">
          <div className="spinner"></div>
        </div>
        <p style={{ textAlign: 'center', marginTop: '20px' }}>
          Loading system status...
        </p>
      </div>
    );
  }

  const completedIssues = processingHistory.filter(item => item.status === 'completed').length;
  const failedIssues = processingHistory.filter(item => item.status === 'failed').length;
  const processingIssues = processingHistory.filter(item => item.status === 'processing').length;

  return (
    <div>
      {/* System Overview */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2>📊 System Status</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9em' }}>
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
              />
              Auto-refresh
            </label>
            <button 
              className="btn btn-secondary"
              onClick={() => {
                fetchProcessingHistory();
                if (onStatsUpdate) onStatsUpdate();
              }}
              style={{ padding: '8px 16px', fontSize: '14px' }}
            >
              🔄 Refresh
            </button>
          </div>
        </div>

        {/* System Metrics */}
        <div className="grid grid-3">
          <div className="stat-card">
            <span className="stat-number">{systemStats.orchestrator?.totalAgents || 0}</span>
            <div className="stat-label">Active Agents</div>
          </div>
          
          <div className="stat-card">
            <span className="stat-number">{systemStats.orchestrator?.cacheSize || 0}</span>
            <div className="stat-label">Cached Solutions</div>
          </div>
          
          <div className="stat-card">
            <span className="stat-number">{systemStats.rag?.totalVectorCount || 0}</span>
            <div className="stat-label">Knowledge Vectors</div>
          </div>
        </div>

        {/* Processing Statistics */}
        <div className="grid grid-3" style={{ marginTop: '20px' }}>
          <div className="stat-card">
            <span className="stat-number" style={{ color: '#26d0ce' }}>{completedIssues}</span>
            <div className="stat-label">Completed Issues</div>
          </div>
          
          <div className="stat-card">
            <span className="stat-number" style={{ color: '#ffc107' }}>{processingIssues}</span>
            <div className="stat-label">Processing</div>
          </div>
          
          <div className="stat-card">
            <span className="stat-number" style={{ color: '#ff6b6b' }}>{failedIssues}</span>
            <div className="stat-label">Failed Issues</div>
          </div>
        </div>

        {/* System Health */}
        <div style={{ marginTop: '25px' }}>
          <h3 style={{ marginBottom: '15px' }}>🏥 System Health</h3>
          <div className="grid grid-2">
            <div>
              <h4>Available Agents:</h4>
              <ul style={{ marginTop: '8px', paddingLeft: '20px' }}>
                {systemStats.orchestrator?.availableAgents?.map(agent => (
                  <li key={agent}>
                    {getAgentIcon(agent)} {agent.replace('Agent', '')} Agent
                  </li>
                )) || <li>No agents available</li>}
              </ul>
            </div>
            <div>
              <h4>System Metrics:</h4>
              <ul style={{ marginTop: '8px', paddingLeft: '20px' }}>
                <li>Uptime: {Math.floor((systemStats.uptime || 0) / 60)} minutes</li>
                <li>Memory Usage: {((systemStats.memory?.used || 0) / 1024 / 1024).toFixed(0)} MB</li>
                <li>Queue Size: {systemStats.orchestrator?.processingQueueSize || 0}</li>
                <li>Status: {systemStats.orchestrator?.systemStatus || 'Unknown'}</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Processing History */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3>📋 Recent Processing History</h3>
          {loadingHistory && (
            <div className="spinner" style={{ width: '20px', height: '20px' }}></div>
          )}
        </div>

        {processingHistory.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <div style={{ fontSize: '3em', marginBottom: '20px', opacity: 0.3 }}>
              📋
            </div>
            <p style={{ color: '#666' }}>
              No processing history available. Submit an issue to see processing details here.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {processingHistory
              .sort((a, b) => b.startTime - a.startTime)
              .slice(0, 10)
              .map((item, index) => (
                <div key={index} className="solution-card" style={{ padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                    <div>
                      <h4 style={{ margin: 0, color: '#333' }}>
                        {item.issue?.description?.substring(0, 60)}...
                      </h4>
                      <p style={{ margin: '5px 0', color: '#666', fontSize: '0.9em' }}>
                        Issue ID: {item.issue?.id}
                      </p>
                    </div>
                    {getStatusBadge(item.status)}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', fontSize: '0.9em', color: '#666' }}>
                    <div>
                      <strong>Started:</strong> {new Date(item.startTime).toLocaleString()}
                    </div>
                    
                    {item.completedTime && (
                      <div>
                        <strong>Completed:</strong> {new Date(item.completedTime).toLocaleString()}
                      </div>
                    )}
                    
                    {item.failedTime && (
                      <div>
                        <strong>Failed:</strong> {new Date(item.failedTime).toLocaleString()}
                      </div>
                    )}
                    
                    <div>
                      <strong>Duration:</strong> {formatDuration(item.startTime, item.completedTime || item.failedTime)}
                    </div>
                    
                    {item.solution?.agentType && (
                      <div>
                        <strong>Agent:</strong> {getAgentIcon(item.solution.agentType)} {item.solution.agentType}
                      </div>
                    )}
                    
                    {item.solution?.confidence && (
                      <div>
                        <strong>Confidence:</strong> {Math.round(item.solution.confidence * 100)}%
                      </div>
                    )}
                  </div>

                  {item.error && (
                    <div className="alert alert-error" style={{ marginTop: '15px', padding: '10px', fontSize: '0.9em' }}>
                      <strong>Error:</strong> {item.error}
                    </div>
                  )}

                  {item.issue?.errorCode && (
                    <div style={{ marginTop: '10px' }}>
                      <code style={{ fontSize: '0.8em', background: '#f8f9fa', padding: '4px 8px', borderRadius: '4px' }}>
                        {item.issue.errorCode}
                      </code>
                    </div>
                  )}
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Performance Metrics */}
      <div className="card">
        <h3>⚡ Performance Metrics</h3>
        
        {processingHistory.length > 0 && (
          <div className="grid grid-2" style={{ marginTop: '20px' }}>
            <div>
              <h4>Success Rate:</h4>
              <div style={{ fontSize: '2em', color: '#26d0ce', fontWeight: 'bold' }}>
                {processingHistory.length > 0 
                  ? Math.round((completedIssues / processingHistory.length) * 100)
                  : 0}%
              </div>
              <p style={{ color: '#666', fontSize: '0.9em', marginTop: '5px' }}>
                {completedIssues} of {processingHistory.length} issues resolved successfully
              </p>
            </div>
            
            <div>
              <h4>Average Response Time:</h4>
              <div style={{ fontSize: '2em', color: '#667eea', fontWeight: 'bold' }}>
                {processingHistory.filter(item => item.completedTime).length > 0
                  ? (processingHistory
                      .filter(item => item.completedTime)
                      .reduce((sum, item) => sum + (item.completedTime - item.startTime), 0) / 
                     processingHistory.filter(item => item.completedTime).length / 1000).toFixed(1)
                  : 0}s
              </div>
              <p style={{ color: '#666', fontSize: '0.9em', marginTop: '5px' }}>
                Average time to generate solutions
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SystemStatus;
