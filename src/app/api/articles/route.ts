import { NextRequest, NextResponse } from 'next/server';
import { getArticles, getArticleById, deleteArticle } from '@/lib/db';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (id) {
    const article = getArticleById(id);
    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }
    return NextResponse.json(article);
  }

  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');
  const category = searchParams.get('category') || undefined;
  const search = searchParams.get('search') || undefined;
  const source = searchParams.get('source') || undefined;

  const result = getArticles({ page, limit, category, search, source });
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
