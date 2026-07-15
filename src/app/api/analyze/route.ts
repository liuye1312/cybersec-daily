import { NextRequest, NextResponse } from 'next/server';
import { deepAnalyzeArticle, analyzeArticle } from '@/lib/ai';
import { getArticleById, saveDeepAnalysis, getDeepAnalysis, updateArticleAnalysis } from '@/lib/db';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const articleId = searchParams.get('article_id');

  if (!articleId) {
    return NextResponse.json({ error: 'Missing article_id' }, { status: 400 });
  }

  const existing = getDeepAnalysis(articleId);
  if (existing) {
    return NextResponse.json(existing);
  }

  return NextResponse.json({ error: 'No deep analysis yet' }, { status: 404 });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { article_id, reanalyze_basic } = body;

  if (!article_id) {
    return NextResponse.json({ error: 'Missing article_id' }, { status: 400 });
  }

  const article = getArticleById(article_id);
  if (!article) {
    return NextResponse.json({ error: 'Article not found' }, { status: 404 });
  }

  // If reanalyze_basic, redo basic analysis
  if (reanalyze_basic) {
    const basicResult = await analyzeArticle(article.title, article.content || '');
    if (basicResult) {
      updateArticleAnalysis(
        article.id,
        basicResult.summary,
        basicResult.category,
        basicResult.threatLevel,
        basicResult.tags
      );
    }
    const updated = getArticleById(article_id);
    return NextResponse.json({ type: 'basic', article: updated });
  }

  // Deep analysis
  const result = await deepAnalyzeArticle(article.title, article.content || '');
  if (!result) {
    return NextResponse.json({ error: 'Deep analysis failed. Check AI API key.' }, { status: 500 });
  }

  // Also update basic analysis fields
  updateArticleAnalysis(
    article.id,
    result.summary,
    result.category,
    result.threatLevel,
    result.tags
  );

  saveDeepAnalysis(article_id, {
    impact: result.impact,
    affectedSystems: result.affectedSystems,
    recommendations: result.recommendations,
    relatedCves: result.relatedCves,
    technicalDetails: result.technicalDetails,
    severity: result.severity,
  });

  const deepRecord = getDeepAnalysis(article_id);
  const updatedArticle = getArticleById(article_id);

  return NextResponse.json({
    type: 'deep',
    article: updatedArticle,
    analysis: deepRecord,
  });
}
