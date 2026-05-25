import { NextResponse } from 'next/server';
import { getProcessingStats } from '@/lib/pipeline';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const stats = getProcessingStats();
    return NextResponse.json(stats, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: `Failed to get stats: ${error}` },
      { status: 500 }
    );
  }
}
