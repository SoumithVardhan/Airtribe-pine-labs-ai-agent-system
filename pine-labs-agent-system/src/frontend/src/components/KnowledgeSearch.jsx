import React, { useState } from 'react';

const KnowledgeSearch = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState(null);
  const [searchParams, setSearchParams] = useState({
    limit: 5,
    minRelevance: 0.3
  });

  const handleSearch = async (e) => {
    e.preventDefault();
    
    if (!searchQuery.trim()) {
      setError('Please enter a search query');
      return;
    }

    setIsSearching(true);
    setError(null);

    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          query: searchQuery.trim(),
          limit: searchParams.limit,
          minRelevance: searchParams.minRelevance
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Search failed');
      }

      setSearchResults(result.data || []);
      
    } catch (err) {
      setError(err.message);
      console.error('Search failed:', err);
    } finally {
      setIsSearching(false);
    }
  };

  const highlightText = (text, query) => {
    if (!query.trim()) return text;
    
    const words = query.toLowerCase().split(' ').filter(word => word.length > 2);
    let highlightedText = text;
    
    words.forEach(word => {
      const regex = new RegExp(`(${word})`, 'gi');
      highlightedText = highlightedText.replace(regex, '<mark>$1</mark>');
    });
    
    return { __html: highlightedText };
  };

  const getRelevanceColor = (score) => {
    if (score >= 0.8) return '#26d0ce';
    if (score >= 0.6) return '#ffc107';
    return '#ff6b6b';
  };

  const commonQueries = [
    'tokenization failed',
    'settlement issues',
    'transaction timeout',
    'authentication error',
    'refund problems',
    'API integration',
    'merchant configuration',
    'payment capture'
  ];

  return (
    <div>
      <div className="card">
        <h2>🔍 Knowledge Base Search</h2>
        <p style={{ color: '#666', marginBottom: '30px' }}>
          Search through 1400+ Pine Labs support cases and documentation to find solutions to similar issues.
        </p>

        <form onSubmit={handleSearch}>
          <div className="form-group">
            <label className="form-label" htmlFor="searchQuery">
              Search Query
            </label>
            <input
              type="text"
              id="searchQuery"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-input"
              placeholder="Search for issues, error codes, or solutions..."
              style={{ fontSize: '16px' }}
            />
          </div>

          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="limit">
                Max Results
              </label>
              <select
                id="limit"
                value={searchParams.limit}
                onChange={(e) => setSearchParams(prev => ({ ...prev, limit: parseInt(e.target.value) }))}
                className="form-input"
              >
                <option value={3}>3 results</option>
                <option value={5}>5 results</option>
                <option value={10}>10 results</option>
                <option value={15}>15 results</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="minRelevance">
                Minimum Relevance
              </label>
              <select
                id="minRelevance"
                value={searchParams.minRelevance}
                onChange={(e) => setSearchParams(prev => ({ ...prev, minRelevance: parseFloat(e.target.value) }))}
                className="form-input"
              >
                <option value={0.1}>Low (0.1)</option>
                <option value={0.3}>Medium (0.3)</option>
                <option value={0.5}>High (0.5)</option>
                <option value={0.7}>Very High (0.7)</option>
              </select>
            </div>
          </div>

          <div style={{ textAlign: 'center', margin: '20px 0' }}>
            <button 
              type="submit" 
              className="btn"
              disabled={isSearching}
              style={{ fontSize: '16px', padding: '12px 24px' }}
            >
              {isSearching ? (
                <>
                  <div className="spinner" style={{ width: '20px', height: '20px' }}></div>
                  Searching...
                </>
              ) : (
                <>
                  🔍 Search Knowledge Base
                </>
              )}
            </button>
          </div>
        </form>

        {error && (
          <div className="alert alert-error">
            <strong>Search Error:</strong> {error}
          </div>
        )}

        {/* Common Queries */}
        <div style={{ marginTop: '30px' }}>
          <h3 style={{ marginBottom: '15px', color: '#333' }}>💡 Common Searches</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {commonQueries.map((query, index) => (
              <button
                key={index}
                className="btn btn-secondary"
                style={{ 
                  fontSize: '14px', 
                  padding: '8px 16px',
                  background: 'rgba(255, 255, 255, 0.8)',
                  border: '1px solid rgba(102, 126, 234, 0.3)'
                }}
                onClick={() => setSearchQuery(query)}
              >
                {query}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Search Results */}
      {searchResults.length > 0 && (
        <div className="card">
          <h3>📋 Search Results ({searchResults.length} found)</h3>
          <p style={{ color: '#666', marginBottom: '25px' }}>
            Results are ranked by relevance to your search query: "{searchQuery}"
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {searchResults.map((result, index) => (
              <div key={index} className="solution-card" style={{ position: 'relative' }}>
                <div style={{ 
                  position: 'absolute', 
                  top: '15px', 
                  right: '15px',
                  background: getRelevanceColor(result.relevanceScore),
                  color: 'white',
                  padding: '4px 8px',
                  borderRadius: '12px',
                  fontSize: '12px',
                  fontWeight: '600'
                }}>
                  {Math.round(result.relevanceScore * 100)}% match
                </div>

                <div style={{ marginRight: '80px' }}>
                  <div style={{ 
                    fontSize: '0.9em', 
                    color: '#666', 
                    marginBottom: '10px',
                    display: 'flex',
                    gap: '15px',
                    flexWrap: 'wrap'
                  }}>
                    {result.metadata.documentType && (
                      <span>
                        <strong>Type:</strong> {result.metadata.documentType.replace('_', ' ')}
                      </span>
                    )}
                    {result.metadata.category && (
                      <span>
                        <strong>Category:</strong> {result.metadata.category}
                      </span>
                    )}
                    {result.metadata.severity && (
                      <span>
                        <strong>Severity:</strong>
                        <span style={{ 
                          marginLeft: '4px',
                          padding: '2px 6px', 
                          borderRadius: '4px', 
                          fontSize: '11px',
                          background: result.metadata.severity === 'high' ? '#ff6b6b20' : '#ffc10720',
                          color: result.metadata.severity === 'high' ? '#c0392b' : '#b7791f'
                        }}>
                          {result.metadata.severity}
                        </span>
                      </span>
                    )}
                    {result.metadata.company && (
                      <span>
                        <strong>Company:</strong> {result.metadata.company}
                      </span>
                    )}
                  </div>

                  <div 
                    style={{ 
                      lineHeight: '1.6', 
                      color: '#444',
                      fontSize: '0.95em'
                    }}
                    dangerouslySetInnerHTML={highlightText(result.content, searchQuery)}
                  />
                  
                  {result.metadata.sourceFile && (
                    <div style={{ 
                      marginTop: '10px', 
                      fontSize: '0.8em', 
                      color: '#999',
                      fontStyle: 'italic'
                    }}>
                      Source: {result.metadata.sourceFile}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {searchResults.length === 0 && !isSearching && searchQuery && (
            <div className="alert alert-warning">
              <strong>No results found</strong><br />
              Try adjusting your search query or lowering the minimum relevance threshold.
            </div>
          )}
        </div>
      )}

      {searchQuery && !isSearching && searchResults.length === 0 && !error && (
        <div className="card">
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <div style={{ fontSize: '3em', marginBottom: '20px', opacity: 0.3 }}>
              🔍
            </div>
            <h3>No Results Found</h3>
            <p style={{ color: '#666', margin: '15px 0' }}>
              No matching content found for "{searchQuery}"
            </p>
            <div style={{ marginTop: '25px' }}>
              <h4>Try these tips:</h4>
              <ul style={{ textAlign: 'left', display: 'inline-block', color: '#666' }}>
                <li>Use different keywords or synonyms</li>
                <li>Lower the minimum relevance threshold</li>
                <li>Check for typos in your search query</li>
                <li>Try broader search terms</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default KnowledgeSearch;
