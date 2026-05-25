// File type detection utility
export enum FileType {
  PDF = 'pdf',
  DOCX = 'docx',
  XLSX = 'xlsx',
  IMAGE = 'image',
  EMAIL = 'email',
  TEXT = 'text',
  MARKDOWN = 'markdown',
  UNKNOWN = 'unknown',
}

export function detectFileType(filename: string, mimeType?: string): FileType {
  const ext = filename.toLowerCase().split('.').pop() || '';
  
  const typeMap: Record<string, FileType> = {
    'pdf': FileType.PDF,
    'docx': FileType.DOCX,
    'doc': FileType.DOCX,
    'xlsx': FileType.XLSX,
    'xls': FileType.XLSX,
    'csv': FileType.TEXT,
    'txt': FileType.TEXT,
    'md': FileType.MARKDOWN,
    'markdown': FileType.MARKDOWN,
    'jpg': FileType.IMAGE,
    'jpeg': FileType.IMAGE,
    'png': FileType.IMAGE,
    'gif': FileType.IMAGE,
    'webp': FileType.IMAGE,
    'bmp': FileType.IMAGE,
    'eml': FileType.EMAIL,
    'msg': FileType.EMAIL,
  };

  if (mimeType) {
    if (mimeType.includes('application/pdf')) return FileType.PDF;
    if (mimeType.includes('application/vnd.openxmlformats-officedocument.wordprocessingml')) return FileType.DOCX;
    if (mimeType.includes('spreadsheet')) return FileType.XLSX;
    if (mimeType.includes('image')) return FileType.IMAGE;
    if (mimeType.includes('email') || mimeType.includes('message')) return FileType.EMAIL;
  }

  return typeMap[ext] || FileType.UNKNOWN;
}
