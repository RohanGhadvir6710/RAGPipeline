import { Chunk } from './chunker';

export interface EmbeddingResult {
  chunkId: string;
  text: string;
  embedding: number[];
  dimensions: number;
}

interface MistralEmbeddingItem {
  embedding: number[];
  index: number;
}

interface MistralEmbeddingResponse {
  data: MistralEmbeddingItem[];
}

const MISTRAL_EMBEDDING_MODEL = process.env.MISTRAL_EMBEDDING_MODEL || 'mistral-embed';
const MISTRAL_EMBEDDINGS_URL = 'https://api.mistral.ai/v1/embeddings';
const RETRYABLE_STATUS_CODES = new Set([408, 409, 425, 429, 500, 502, 503, 504]);

function getPositiveNumberEnv(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

const MISTRAL_EMBEDDING_MAX_RETRIES = getPositiveNumberEnv('MISTRAL_EMBEDDING_MAX_RETRIES', 5);
const MISTRAL_EMBEDDING_RETRY_BASE_MS = getPositiveNumberEnv('MISTRAL_EMBEDDING_RETRY_BASE_MS', 2000);
const MISTRAL_EMBEDDING_BATCH_DELAY_MS = getPositiveNumberEnv('MISTRAL_EMBEDDING_BATCH_DELAY_MS', 1500);
const MISTRAL_EMBEDDING_BATCH_SIZE = getPositiveNumberEnv('MISTRAL_EMBEDDING_BATCH_SIZE', 3);

class MistralEmbeddingError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly retryAfterMs?: number
  ) {
    super(message);
    this.name = 'MistralEmbeddingError';
  }
}

function getMistralApiKey(): string {
  const apiKey = process.env.MISTRAL_API_KEY;
  if (!apiKey) {
    throw new Error('MISTRAL_API_KEY environment variable is not set');
  }

  return apiKey;
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function parseRetryAfterMs(headerValue: string | null): number | undefined {
  if (!headerValue) {
    return undefined;
  }

  const retryAfterSeconds = Number(headerValue);
  if (Number.isFinite(retryAfterSeconds)) {
    return Math.max(0, retryAfterSeconds * 1000);
  }

  const retryAfterDate = Date.parse(headerValue);
  if (Number.isFinite(retryAfterDate)) {
    return Math.max(0, retryAfterDate - Date.now());
  }

  return undefined;
}

function getRetryDelayMs(error: MistralEmbeddingError, attempt: number): number {
  if (error.retryAfterMs !== undefined) {
    return error.retryAfterMs;
  }

  const exponentialDelay = MISTRAL_EMBEDDING_RETRY_BASE_MS * 2 ** attempt;
  const jitter = Math.floor(Math.random() * 500);
  return exponentialDelay + jitter;
}

function formatEmbeddingError(error: unknown): string {
  if (error instanceof MistralEmbeddingError && error.status === 429) {
    return 'Mistral embedding capacity is currently exhausted. The request was retried but the service is still returning 429. Try again in a few minutes or reduce MISTRAL_EMBEDDING_BATCH_SIZE.';
  }

  return String(error);
}

async function createEmbeddings(input: string[]): Promise<number[][]> {
  const response = await fetch(MISTRAL_EMBEDDINGS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${getMistralApiKey()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MISTRAL_EMBEDDING_MODEL,
      input,
    }),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new MistralEmbeddingError(
      `Mistral embeddings request failed (${response.status}): ${message}`,
      response.status,
      parseRetryAfterMs(response.headers.get('retry-after'))
    );
  }

  const payload = (await response.json()) as MistralEmbeddingResponse;
  return payload.data
    .sort((a, b) => a.index - b.index)
    .map(item => item.embedding);
}

async function createEmbeddingsWithRetry(input: string[]): Promise<number[][]> {
  for (let attempt = 0; attempt <= MISTRAL_EMBEDDING_MAX_RETRIES; attempt++) {
    try {
      return await createEmbeddings(input);
    } catch (error) {
      const isRetryable =
        error instanceof MistralEmbeddingError && RETRYABLE_STATUS_CODES.has(error.status);
      const hasAttemptsRemaining = attempt < MISTRAL_EMBEDDING_MAX_RETRIES;

      if (!isRetryable || !hasAttemptsRemaining) {
        throw error;
      }

      await sleep(getRetryDelayMs(error, attempt));
    }
  }

  throw new Error('Failed to generate embeddings after retrying');
}

/**
 * Generate embeddings for chunks
 */
export async function generateEmbeddings(chunks: Chunk[]): Promise<EmbeddingResult[]> {
  const texts = chunks.map(chunk => chunk.text);
  
  try {
    const embeddings = await createEmbeddingsWithRetry(texts);
    
    return chunks.map((chunk, index) => ({
      chunkId: chunk.id,
      text: chunk.text,
      embedding: embeddings[index],
      dimensions: embeddings[index].length,
    }));
  } catch (error) {
    throw new Error(`Failed to generate embeddings: ${formatEmbeddingError(error)}`);
  }
}

/**
 * Generate embedding for a single text
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const [embedding] = await createEmbeddingsWithRetry([text]);
    return embedding;
  } catch (error) {
    throw new Error(`Failed to generate embedding: ${formatEmbeddingError(error)}`);
  }
}

/**
 * Batch generate embeddings for large sets of chunks
 */
export async function generateEmbeddingsBatch(
  chunks: Chunk[],
  batchSize: number = MISTRAL_EMBEDDING_BATCH_SIZE
): Promise<EmbeddingResult[]> {
  const results: EmbeddingResult[] = [];
  
  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize);
    const batchResults = await generateEmbeddings(batch);
    results.push(...batchResults);
    
    // Add small delay to avoid rate limiting
    if (i + batchSize < chunks.length) {
      await sleep(MISTRAL_EMBEDDING_BATCH_DELAY_MS);
    }
  }
  
  return results;
}
