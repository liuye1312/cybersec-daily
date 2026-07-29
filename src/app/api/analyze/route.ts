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

  return NextResponse.json({ error: '暂无深度分析' }, { status: 404 });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { article_id, reanalyze_basic } = body;

  if (!article_id) {
    return NextResponse.json({ error: 'Missing article_id' }, { status: 400 });
  }

  const article = getArticleById(article_id);
  if (!article) {
    return NextResponse.json({ error: '文章不存在' }, { status: 404 });
  }

  // Basic re-analysis
  if (reanalyze_basic) {
    const basicResult = await analyzeArticle(article.title, article.content || '', article.source_name || undefined);
    if (basicResult) {
      updateArticleAnalysis(
        article.id,
        basicResult.summary,
        basicResult.category,
        basicResult.region,
        basicResult.threatLevel,
        basicResult.tags
      );
    }
    const updated = getArticleById(article_id);
    return NextResponse.json({ type: 'basic', article: updated });
  }

  // Deep analysis
  const result = await deepAnalyzeArticle(article.title, article.content || '', article.source_name || undefined);
  if (!result) {
    return NextResponse.json({ error: 'AI 深度分析失败，请检查 API Key 配置' }, { status: 500 });
  }

  // Update basic fields too
  updateArticleAnalysis(
    article.id,
    result.summary,
    result.category,
    result.region,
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
    valueReason: result.valueReason,
  });

  const deepRecord = getDeepAnalysis(article_id);
  const updatedArticle = getArticleById(article_id);

  return NextResponse.json({
    type: 'deep',
    article: updatedArticle,
    analysis: deepRecord,
  });
}
