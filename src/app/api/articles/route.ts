import { NextRequest, NextResponse } from 'next/server';
import {
  getArticles,
  getArticleById,
  deleteArticle,
  markArticleRead,
  markArticleStarred,
  getStarredArticles,
  getWatchKeywords,
  addWatchKeyword,
  deleteWatchKeyword,
} from '@/lib/db';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const starred = searchParams.get('starred');

  if (id) {
    const article = getArticleById(id);
    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }
    return NextResponse.json(article);
  }

  if (starred === 'true') {
    return NextResponse.json(getStarredArticles());
  }

  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');
  const category = searchParams.get('category') || undefined;
  const search = searchParams.get('search') || undefined;
  const source = searchParams.get('source') || undefined;
  const unreadOnly = searchParams.get('unreadOnly') === 'true';
  const role = searchParams.get('role') || undefined;

  const result = getArticles({ page, limit, category, search, source, unreadOnly, role });
  return NextResponse.json({
    ...result,
    page,
    limit,
    totalPages: Math.ceil(result.total / limit),
  });
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  }
  deleteArticle(id);
  return NextResponse.json({ success: true });
}

export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const { action, id, keyword } = body;

  if (action === 'mark-read' && id) {
    markArticleRead(id);
    return NextResponse.json({ success: true });
  }

  if (action === 'mark-starred' && id) {
    markArticleStarred(id, body.starred !== false);
    return NextResponse.json({ success: true });
  }

  if (action === 'add-keyword' && keyword) {
    const kw = addWatchKeyword(keyword);
    return NextResponse.json(kw);
  }

  if (action === 'delete-keyword' && id) {
    deleteWatchKeyword(id);
    return NextResponse.json({ success: true });
  }

  if (action === 'list-keywords') {
    return NextResponse.json(getWatchKeywords());
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
