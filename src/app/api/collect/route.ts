import { NextResponse } from 'next/server';
import { runCollection, reanalyzeAll, getCollectionStatus, getCollectionProgress } from '@/lib/collector';
import { getCollectionLogs } from '@/lib/db';

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const action = body.action || 'collect';

  if (getCollectionStatus()) {
    return NextResponse.json({ error: '任务正在进行中，请稍后再试' }, { status: 409 });
  }

  if (action === 'reanalyze') {
    // Re-analyze all unclassified articles
    reanalyzeAll().catch(err => console.error('[API] Reanalyze error:', err));
    return NextResponse.json({ message: '重新分析已启动' });
  }

  // Default: collect
  runCollection().catch(err => console.error('[API] Collection error:', err));
  return NextResponse.json({ message: '收集已启动' });
}

export async function GET() {
  const isCollecting = getCollectionStatus();
  const progress = getCollectionProgress();
  const logs = getCollectionLogs(10);
  return NextResponse.json({ isCollecting, progress, logs });
}
