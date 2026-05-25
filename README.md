# Document Processor & Vector Database

A Next.js application that processes various document types, extracts text, cleans data, creates semantic chunks, generates embeddings using Mistral AI, and stores them in a FAISS vector database for semantic search.

## Features

- **Multi-format File Detection**: Automatically detects and processes:
  - PDF documents
  - DOCX (Microsoft Word)
  - XLSX (Excel spreadsheets)
  - Images (JPG, PNG, GIF, WebP) with OCR
  - Email files (EML, MSG)
  - Plain text files
  - Markdown documents

- **Text Extraction**: Intelligently extracts text from different file types using appropriate libraries

- **Data Cleaning**: 
  - Removes special characters
  - Normalizes whitespace
  - Optional stop word removal
  - Removes URLs and emails

- **Smart Chunking**: 
  - Paragraph-based chunking for semantic preservation
  - Configurable chunk size and overlap
  - Maintains text integrity across chunks

- **Embeddings**: 
  - Uses Mistral AI's embedding models
  - Batch processing with rate limiting
  - Configurable embedding dimensions

- **Vector Database**: 
  - FAISS-based vector storage
  - Semantic similarity search
  - File-based persistence
  - Statistics tracking

- **RESTful APIs**:
  - `/api/upload` - Upload and process documents
  - `/api/search` - Semantic search across stored documents
  - `/api/stats` - Get database statistics

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── upload/route.ts      # File upload endpoint
│   │   ├── search/route.ts      # Semantic search endpoint
│   │   └── stats/route.ts       # Statistics endpoint
│   ├── layout.tsx               # Root layout
│   ├── page.tsx                 # Main UI page
│   ├── page.css                 # Page styles
│   └── globals.css              # Global styles
└── lib/
    ├── fileDetector.ts          # File type detection
    ├── textExtractor.ts         # Text extraction from files
    ├── dataCleaner.ts           # Text cleaning utilities
    ├── chunker.ts               # Text chunking strategies
    ├── embedder.ts              # Embedding generation
    ├── vectorStore.ts           # FAISS vector storage
    └── pipeline.ts              # Main processing pipeline
```

## Getting Started

### Prerequisites

- Node.js 18+ or later
- Mistral AI API key

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd App03
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
# Create .env.local file
echo "MISTRAL_API_KEY=your_api_key_here" > .env.local
echo "MISTRAL_EMBEDDING_MODEL=mistral-embed" >> .env.local
echo "NEXT_PUBLIC_API_URL=http://localhost:3000" >> .env.local
echo "FAISS_INDEX_PATH=./data/vectors/faiss_index" >> .env.local
```

Replace `your_api_key_here` with your actual Mistral AI API key.

### Running the Application

**Development mode:**
```bash
npm run dev
```

**Production build:**
```bash
npm run build
npm start
```

The application will be available at `http://localhost:3000`

## Usage

### 1. Upload and Process a Document

1. Navigate to the "Upload Document" section
2. Select a file (PDF, DOCX, XLSX, TXT, MD, Images, or EML)
3. Click "Upload & Process"
4. The system will:
   - Extract text from the document
   - Clean the data
   - Create semantic chunks
   - Generate embeddings
   - Store in the vector database

### 2. Search Documents

1. Go to the "Search Similar Documents" section
2. Enter your search query
3. Click "Search"
4. View results ranked by semantic similarity (0-100%)

### 3. View Statistics

- The dashboard shows total vectors stored and number of files processed
- Statistics update automatically after each file upload

## Configuration

### Environment Variables

- `MISTRAL_API_KEY`: Your Mistral AI API key (required)
- `MISTRAL_EMBEDDING_MODEL`: Mistral embedding model (default: `mistral-embed`)
- `NEXT_PUBLIC_API_URL`: Base URL for API calls (default: http://localhost:3000)
- `FAISS_INDEX_PATH`: Path to store the FAISS index (default: ./data/vectors/faiss_index)

### Chunking Options

Modify in `src/lib/pipeline.ts`:
- `chunkSize`: Size of each text chunk (default: 1000 characters)
- `overlapSize`: Overlap between chunks (default: 200 characters)

### Embedding Model

Set in `.env.local`:
- `MISTRAL_EMBEDDING_MODEL`: Mistral embedding model (default: `mistral-embed`)

## Supported File Types

| Format | Extension | Processing Method |
|--------|-----------|------------------|
| PDF | .pdf | pdfjs |
| Word | .docx, .doc | mammoth |
| Excel | .xlsx, .xls | xlsx |
| Images | .jpg, .png, .gif, .webp | Tesseract OCR |
| Email | .eml, .msg | Text extraction |
| Text | .txt, .csv | Direct reading |
| Markdown | .md | Direct reading |

## API Documentation

### Upload Document
```bash
POST /api/upload
Content-Type: multipart/form-data

# Request
file: <binary file content>

# Response (200 OK)
{
  "fileId": "uuid",
  "fileName": "document.pdf",
  "fileType": "pdf",
  "rawTextLength": 5000,
  "cleanedTextLength": 4500,
  "chunkCount": 5,
  "embeddingDimensions": 1536,
  "vectorsStored": 5,
  "processingTime": 3500,
  "status": "success"
}
```

### Search Documents
```bash
POST /api/search
Content-Type: application/json

# Request
{
  "query": "search query text",
  "topK": 5
}

# Response (200 OK)
{
  "results": [
    {
      "id": "chunk_id",
      "text": "matched text...",
      "similarity": 0.92,
      "metadata": { ... }
    }
  ],
  "count": 1
}
```

### Get Statistics
```bash
GET /api/stats

# Response (200 OK)
{
  "totalVectors": 150,
  "files": ["file1.pdf", "file2.docx"]
}
```

## Performance Considerations

- **Batch Embeddings**: Documents are automatically processed in batches to avoid rate limiting
- **Text Chunking**: Optimized chunk sizes maintain semantic meaning while managing embedding costs
- **Vector Storage**: FAISS provides fast similarity search
- **File Upload**: Temporary files are cleaned up after processing

## Limitations

- FAISS vector store is file-based and suitable for development/small deployments
- For production, consider using:
  - Pinecone
  - Weaviate
  - Milvus
  - LanceDB
- Image OCR quality depends on image resolution and clarity
- Email parsing supports basic EML format; complex MIME structures may need enhancement

## Development

### Adding New File Types

1. Update `FileType` enum in `src/lib/fileDetector.ts`
2. Add extension mapping in `detectFileType()`
3. Implement extraction function in `src/lib/textExtractor.ts`
4. Update API documentation

### Extending Vector Database

Replace FAISS implementation in `src/lib/vectorStore.ts` with:
```typescript
import { Pinecone } from '@pinecone-database/pinecone';
// Or other vector DB libraries
```

## Troubleshooting

### Mistral AI API Errors
- Verify API key in `.env.local`
- Check rate limits
- Ensure sufficient API credits

### Out of Memory on Large Files
- Reduce `chunkSize` in pipeline configuration
- Process files in smaller batches
- Consider streaming for very large documents

### OCR Not Working on Images
- Ensure image format is supported
- Check image resolution (higher is better)
- Verify Tesseract.js dependencies

## License

MIT

## Support

For issues or questions, please create an issue in the repository or contact support.
