/**
 * Data cleaning utilities for text processing
 */

export function cleanText(text: string): string {
  // Remove extra whitespace
  text = text.replace(/\s+/g, ' ').trim();
  
  // Remove special characters but keep punctuation
  text = text.replace(/[\x00-\x1F\x7F-\x9F]/g, '');
  
  // Normalize quotes
  text = text.replace(/[""]/g, '"').replace(/['']/g, "'");
  
  // Remove multiple spaces
  text = text.replace(/  +/g, ' ');
  
  return text;
}

export function removeStopWords(text: string): string {
  const commonStopWords = [
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'is', 'was', 'are', 'were', 'been', 'be',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should',
    'could', 'can', 'as', 'if', 'it', 'that', 'this', 'which', 'who',
    'what', 'when', 'where', 'why', 'how', 'all', 'each', 'every', 'both',
    'no', 'not', 'only', 'same', 'so', 'than', 'too', 'very'
  ];
  
  const words = text.toLowerCase().split(/\s+/);
  const filtered = words.filter(word => !commonStopWords.includes(word));
  return filtered.join(' ');
}

export function removeURLs(text: string): string {
  const urlPattern = /https?:\/\/[^\s]+/gi;
  return text.replace(urlPattern, '');
}

export function removeEmails(text: string): string {
  const emailPattern = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
  return text.replace(emailPattern, '');
}

export function normalizeWhitespace(text: string): string {
  // Replace tabs with spaces
  text = text.replace(/\t+/g, ' ');
  
  // Replace multiple newlines with single newline
  text = text.replace(/\n\n+/g, '\n');
  
  // Remove spaces at the beginning and end of lines
  text = text.split('\n').map(line => line.trim()).join('\n');
  
  return text;
}

export function performFullClean(
  text: string,
  options?: {
    removeStopWords?: boolean;
    removeURLs?: boolean;
    removeEmails?: boolean;
  }
): string {
  // Basic cleaning
  let cleaned = cleanText(text);
  cleaned = normalizeWhitespace(cleaned);
  
  // Optional advanced cleaning
  if (options?.removeStopWords) {
    cleaned = removeStopWords(cleaned);
  }
  if (options?.removeURLs) {
    cleaned = removeURLs(cleaned);
  }
  if (options?.removeEmails) {
    cleaned = removeEmails(cleaned);
  }
  
  return cleaned;
}
