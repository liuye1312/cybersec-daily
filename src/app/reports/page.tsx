'use client';

import { useState, useEffect } from 'react';
import { FileText, Download, Loader2, Sparkles, BarChart3, AlertTriangle, Shield, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface Stats {
  total: number;
  byCategory: { category: string; count: number }[];
  byThreat: { threat_level: string; count: number }[];
  topArticles: { id: string; title: string; url: string; source_name: string | null; threat_level: string | null }[];
}

interface AIReport {
  overview: string;
  key_events: string[];
  threat_analysis: string;
  category_insights: string;
  recommendations: string[];
  risk_level: string;
}

export default function ReportsPage() {
  const [type, setType] = useState<'weekly' | 'monthly'>('weekly');
  const [stats, setStats] = useState<Stats | null>(null);
  const [label, setLabel] = useState('');
  const [loading, setLoading] = useState(true);
  const [aiReport, setAiReport] = useState<AIReport | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setAiReport(null);
    fetch(`/api/reports?type=${type}`)
      .then(res => res.json())
      .then(data => {
        setStats(data.stats);
        setLabel(data.label);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [type]);

  const handleGenerateAI = async () => {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      });
      const data = await res.json();
      if (res.ok) {
        setAiReport(data.report);
      } else {
        setError(data.error || '生成失败');
      }
    } catch {
      setError('网络错误');
    } finally {
      setGenerating(false);
    }
  };

  const handleExport = () => {
    window.open(`/api/reports?type=${type}&export=markdown`, '_blank');
  };

  const riskConfig: Record<string, { label: string; className: string }> = {
    high: { label: '高风险', className: 'bg-red-500 text-white' },
    medium: { label: '中风险', className: 'bg-yellow-500 text-white' },
    low: { label: '低风险', className: 'bg-green-500 text-white' },
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <FileText className="h-6 w-6 text-blue-600" /> 周报月报
          </h1>
          <p className="text-sm text-zinc-500 mt-1">{label}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4 mr-1" /> 导出 Markdown
          </Button>
          <Button
            size="sm"
            onClick={handleGenerateAI}
            disabled={generating}
            className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
          >
            {generating ? (
              <><Loader2 className="h-4 w-4 mr-1 animate-spin" /> 生成中...</>
            ) : (
              <><Sparkles className="h-4 w-4 mr-1" /> AI 生成报告</>
            )}
          </Button>
        </div>
      </div>

      {/* Type Toggle */}
      <div className="flex gap-2 mb-6">
        <Button
          variant={type === 'weekly' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setType('weekly')}
        >
          周报（近7天）
        </Button>
        <Button
          variant={type === 'monthly' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setType('monthly')}
        >
          月报（近30天）
        </Button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Stats Overview */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <BarChart3 className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-xs text-zinc-500">文章总数</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <AlertTriangle className="h-8 w-8 text-red-500" />
              <div>
                <p className="text-2xl font-bold">{stats.byThreat.find(t => t.threat_level === 'high')?.count || 0}</p>
                <p className="text-xs text-zinc-500">高危文章</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <Shield className="h-8 w-8 text-green-500" />
              <div>
                <p className="text-2xl font-bold">{stats.byCategory.length}</p>
                <p className="text-xs text-zinc-500">涉及分类</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* AI Report */}
      {aiReport && (
        <Card className="mb-6 border-blue-200 dark:border-blue-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-blue-500" /> AI 安全态势分析
              {aiReport.risk_level && (
                <Badge className={riskConfig[aiReport.risk_level]?.className || ''}>
                  {riskConfig[aiReport.risk_level]?.label || aiReport.risk_level}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">总体态势</h4>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{aiReport.overview}</p>
            </div>

            {aiReport.key_events && aiReport.key_events.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">重点事件</h4>
                <ul className="text-sm text-zinc-600 dark:text-zinc-400 space-y-1">
                  {aiReport.key_events.map((e, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-blue-500 mt-1">•</span> {e}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <h4 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">威胁趋势</h4>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{aiReport.threat_analysis}</p>
            </div>

            <div>
              <h4 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">分类洞察</h4>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{aiReport.category_insights}</p>
            </div>

            {aiReport.recommendations && aiReport.recommendations.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">行动建议</h4>
                <ul className="text-sm text-zinc-600 dark:text-zinc-400 space-y-1">
                  {aiReport.recommendations.map((r, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <TrendingUp className="h-3 w-3 text-green-500 mt-1 shrink-0" /> {r}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Category & Threat Distribution */}
      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">分类分布</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {stats.byCategory.map(cat => (
                <div key={cat.category} className="flex items-center justify-between">
                  <span className="text-sm">{cat.category}</span>
                  <Badge variant="secondary">{cat.count}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">威胁等级</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {stats.byThreat.map(t => (
                <div key={t.threat_level} className="flex items-center justify-between">
                  <span className="text-sm flex items-center gap-2">
                    <span className={cn(
                      'w-2 h-2 rounded-full',
                      t.threat_level === 'high' ? 'bg-red-500' :
                      t.threat_level === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                    )} />
                    {t.threat_level === 'high' ? '高危' : t.threat_level === 'medium' ? '中危' : '低危'}
                  </span>
                  <Badge variant="secondary">{t.count}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Top Articles */}
      {stats && stats.topArticles.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-red-500" /> 高危文章 TOP 10
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {stats.topArticles.map((a, i) => (
              <div key={a.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800">
                <span className="text-sm font-mono text-zinc-400 w-6">#{i + 1}</span>
                <a href={a.url} target="_blank" rel="noopener noreferrer" className="flex-1 text-sm text-zinc-800 dark:text-zinc-200 hover:text-blue-600 truncate">
                  {a.title}
                </a>
                <span className="text-xs text-zinc-400 shrink-0">{a.source_name}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
