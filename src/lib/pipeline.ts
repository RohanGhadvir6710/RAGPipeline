import * as path from 'path';
import { extractTextFromFile } from './textExtractor';
import { performFullClean } from './dataCleaner';
import { chunkByParagraph } from './chunker';
import { generateEmbeddingsBatch } from './embedder';
import { getVectorStore } from './vectorStore';
import { detectFileType } from './fileDetector';
import { Chunk } from './chunker';

export interface ProcessingResult {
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

/**
 * Process a document file through the complete pipeline
 * 1. Extract text
 * 2. Clean data
 * 3. Create chunks
 * 4. Generate embeddings
 * 5. Store in vector database
 */
export async function processDocument(
  filePath: string,
  fileId: string
): Promise<ProcessingResult> {
  const startTime = Date.now();
  const fileName = path.basename(filePath) || 'unknown';
  const fileType = detectFileType(fileName).toString();

  try {
    // Step 1: Detect file type and extract text
    const rawText = await extractTextFromFile(filePath);
    const rawTextLength = rawText.length;

    // Step 2: Clean the data
    const cleanedText = performFullClean(rawText, {
      removeURLs: true,
      removeEmails: true,
      removeStopWords: false, // Keep stop words for semantic meaning
    });
    const cleanedTextLength = cleanedText.length;

    // Step 3: Create chunks
    const chunks = chunkByParagraph(cleanedText, fileId, 1000);
    const chunkCount = chunks.length;

    if (chunkCount === 0) {
      throw new Error('No text content found to process');
    }

    // Step 4: Generate embeddings
    const embeddings = await generateEmbeddingsBatch(chunks);
    const embeddingDimensions = embeddings[0]?.dimensions || 1024;

    // Step 5: Store in vector database
    const vectorStore = getVectorStore();
    await vectorStore.addVectors(embeddings, fileId);

    const processingTime = Date.now() - startTime;

    return {
      fileId,
      fileName,
      fileType,
      rawTextLength,
      cleanedTextLength,
      chunkCount,
      embeddingDimensions,
      vectorsStored: embeddings.length,
      processingTime,
      status: 'success',
    };
  } catch (error) {
    const processingTime = Date.now() - startTime;

    return {
      fileId,
      fileName,
      fileType,
      rawTextLength: 0,
      cleanedTextLength: 0,
      chunkCount: 0,
      embeddingDimensions: 0,
      vectorsStored: 0,
      processingTime,
      status: 'error',
      error: String(error),
    };
  }
}

/**
 * Search for similar documents in the vector database
 */
export async function searchSimilarDocuments(
  queryText: string,
  topK: number = 5
): Promise<any[]> {
  const { generateEmbedding } = await import('./embedder');
  
  try {
    const queryEmbedding = await generateEmbedding(queryText);
    const vectorStore = getVectorStore();
    const results = await vectorStore.search(queryEmbedding, topK);
    return results;
  } catch (error) {
    throw new Error(`Search failed: ${error}`);
  }
}

/**
 * Get processing statistics
 */
export function getProcessingStats() {
  const vectorStore = getVectorStore();
  return vectorStore.getStats();
}
