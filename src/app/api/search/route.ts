import { NextRequest, NextResponse } from 'next/server';
import { searchSimilarDocuments } from '@/lib/pipeline';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query, topK } = body;

    if (!query) {
      return NextResponse.json(
        { error: 'Query text is required' },
        { status: 400 }
      );
    }

    const results = await searchSimilarDocuments(query, topK || 5);

    return NextResponse.json(
      { results, count: results.length },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: `Search failed: ${error}` },
      { status: 500 }
    );
  }
}
