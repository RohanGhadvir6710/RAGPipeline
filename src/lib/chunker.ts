/**
 * Text chunking utilities for creating embeddings
 */

export interface Chunk {
  id: string;
  text: string;
  startIndex: number;
  endIndex: number;
  metadata?: Record<string, any>;
}

export interface ChunkingOptions {
  chunkSize?: number;
  overlapSize?: number;
}

/**
 * Split text into chunks with optional overlap
 */
export function chunkText(
  text: string,
  fileId: string,
  options: ChunkingOptions = {}
): Chunk[] {
  const chunkSize = options.chunkSize || 1000;
  const overlapSize = options.overlapSize || 200;
  
  const chunks: Chunk[] = [];
  const sentences = splitIntoSentences(text);
  
  let currentChunk = '';
  let startIndex = 0;
  let chunkIndex = 0;

  for (let i = 0; i < sentences.length; i++) {
    const sentence = sentences[i];
    
    if ((currentChunk + sentence).length > chunkSize) {
      if (currentChunk.trim()) {
        chunks.push({
          id: `${fileId}_chunk_${chunkIndex}`,
          text: currentChunk.trim(),
          startIndex,
          endIndex: startIndex + currentChunk.length,
          metadata: { chunkIndex, fileId },
        });
        chunkIndex++;
      }
      
      // Create overlap
      currentChunk = getLastSentences(currentChunk, overlapSize) + sentence;
      startIndex = Math.max(0, startIndex + currentChunk.length - overlapSize);
    } else {
      currentChunk += sentence;
    }
  }

  // Add remaining chunk
  if (currentChunk.trim()) {
    chunks.push({
      id: `${fileId}_chunk_${chunkIndex}`,
      text: currentChunk.trim(),
      startIndex,
      endIndex: startIndex + currentChunk.length,
      metadata: { chunkIndex, fileId },
    });
  }

  return chunks;
}

/**
 * Split text by paragraphs for better semantic preservation
 */
export function chunkByParagraph(
  text: string,
  fileId: string,
  maxChunkSize: number = 1000
): Chunk[] {
  const paragraphs = text.split(/\n\n+/).filter(p => p.trim());
  const chunks: Chunk[] = [];
  let currentChunk = '';
  let startIndex = 0;
  let chunkIndex = 0;

  for (const paragraph of paragraphs) {
    if ((currentChunk + paragraph).length > maxChunkSize && currentChunk.trim()) {
      chunks.push({
        id: `${fileId}_chunk_${chunkIndex}`,
        text: currentChunk.trim(),
        startIndex,
        endIndex: startIndex + currentChunk.length,
        metadata: { chunkIndex, fileId },
      });
      chunkIndex++;
      startIndex += currentChunk.length;
      currentChunk = '';
    }
    
    currentChunk += (currentChunk ? '\n\n' : '') + paragraph;
  }

  if (currentChunk.trim()) {
    chunks.push({
      id: `${fileId}_chunk_${chunkIndex}`,
      text: currentChunk.trim(),
      startIndex,
      endIndex: startIndex + currentChunk.length,
      metadata: { chunkIndex, fileId },
    });
  }

  return chunks;
}

/**
 * Split text into sentences
 */
function splitIntoSentences(text: string): string[] {
  // Match sentence endings: . ! ? followed by space and uppercase
  const sentencePattern = /[.!?]+\s+(?=[A-Z])|[.!?]+$|[.!?]+\n/g;
  const sentences: string[] = [];
  let lastIndex = 0;

  let match;
  const regex = new RegExp(sentencePattern);
  
  while ((match = regex.exec(text)) !== null) {
    const sentence = text.substring(lastIndex, match.index + match[0].length).trim();
    if (sentence) {
      sentences.push(sentence);
    }
    lastIndex = match.index + match[0].length;
  }

  // Add remaining text as last sentence
  if (lastIndex < text.length) {
    const remaining = text.substring(lastIndex).trim();
    if (remaining) {
      sentences.push(remaining);
    }
  }

  return sentences;
}

/**
 * Get last N characters worth of sentences for overlap
 */
function getLastSentences(text: string, charLimit: number): string {
  const sentences = splitIntoSentences(text);
  let result = '';
  
  for (let i = sentences.length - 1; i >= 0; i--) {
    if ((sentences[i] + result).length > charLimit) {
      break;
    }
    result = sentences[i] + ' ' + result;
  }

  return result.trim();
}
