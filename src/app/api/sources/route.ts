import { NextRequest, NextResponse } from 'next/server';
import {
  getRssSources,
  addRssSource,
  updateRssSource,
  deleteRssSource,
} from '@/lib/db';

export async function GET() {
  const sources = getRssSources();
  return NextResponse.json(sources);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { action } = body;

  if (action === 'add') {
    const { name, url, category } = body;
    if (!name || !url) {
      return NextResponse.json({ error: 'Missing name or url' }, { status: 400 });
    }
    const source = addRssSource(name, url, category || '其他');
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

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
