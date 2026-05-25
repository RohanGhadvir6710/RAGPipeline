import * as fs from 'fs';
import * as path from 'path';
import { EmbeddingResult } from './embedder';

export interface VectorRecord {
  id: string;
  vector: number[];
  metadata: {
    chunkId: string;
    text: string;
    fileId: string;
    chunkIndex: number;
    timestamp: string;
  };
}

export interface SearchResult {
  id: string;
  text: string;
  similarity: number;
  metadata: any;
}

/**
 * Check if we're in a Next.js build context
 */
function isInBuildContext(): boolean {
  return process.env.NODE_ENV === 'production' && !process.env.NEXT_RUNTIME;
}

/**
 * FAISS Vector Store (in-memory implementation)
 * In production, consider using proper FAISS library or vector database
 */
export class FAISSVectorStore {
  private vectors: Map<string, VectorRecord> = new Map();
  private indexPath: string;
  private initialized: boolean = false;
  
  constructor(indexPath?: string) {
    this.indexPath = indexPath || process.env.FAISS_INDEX_PATH || './data/vectors/faiss_index.json';
  }

  /**
   * Lazy initialization - load index only when needed
   */
  private ensureInitialized(): void {
    if (!this.initialized) {
      try {
        this.loadIndex();
      } catch (e) {
        // Silently fail during initialization
        console.warn('Failed to initialize vector store:', e);
      }
      this.initialized = true;
    }
  }

  /**
   * Add vectors to the store
   */
  async addVectors(embeddings: EmbeddingResult[], fileId: string): Promise<void> {
    this.ensureInitialized();
    
    try {
      for (const embedding of embeddings) {
        const record: VectorRecord = {
          id: embedding.chunkId,
          vector: embedding.embedding,
          metadata: {
            chunkId: embedding.chunkId,
            text: embedding.text,
            fileId,
            chunkIndex: 0,
            timestamp: new Date().toISOString(),
          },
        };
        
        this.vectors.set(embedding.chunkId, record);
      }
      
      // Save to disk
      await this.saveIndex();
    } catch (error) {
      throw new Error(`Failed to add vectors: ${error}`);
    }
  }

  /**
   * Search for similar vectors
   */
  async search(
    queryVector: number[],
    topK: number = 5
  ): Promise<SearchResult[]> {
    this.ensureInitialized();
    
    try {
      const results: SearchResult[] = [];
      
      for (const [, record] of this.vectors) {
        const similarity = this.cosineSimilarity(queryVector, record.vector);
        results.push({
          id: record.id,
          text: record.metadata.text,
          similarity,
          metadata: record.metadata,
        });
      }
      
      // Sort by similarity and return top K
      return results
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, topK);
    } catch (error) {
      throw new Error(`Search failed: ${error}`);
    }
  }

  /**
   * Delete vectors by file ID
   */
  async deleteByFileId(fileId: string): Promise<number> {
    this.ensureInitialized();
    
    let count = 0;
    
    for (const [key, record] of this.vectors) {
      if (record.metadata.fileId === fileId) {
        this.vectors.delete(key);
        count++;
      }
    }
    
    await this.saveIndex();
    return count;
  }

  /**
   * Get vector by ID
   */
  async getVector(id: string): Promise<VectorRecord | undefined> {
    this.ensureInitialized();
    return this.vectors.get(id);
  }

  /**
   * Get all vectors for a file
   */
  async getVectorsByFileId(fileId: string): Promise<VectorRecord[]> {
    this.ensureInitialized();
    
    const results: VectorRecord[] = [];
    
    for (const [, record] of this.vectors) {
      if (record.metadata.fileId === fileId) {
        results.push(record);
      }
    }
    
    return results;
  }

  /**
   * Get statistics
   */
  getStats() {
    this.ensureInitialized();
    
    return {
      totalVectors: this.vectors.size,
      files: Array.from(new Set(
        Array.from(this.vectors.values()).map(v => v.metadata.fileId)
      )),
    };
  }

  /**
   * Calculate cosine similarity between two vectors
   */
  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) {
      throw new Error('Vectors must have the same dimension');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    const denominator = Math.sqrt(normA) * Math.sqrt(normB);
    return denominator > 0 ? dotProduct / denominator : 0;
  }

  /**
   * Save index to disk
   */
  private async saveIndex(): Promise<void> {
    try {
      const dir = path.dirname(this.indexPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      const data = Array.from(this.vectors.values());
      fs.writeFileSync(this.indexPath, JSON.stringify(data, null, 2));
    } catch (error) {
      console.error('Failed to save index:', error);
    }
  }

  /**
   * Load index from disk
   */
  private loadIndex(): void {
    try {
      if (fs.existsSync(this.indexPath)) {
        const data = JSON.parse(fs.readFileSync(this.indexPath, 'utf-8'));
        
        for (const record of data) {
          this.vectors.set(record.id, record);
        }
      }
    } catch (error) {
      // Silently fail - index file may not exist yet
      if ((error as any).code !== 'ENOENT') {
        console.warn('Failed to load index:', error);
      }
    }
  }

  /**
   * Clear all vectors
   */
  async clear(): Promise<void> {
    await this.saveIndex();
    this.vectors.clear();
  }
}

// Singleton instance - only created when first accessed
let vectorStore: FAISSVectorStore | null = null;

export function getVectorStore(): FAISSVectorStore {
  if (!vectorStore) {
    try {
      vectorStore = new FAISSVectorStore();
    } catch (e) {
      // Fallback: create an empty store if there's any issue
      vectorStore = new FAISSVectorStore();
    }
  }
  return vectorStore;
}
