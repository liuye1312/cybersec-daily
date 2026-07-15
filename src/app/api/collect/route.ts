import { NextResponse } from 'next/server';
import { runCollection, getCollectionStatus } from '@/lib/collector';
import { getCollectionLogs } from '@/lib/db';

export async function POST() {
  if (getCollectionStatus()) {
    return NextResponse.json({ error: 'Collection already in progress' }, { status: 409 });
  }

  // Run collection asynchronously
  runCollection().catch(err => console.error('[API] Collection error:', err));

  return NextResponse.json({ message: 'Collection started' });
}

export async function GET() {
  const isCollecting = getCollectionStatus();
  const logs = getCollectionLogs(10);
  return NextResponse.json({ isCollecting, logs });
}
