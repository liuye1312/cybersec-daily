import { NextRequest, NextResponse } from 'next/server';
import {
  getRssSources,
  addRssSource,
  updateRssSource,
  deleteRssSource,
  updateSourceHealth,
} from '@/lib/db';
import { fetchRssFeed } from '@/lib/rss';

export async function GET() {
  const sources = getRssSources();
  return NextResponse.json(sources);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { action } = body;

  if (action === 'add') {
    const { name, url, category, language } = body;
    if (!name || !url) {
      return NextResponse.json({ error: 'Missing name or url' }, { status: 400 });
    }
    const source = addRssSource(name, url, category || '其他', language || 'zh');
    return NextResponse.json(source);
  }

  if (action === 'update') {
    const { id, ...updates } = body;
    if (!id) {
      return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    }
    updateRssSource(id, updates);
    return NextResponse.json({ success: true });
  }

  if (action === 'delete') {
    const { id } = body;
    if (!id) {
      return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    }
    deleteRssSource(id);
    return NextResponse.json({ success: true });
  }

  if (action === 'refresh') {
    const { id, url } = body;
    if (!id || !url) {
      return NextResponse.json({ error: 'Missing id or url' }, { status: 400 });
    }
    try {
      const items = await fetchRssFeed(url, 'manual-refresh');
      updateSourceHealth(id, { status: 'success' });
      return NextResponse.json({ success: true, count: items.length });
    } catch (error) {
      updateSourceHealth(id, {
        status: 'error',
        error: error instanceof Error ? error.message : String(error),
      });
      return NextResponse.json({ success: false, error: String(error) });
    }
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
