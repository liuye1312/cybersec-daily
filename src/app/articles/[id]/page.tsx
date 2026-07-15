'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, ExternalLink, Clock, Tag, AlertTriangle, Shield,
  Sparkles, Brain, Loader2, Target, Server, FileCheck, Bug, Zap
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

interface Article {
  id: string;
  title: string;
  content: string | null;
  summary: string | null;
  url: string;
  source_name: string | null;
  source_url: string | null;
  category: string | null;
  threat_level: string | null;
  tags: string | null;
  published_at: string | null;
  collected_at: string;
  ai_analyzed: number;
}

interface DeepAnalysis {
  article_id: string;
  impact: string | null;
  affected_systems: string | null;
  recommendations: string | null;
  related_cves: string | null;
  technical_details: string | null;
  severity: string | null;
  analyzed_at: string;
}

const threatLabels: Record<string, { label: string; className: string }> = {
  high: { label: '高危威胁', className: 'bg-red-500 text-white' },
  medium: { label: '中等威胁', className: 'bg-yellow-500 text-white' },
  low: { label: '低危威胁', className: 'bg-green-500 text-white' },
};

export default function ArticleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [article, setArticle] = useState<Article | null>(null);
  const [deepAnalysis, setDeepAnalysis] = useState<DeepAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState<'basic' | 'deep' | null>(null);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      fetch(`/api/articles?id=${id}`).then(r => r.ok ? r.json() : null),
      fetch(`/api/analyze?article_id=${id}`).then(r => r.ok ? r.json() : null).catch(() => null),
    ]).then(([art, analysis]) => {
      setArticle(art);
      if (analysis?.article_id) setDeepAnalysis(analysis);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [id]);

  const handleReanalyze = async () => {
    if (!id) return;
    setAnalyzing('basic');
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ article_id: id, reanalyze_basic: true }),
      });
      if (res.ok) {
        const data = await res.json();
        setArticle(data.article);
      }
    } finally {
      setAnalyzing(null);
    }
  };

  const handleDeepAnalyze = async () => {
    if (!id) return;
    setAnalyzing('deep');
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ article_id: id }),
      });
      if (res.ok) {
        const data = await res.json();
        setArticle(data.article);
        setDeepAnalysis(data.analysis);
      }
    } finally {
      setAnalyzing(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="text-center py-16">
        <p className="text-zinc-500">文章未找到</p>
        <Link href="/" className="text-blue-600 hover:underline text-sm mt-2 inline-block">返回首页</Link>
      </div>
    );
  }

  const tags: string[] = article.tags ? JSON.parse(article.tags) : [];
  const threat = article.threat_level ? threatLabels[article.threat_level] : null;
  const affectedSystems: string[] = deepAnalysis?.affected_systems ? JSON.parse(deepAnalysis.affected_systems) : [];
  const recommendations: string[] = deepAnalysis?.recommendations ? JSON.parse(deepAnalysis.recommendations) : [];
  const relatedCves: string[] = deepAnalysis?.related_cves ? JSON.parse(deepAnalysis.related_cves) : [];
  const severity = deepAnalysis?.severity ? JSON.parse(deepAnalysis.severity) : null;

  return (
    <div className="max-w-4xl mx-auto">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-700 mb-6">
        <ArrowLeft className="h-4 w-4" /> 返回列表
      </Link>

      {/* Article Header */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-4">{article.title}</h1>
          <div className="flex flex-wrap items-center gap-3 mb-4">
            {article.category && <Badge variant="outline">{article.category}</Badge>}
            {threat && (
              <Badge className={threat.className}>
                <AlertTriangle className="h-3 w-3 mr-1" />{threat.label}
              </Badge>
            )}
            {article.source_name && (
              <span className="text-sm text-zinc-500 flex items-center gap-1">
                <Shield className="h-3 w-3" /> {article.source_name}
              </span>
            )}
            {article.published_at && (
              <span className="text-sm text-zinc-400 flex items-center gap-1">
                <Clock className="h-3 w-3" />{new Date(article.published_at).toLocaleString('zh-CN')}
              </span>
            )}
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {tags.map((tag, i) => (
                <Badge key={i} variant="secondary" className="text-xs">
                  <Tag className="h-3 w-3 mr-1" /> {tag}
                </Badge>
              ))}
            </div>
          )}

          {/* AI Actions */}
          <div className="flex gap-2 mb-4">
            <Button variant="outline" size="sm" onClick={handleReanalyze} disabled={analyzing !== null}>
              {analyzing === 'basic' ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Sparkles className="h-3 w-3 mr-1" />}
              {article.ai_analyzed ? '重新AI分类' : 'AI分析'}
            </Button>
            <Button variant="default" size="sm" onClick={handleDeepAnalyze} disabled={analyzing !== null}>
              {analyzing === 'deep' ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Brain className="h-3 w-3 mr-1" />}
              {deepAnalysis ? '重新深度分析' : 'AI深度简报'}
            </Button>
          </div>

          <Separator className="my-4" />

          {/* AI Summary */}
          {article.summary && (
            <div className="mb-4">
              <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2 flex items-center gap-1">
                <Sparkles className="h-3 w-3" /> AI 摘要
              </h2>
              <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">{article.summary}</p>
              </div>
            </div>
          )}

          {article.content && (
            <details className="mb-4">
              <summary className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer mb-2">
                查看原文内容
              </summary>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap p-3 bg-zinc-50 dark:bg-zinc-900 rounded-lg">
                {article.content}
              </p>
            </details>
          )}

          <a href={article.url} target="_blank" rel="noopener noreferrer">
            <Button variant="outline" size="sm">
              <ExternalLink className="h-4 w-4 mr-1" /> 查看原文
            </Button>
          </a>
        </CardContent>
      </Card>

      {/* Deep Analysis Section */}
      {analyzing === 'deep' && (
        <Card className="mb-6">
          <CardContent className="p-8 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-3" />
            <p className="text-sm text-zinc-500">AI 正在进行深度分析，请稍候...</p>
            <p className="text-xs text-zinc-400 mt-1">将生成影响评估、应对建议和技术分析</p>
          </CardContent>
        </Card>
      )}

      {deepAnalysis && !analyzing && (
        <div className="space-y-6">
          {/* Severity & CVSS */}
          {severity && (
            <Card className="border-l-4 border-l-red-500">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-red-600">{severity.cvss_estimate || 'N/A'}</p>
                    <p className="text-xs text-zinc-500">CVSS 预估</p>
                  </div>
                  <div>
                    <Badge variant={severity.exploit_likelihood === '高' ? 'destructive' : 'secondary'}>
                      利用可能性: {severity.exploit_likelihood || 'N/A'}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Impact Assessment */}
          {deepAnalysis.impact && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Target className="h-4 w-4 text-orange-500" /> 影响评估
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">{deepAnalysis.impact}</p>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Affected Systems */}
            {affectedSystems.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Server className="h-4 w-4 text-blue-500" /> 受影响系统
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {affectedSystems.map((sys, i) => (
                      <Badge key={i} variant="outline" className="text-xs">{sys}</Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Related CVEs */}
            {relatedCves.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Bug className="h-4 w-4 text-red-500" /> 关联 CVE
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {relatedCves.map((cve, i) => (
                      <a
                        key={i}
                        href={`https://nvd.nist.gov/vuln/detail/${cve}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Badge className="bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300 text-xs cursor-pointer hover:opacity-80">
                          {cve}
                        </Badge>
                      </a>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Technical Details */}
          {deepAnalysis.technical_details && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Zap className="h-4 w-4 text-amber-500" /> 技术分析
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                  {deepAnalysis.technical_details}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Recommendations */}
          {recommendations.length > 0 && (
            <Card className="border-l-4 border-l-green-500">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileCheck className="h-4 w-4 text-green-500" /> 应对建议
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="space-y-3">
                  {recommendations.map((rec, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 text-xs font-bold shrink-0">
                        {i + 1}
                      </span>
                      <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">{rec}</p>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
