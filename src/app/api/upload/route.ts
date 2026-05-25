import { NextRequest, NextResponse } from 'next/server';
import { processDocument } from '@/lib/pipeline';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const uploadDir = path.join(process.cwd(), 'uploads');

// Ensure uploads directory exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    // Generate unique file ID
    const fileId = randomUUID();
    const fileName = file.name;
    const filePath = path.join(uploadDir, `${fileId}_${fileName}`);

    // Save file
    const buffer = await file.arrayBuffer();
    fs.writeFileSync(filePath, Buffer.from(buffer));

    // Process document
    const result = await processDocument(filePath, fileId);

    // Clean up temp file after processing
    fs.unlinkSync(filePath);

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: `Processing failed: ${error}` },
      { status: 500 }
    );
  }
}
