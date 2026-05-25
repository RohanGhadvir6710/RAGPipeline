'use client';

import React, { useState, ChangeEvent, FormEvent } from 'react';
import './page.css';

interface ProcessingResult {
  fileId: string;
  fileName: string;
  fileType: string;
  rawTextLength: number;
  cleanedTextLength: number;
  chunkCount: number;
  embeddingDimensions: number;
  vectorsStored: number;
  processingTime: number;
  status: 'success' | 'error';
  error?: string;
}

interface SearchResult {
  id: string;
  text: string;
  similarity: number;
  metadata: any;
}

interface Stats {
  totalVectors: number;
  files: string[];
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ProcessingResult | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setFile(e.target.files[0]);
      setError('');
    }
  };

  const handleUpload = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const data = await response.json();
      setResults(data);
      setFile(null);
      fetchStats();
    } catch (err) {
      setError(`Error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setError('Please enter a search query');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery, topK: 5 }),
      });

      if (!response.ok) {
        throw new Error('Search failed');
      }

      const data = await response.json();
      setSearchResults(data.results || []);
    } catch (err) {
      setError(`Error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/stats');
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
  };

  React.useEffect(() => {
    fetchStats();
  }, []);

  return (
    <main className="container">
      <div className="header">
        <h1>Document Processor & Vector Database</h1>
        <p>Upload documents, extract text, and search using embeddings</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="sections">
        {/* Upload Section */}
        <section className="section upload-section">
          <h2>Upload Document</h2>
          <form onSubmit={handleUpload} className="upload-form">
            <div className="file-input-wrapper">
              <input
                type="file"
                onChange={handleFileChange}
                disabled={loading}
                accept=".pdf,.docx,.xlsx,.txt,.md,.jpg,.jpeg,.png,.gif,.eml"
                title="Select a document to upload"
              />
              <p className="file-types">
                Supported: PDF, DOCX, XLSX, TXT, MD, Images (JPG, PNG, GIF), EML
              </p>
            </div>
            <button type="submit" disabled={!file || loading} className="submit-btn">
              {loading ? 'Processing...' : 'Upload & Process'}
            </button>
          </form>

          {results && (
            <div className={`results ${results.status}`}>
              <h3>Processing Results</h3>
              <div className="result-grid">
                <div className="result-item">
                  <strong>File:</strong> {results.fileName}
                </div>
                <div className="result-item">
                  <strong>Type:</strong> {results.fileType}
                </div>
                <div className="result-item">
                  <strong>Raw Text:</strong> {results.rawTextLength.toLocaleString()} chars
                </div>
                <div className="result-item">
                  <strong>Cleaned Text:</strong> {results.cleanedTextLength.toLocaleString()} chars
                </div>
                <div className="result-item">
                  <strong>Chunks:</strong> {results.chunkCount}
                </div>
                <div className="result-item">
                  <strong>Vectors Stored:</strong> {results.vectorsStored}
                </div>
                <div className="result-item">
                  <strong>Processing Time:</strong> {results.processingTime}ms
                </div>
                <div className="result-item">
                  <strong>Status:</strong>{' '}
                  <span className={results.status}>{results.status.toUpperCase()}</span>
                </div>
              </div>
              {results.error && <p className="error-detail">Error: {results.error}</p>}
            </div>
          )}
        </section>

        {/* Search Section */}
        <section className="section search-section">
          <h2>Search Similar Documents</h2>
          <form onSubmit={handleSearch} className="search-form">
            <textarea
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter your search query..."
              disabled={loading}
              rows={3}
            />
            <button type="submit" disabled={loading || !searchQuery} className="submit-btn">
              {loading ? 'Searching...' : 'Search'}
            </button>
          </form>

          {searchResults.length > 0 && (
            <div className="search-results">
              <h3>Search Results ({searchResults.length})</h3>
              <div className="results-list">
                {searchResults.map((result, idx) => (
                  <div key={idx} className="result-card">
                    <div className="result-similarity">
                      Similarity: {(result.similarity * 100).toFixed(2)}%
                    </div>
                    <p className="result-text">{result.text.substring(0, 200)}...</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Stats Section */}
        {stats && (
          <section className="section stats-section">
            <h2>Database Statistics</h2>
            <div className="stats-grid">
              <div className="stat-item">
                <div className="stat-value">{stats.totalVectors}</div>
                <div className="stat-label">Total Vectors</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">{stats.files.length}</div>
                <div className="stat-label">Files Processed</div>
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
