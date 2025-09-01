import React, { useState } from 'react';

const IssueSubmission = ({ onSolutionReceived }) => {
  const [formData, setFormData] = useState({
    description: '',
    errorCode: '',
    merchantId: '',
    transactionVolume: '',
    amount: '',
    urgency: 'medium'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.description.trim()) {
      setError('Please describe the issue you\'re experiencing');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const payload = {
        description: formData.description.trim(),
        errorCode: formData.errorCode.trim() || null,
        merchantId: formData.merchantId.trim() || null,
        context: {
          transactionVolume: formData.transactionVolume ? parseInt(formData.transactionVolume) : undefined,
          amount: formData.amount ? parseFloat(formData.amount) : undefined,
          urgency: formData.urgency
        }
      };

      const response = await fetch('/api/issues', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to process issue');
      }

      // Clear form
      setFormData({
        description: '',
        errorCode: '',
        merchantId: '',
        transactionVolume: '',
        amount: '',
        urgency: 'medium'
      });

      // Pass solution to parent component
      onSolutionReceived(result.data);
      
    } catch (err) {
      setError(err.message);
      console.error('Issue submission failed:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const exampleIssues = [
    {
      title: "Tokenization Failure",
      description: "URGENT- Clarification required on {TOKENIZATION FAILED} SR failure reason. Merchant experiencing token validation issues.",
      errorCode: "TOKENIZATION_FAILED"
    },
    {
      title: "Settlement Issue", 
      description: "Settlement failed for multiple transactions. Refund amounts not matching expected values. Need immediate resolution.",
      errorCode: "SETTLEMENT_ERROR"
    },
    {
      title: "Transaction Authentication",
      description: "Spike observed in SR Failure reason- TRANSACTION FAILED DUE TO LATE AUTH. Multiple merchants affected.",
      errorCode: "AUTH_TIMEOUT"
    }
  ];

  return (
    <div className="card">
      <h2>🎯 Submit Your Pine Labs Issue</h2>
      <p style={{ color: '#666', marginBottom: '30px' }}>
        Describe your Pine Labs integration issue and get instant AI-powered solutions from our specialized agents.
      </p>

      {error && (
        <div className="alert alert-error">
          <strong>Error:</strong> {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="description">
            Issue Description* 
            <span style={{ fontSize: '0.9em', color: '#666', fontWeight: 'normal' }}>
              (Describe the problem you're experiencing)
            </span>
          </label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            className="form-input form-textarea"
            placeholder="Describe your Pine Labs issue in detail. Include error messages, steps to reproduce, and any relevant context..."
            rows={6}
            required
          />
        </div>

        <div className="grid grid-2">
          <div className="form-group">
            <label className="form-label" htmlFor="errorCode">
              Error Code
              <span style={{ fontSize: '0.9em', color: '#666', fontWeight: 'normal' }}>
                (if available)
              </span>
            </label>
            <input
              type="text"
              id="errorCode"
              name="errorCode"
              value={formData.errorCode}
              onChange={handleInputChange}
              className="form-input"
              placeholder="e.g., TOKENIZATION_FAILED, AUTH_TIMEOUT"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="merchantId">
              Merchant ID
              <span style={{ fontSize: '0.9em', color: '#666', fontWeight: 'normal' }}>
                (optional)
              </span>
            </label>
            <input
              type="text"
              id="merchantId"
              name="merchantId"
              value={formData.merchantId}
              onChange={handleInputChange}
              className="form-input"
              placeholder="Your Pine Labs merchant ID"
            />
          </div>
        </div>

        <div className="grid grid-3">
          <div className="form-group">
            <label className="form-label" htmlFor="transactionVolume">
              Transaction Volume
              <span style={{ fontSize: '0.9em', color: '#666', fontWeight: 'normal' }}>
                (per day)
              </span>
            </label>
            <input
              type="number"
              id="transactionVolume"
              name="transactionVolume"
              value={formData.transactionVolume}
              onChange={handleInputChange}
              className="form-input"
              placeholder="e.g., 1000"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="amount">
              Transaction Amount
              <span style={{ fontSize: '0.9em', color: '#666', fontWeight: 'normal' }}>
                (if relevant)
              </span>
            </label>
            <input
              type="number"
              id="amount"
              name="amount"
              value={formData.amount}
              onChange={handleInputChange}
              className="form-input"
              placeholder="e.g., 1500.00"
              step="0.01"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="urgency">
              Issue Urgency
            </label>
            <select
              id="urgency"
              name="urgency"
              value={formData.urgency}
              onChange={handleInputChange}
              className="form-input"
            >
              <option value="low">Low - General inquiry</option>
              <option value="medium">Medium - Standard issue</option>
              <option value="high">High - Business impacting</option>
              <option value="critical">Critical - Production down</option>
            </select>
          </div>
        </div>

        <div style={{ marginTop: '30px', textAlign: 'center' }}>
          <button 
            type="submit" 
            className="btn"
            disabled={isSubmitting}
            style={{ fontSize: '18px', padding: '16px 32px' }}
          >
            {isSubmitting ? (
              <>
                <div className="spinner" style={{ width: '20px', height: '20px' }}></div>
                Processing Issue...
              </>
            ) : (
              <>
                🚀 Get AI Solution
              </>
            )}
          </button>
        </div>
      </form>

      {/* Example Issues */}
      <div style={{ marginTop: '40px' }}>
        <h3 style={{ marginBottom: '20px', color: '#333' }}>💡 Example Issues</h3>
        <div className="grid grid-1">
          {exampleIssues.map((example, index) => (
            <div key={index} className="stat-card" style={{ textAlign: 'left', cursor: 'pointer' }}
                 onClick={() => setFormData(prev => ({
                   ...prev,
                   description: example.description,
                   errorCode: example.errorCode
                 }))}>
              <h4 style={{ color: '#667eea', marginBottom: '8px' }}>{example.title}</h4>
              <p style={{ fontSize: '0.9em', color: '#666' }}>{example.description}</p>
              {example.errorCode && (
                <code style={{ fontSize: '0.8em', marginTop: '8px', display: 'block' }}>
                  {example.errorCode}
                </code>
              )}
            </div>
          ))}
        </div>
        <p style={{ textAlign: 'center', fontSize: '0.9em', color: '#666', marginTop: '15px' }}>
          Click on any example to fill the form automatically
        </p>
      </div>
    </div>
  );
};

export default IssueSubmission;
