import React, { useState } from 'react';

const SolutionDisplay = ({ solution }) => {
  const [copying, setCopying] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState(false);

  if (!solution) {
    return (
      <div className="card">
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <h2>💡 Solution Display</h2>
          <p style={{ color: '#666', fontSize: '1.1em', marginTop: '20px' }}>
            Submit an issue in the "Submit Issue" tab to see AI-generated solutions here.
          </p>
          <div style={{ fontSize: '4em', margin: '30px 0', opacity: 0.3 }}>
            🤖
          </div>
          <p style={{ color: '#888', fontSize: '0.9em' }}>
            Our specialized AI agents are ready to help with tokenization, settlement, and transaction issues.
          </p>
        </div>
      </div>
    );
  }

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopying(true);
      setTimeout(() => setCopying(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const formatSolution = (solutionText) => {
    // Split solution into sections for better readability
    const sections = solutionText.split(/\n\s*\n/);
    
    return sections.map((section, index) => {
      // Check if section contains code (has backticks or specific patterns)
      if (section.includes('```') || section.includes('curl -X') || section.includes('POST /') || section.includes('GET /')) {
        const codeMatch = section.match(/```[\s\S]*?```/g);
        if (codeMatch) {
          return (
            <div key={index}>
              {section.split(/```[\s\S]*?```/).map((text, i) => (
                <div key={i}>
                  {text && <p style={{ marginBottom: '15px' }}>{text}</p>}
                  {codeMatch[i] && (
                    <div style={{ position: 'relative', marginBottom: '20px' }}>
                      <pre style={{ 
                        background: '#1e1e1e', 
                        color: '#d4d4d4', 
                        padding: '20px', 
                        borderRadius: '8px',
                        overflow: 'auto',
                        fontSize: '14px'
                      }}>
                        {codeMatch[i].replace(/```\w*\n?/g, '').replace(/```$/g, '')}
                      </pre>
                      <button 
                        className="btn btn-secondary"
                        style={{ 
                          position: 'absolute', 
                          top: '10px', 
                          right: '10px',
                          padding: '5px 10px',
                          fontSize: '12px'
                        }}
                        onClick={() => copyToClipboard(codeMatch[i].replace(/```\w*\n?/g, '').replace(/```$/g, ''))}
                      >
                        {copying ? '✓' : '📋'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          );
        }
      }
      
      // Regular text section
      return (
        <div key={index} style={{ marginBottom: '20px' }}>
          {section.split('\n').map((line, lineIndex) => {
            if (line.startsWith('**') && line.endsWith('**')) {
              return <h3 key={lineIndex} style={{ color: '#667eea', margin: '20px 0 10px 0' }}>
                {line.replace(/\*\*/g, '')}
              </h3>;
            }
            if (line.startsWith('# ')) {
              return <h2 key={lineIndex} style={{ color: '#333', margin: '25px 0 15px 0' }}>
                {line.substring(2)}
              </h2>;
            }
            if (line.startsWith('## ')) {
              return <h3 key={lineIndex} style={{ color: '#667eea', margin: '20px 0 10px 0' }}>
                {line.substring(3)}
              </h3>;
            }
            if (line.startsWith('- ')) {
              return <li key={lineIndex} style={{ margin: '5px 0', paddingLeft: '10px' }}>
                {line.substring(2)}
              </li>;
            }
            if (line.trim()) {
              return <p key={lineIndex} style={{ margin: '10px 0', lineHeight: '1.6' }}>
                {line}
              </p>;
            }
            return <br key={lineIndex} />;
          })}
        </div>
      );
    });
  };

  const getConfidenceLevel = (confidence) => {
    if (confidence >= 0.8) return { level: 'high', color: '#26d0ce', label: 'High Confidence' };
    if (confidence >= 0.6) return { level: 'medium', color: '#ffc107', label: 'Medium Confidence' };
    return { level: 'low', color: '#ff6b6b', label: 'Low Confidence' };
  };

  const confidenceInfo = getConfidenceLevel(solution.confidence || 0);

  const giveFeedback = (isHelpful) => {
    setFeedbackGiven(true);
    // In a real app, you'd send this feedback to your analytics system
    console.log(`Solution feedback: ${isHelpful ? 'helpful' : 'not helpful'}`, solution.solutionId);
  };

  return (
    <div>
      <div className="solution-card">
        <div className="solution-header">
          <div>
            <h2 className="solution-title">
              🤖 AI Solution from {solution.agentType || 'Pine Labs Agent'}
            </h2>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <span 
              className="confidence-badge"
              style={{ 
                background: `${confidenceInfo.color}20`,
                color: confidenceInfo.color,
                border: `1px solid ${confidenceInfo.color}30`
              }}
            >
              {confidenceInfo.label}
            </span>
            {solution.fromCache && (
              <span className="confidence-badge" style={{ 
                background: '#e3f2fd',
                color: '#1976d2'
              }}>
                💾 Cached
              </span>
            )}
          </div>
        </div>

        <div className="solution-meta">
          <span>
            <strong>Solution ID:</strong> {solution.solutionId || solution.issueId}
          </span>
          <span>
            <strong>Estimated Fix Time:</strong> {solution.estimatedResolutionTime || 'Unknown'}
          </span>
          <span>
            <strong>Confidence:</strong> {Math.round((solution.confidence || 0) * 100)}%
          </span>
          {solution.metadata?.generatedAt && (
            <span>
              <strong>Generated:</strong> {new Date(solution.metadata.generatedAt).toLocaleString()}
            </span>
          )}
        </div>

        <div className="solution-content">
          {formatSolution(solution.solution)}
        </div>

        {/* Action Buttons */}
        <div style={{ 
          marginTop: '30px', 
          paddingTop: '20px', 
          borderTop: '1px solid #eee',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px'
        }}>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button 
              className="btn btn-secondary"
              onClick={() => copyToClipboard(solution.solution)}
            >
              📋 Copy Solution
            </button>
            
            <button 
              className="btn btn-secondary"
              onClick={() => {
                const data = {
                  solutionId: solution.solutionId,
                  agent: solution.agentType,
                  confidence: solution.confidence,
                  solution: solution.solution,
                  timestamp: new Date().toISOString()
                };
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `pine-labs-solution-${solution.solutionId}.json`;
                a.click();
              }}
            >
              💾 Download
            </button>
          </div>

          {/* Feedback Section */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            {!feedbackGiven ? (
              <>
                <span style={{ fontSize: '0.9em', color: '#666' }}>Was this solution helpful?</span>
                <button 
                  className="btn btn-success"
                  style={{ padding: '8px 16px', fontSize: '14px' }}
                  onClick={() => giveFeedback(true)}
                >
                  👍 Yes
                </button>
                <button 
                  className="btn btn-secondary"
                  style={{ padding: '8px 16px', fontSize: '14px' }}
                  onClick={() => giveFeedback(false)}
                >
                  👎 No
                </button>
              </>
            ) : (
              <span style={{ color: '#26d0ce', fontSize: '0.9em' }}>
                ✅ Thank you for your feedback!
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Additional Information */}
      {solution.orchestratorMetadata && (
        <div className="card" style={{ marginTop: '20px' }}>
          <h3>🔍 Processing Details</h3>
          <div className="grid grid-2" style={{ marginTop: '15px' }}>
            <div>
              <strong>Routing Decision:</strong>
              <ul style={{ marginTop: '8px', paddingLeft: '20px' }}>
                <li>Agent: {solution.orchestratorMetadata.routingDecision?.category || 'Unknown'}</li>
                <li>Confidence: {Math.round((solution.orchestratorMetadata.routingDecision?.confidence || 0) * 100)}%</li>
                <li>Reasoning: {solution.orchestratorMetadata.routingDecision?.reasoning || 'Not available'}</li>
              </ul>
            </div>
            <div>
              <strong>Processing Metrics:</strong>
              <ul style={{ marginTop: '8px', paddingLeft: '20px' }}>
                <li>Processing Time: {solution.orchestratorMetadata.processingTime || 'Unknown'}ms</li>
                <li>Agent Used: {solution.orchestratorMetadata.agentUsed || 'Unknown'}</li>
                <li>Context Used: {solution.metadata?.contextUsed || 0} sources</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Related Actions */}
      <div className="alert alert-info" style={{ marginTop: '20px' }}>
        <strong>Next Steps:</strong>
        <ul style={{ marginTop: '10px', paddingLeft: '20px' }}>
          <li>Test the provided solution in your development environment</li>
          <li>Search our knowledge base for related issues using the "Search KB" tab</li>
          <li>If the issue persists, try submitting with more specific details</li>
          <li>For complex issues, consider contacting Pine Labs technical support directly</li>
        </ul>
      </div>
    </div>
  );
};

export default SolutionDisplay;
