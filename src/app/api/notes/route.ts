import { NextRequest, NextResponse } from 'next/server';
import {
  getArticleNotes,
  addArticleNote,
  updateArticleNote,
  deleteArticleNote,
} from '@/lib/db';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const articleId = searchParams.get('article_id');
  if (!articleId) {
    return NextResponse.json({ error: 'Missing article_id' }, { status: 400 });
  }
  const notes = getArticleNotes(articleId);
  return NextResponse.json(notes);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { action } = body;

  if (action === 'add') {
    const { article_id, content } = body;
    if (!article_id || !content) {
      return NextResponse.json({ error: 'Missing article_id or content' }, { status: 400 });
    }
    const note = addArticleNote(article_id, content);
    return NextResponse.json(note);
  }

  if (action === 'update') {
    const { id, content } = body;
    if (!id || !content) {
      return NextResponse.json({ error: 'Missing id or content' }, { status: 400 });
    }
    updateArticleNote(id, content);
    return NextResponse.json({ success: true });
  }

  if (action === 'delete') {
    const { id } = body;
    if (!id) {
      return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    }
    deleteArticleNote(id);
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
