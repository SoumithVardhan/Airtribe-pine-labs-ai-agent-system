import React, { useState, useEffect } from 'react';
import IssueSubmission from './components/IssueSubmission';
import SystemStatus from './components/SystemStatus';
import SolutionDisplay from './components/SolutionDisplay';
import KnowledgeSearch from './components/KnowledgeSearch';
import AdminPanel from './components/AdminPanel';

const App = () => {
  const [activeTab, setActiveTab] = useState('submit');
  const [systemInitialized, setSystemInitialized] = useState(false);
  const [currentSolution, setCurrentSolution] = useState(null);
  const [systemStats, setSystemStats] = useState(null);

  useEffect(() => {
    // Check system health on component mount
    checkSystemHealth();
    
    // Poll for system stats every 30 seconds
    const interval = setInterval(fetchSystemStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const checkSystemHealth = async () => {
    try {
      const response = await fetch('/api/health');
      const data = await response.json();
      
      if (data.status === 'ok' && data.orchestrator?.status === 'healthy') {
        setSystemInitialized(true);
      }
    } catch (error) {
      console.error('Health check failed:', error);
      setSystemInitialized(false);
    }
  };

  const fetchSystemStats = async () => {
    try {
      const response = await fetch('/api/stats');
      if (response.ok) {
        const data = await response.json();
        setSystemStats(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const initializeSystem = async () => {
    try {
      setSystemInitialized('initializing');
      
      // Initialize system
      const initResponse = await fetch('/api/initialize', { method: 'POST' });
      if (!initResponse.ok) throw new Error('System initialization failed');
      
      // Ingest data
      const ingestResponse = await fetch('/api/ingest-data', { method: 'POST' });
      if (!ingestResponse.ok) throw new Error('Data ingestion failed');
      
      setSystemInitialized(true);
      await fetchSystemStats();
      
    } catch (error) {
      console.error('System initialization failed:', error);
      setSystemInitialized(false);
      alert('System initialization failed: ' + error.message);
    }
  };

  const handleSolutionReceived = (solution) => {
    setCurrentSolution(solution);
    setActiveTab('solution');
  };

  if (systemInitialized === 'initializing') {
    return (
      <div className="container">
        <div className="header">
          <h1>🚀 Pine Labs AI Support</h1>
          <p>Initializing system...</p>
        </div>
        
        <div className="card">
          <div className="loading">
            <div className="spinner"></div>
          </div>
          <div style={{ textAlign: 'center', marginTop: '20px' }}>
            <p>Setting up AI agents and ingesting data...</p>
            <p style={{ fontSize: '0.9em', color: '#666', marginTop: '10px' }}>
              This may take a few minutes on first startup.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!systemInitialized) {
    return (
      <div className="container">
        <div className="header">
          <h1>🤖 Pine Labs AI Support</h1>
          <p>Intelligent developer support with specialized AI agents</p>
        </div>
        
        <div className="card">
          <div style={{ textAlign: 'center' }}>
            <h2>Welcome to Pine Labs AI Support System</h2>
            <p style={{ margin: '20px 0', color: '#666' }}>
              This system uses AI agents specialized in tokenization, settlement, and transaction issues
              to provide instant, accurate solutions to your Pine Labs integration problems.
            </p>
            
            <div className="alert alert-info">
              <strong>System Features:</strong>
              <ul style={{ textAlign: 'left', marginTop: '10px', paddingLeft: '20px' }}>
                <li>🔐 <strong>Tokenization Agent</strong> - Handles PCI compliance, token validation issues</li>
                <li>💰 <strong>Settlement Agent</strong> - Manages payment settlements, refunds, reconciliation</li>
                <li>💳 <strong>Transaction Agent</strong> - Resolves auth failures, capture issues, network errors</li>
                <li>🧠 <strong>RAG Knowledge Base</strong> - Learns from 1400+ historical support cases</li>
                <li>⚡ <strong>Instant Solutions</strong> - Get code examples, step-by-step fixes</li>
              </ul>
            </div>
            
            <button 
              className="btn btn-success"
              onClick={initializeSystem}
              style={{ fontSize: '18px', padding: '16px 32px' }}
            >
              🚀 Initialize System & Load Data
            </button>
            
            <p style={{ fontSize: '0.9em', color: '#666', marginTop: '15px' }}>
              This will set up the AI agents and ingest Pine Labs support data
            </p>
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'submit', label: '📝 Submit Issue', component: IssueSubmission },
    { id: 'solution', label: '💡 Solution', component: SolutionDisplay },
    { id: 'search', label: '🔍 Search KB', component: KnowledgeSearch },
    { id: 'status', label: '📊 System Status', component: SystemStatus },
    { id: 'admin', label: '⚙️ Admin', component: AdminPanel }
  ];

  return (
    <div className="container">
      <div className="header">
        <h1>🤖 Pine Labs AI Support</h1>
        <p>Get instant solutions from specialized AI agents</p>
      </div>

      {/* System Status Banner */}
      {systemStats && (
        <div className="alert alert-success" style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>
              <strong>System Status:</strong> ✅ Operational | 
              <strong> Agents:</strong> {systemStats.orchestrator?.totalAgents || 0} Active | 
              <strong> Cache:</strong> {systemStats.orchestrator?.cacheSize || 0} entries
            </span>
            <span style={{ fontSize: '0.9em' }}>
              Uptime: {Math.floor((systemStats.uptime || 0) / 60)}m
            </span>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="tabs">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'submit' && (
          <IssueSubmission onSolutionReceived={handleSolutionReceived} />
        )}
        
        {activeTab === 'solution' && (
          <SolutionDisplay solution={currentSolution} />
        )}
        
        {activeTab === 'search' && (
          <KnowledgeSearch />
        )}
        
        {activeTab === 'status' && (
          <SystemStatus systemStats={systemStats} onStatsUpdate={setSystemStats} />
        )}
        
        {activeTab === 'admin' && (
          <AdminPanel onStatsUpdate={fetchSystemStats} />
        )}
      </div>
    </div>
  );
};

export default App;
