'use client';

import { useState, useEffect } from 'react';
import { FileText, AlertTriangle, Target, TrendingUp, CheckCircle2, Calendar, Sparkles, Loader2, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface Briefing {
  id: string;
  date: string;
  executive_summary: string | null;
  top_threats: string | null;
  threat_landscape: string | null;
  action_items: string | null;
  trends: string | null;
  article_count: number;
  generated_at: string;
}

const threatColors: Record<string, string> = {
  high: 'bg-red-500',
  medium: 'bg-yellow-500',
  low: 'bg-green-500',
};

// Get local date in YYYY-MM-DD format
function getLocalDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function BriefingPage() {
  const [briefing, setBriefing] = useState<Briefing | null>(null);
  const [briefings, setBriefings] = useState<Briefing[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(getLocalDate());

  const fetchBriefing = async (date?: string) => {
    setLoading(true);
    setError(null);
    const d = date || selectedDate;
    try {
      const res = await fetch(`/api/briefing?date=${d}`);
      if (res.ok) {
        const data = await res.json();
        if (data.id) setBriefing(data);
        else setBriefing(null);
      } else {
        setBriefing(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchBriefingList = async () => {
    const res = await fetch('/api/briefing?list=true');
    if (res.ok) {
      const data = await res.json();
      setBriefings(data);
    }
  };

  useEffect(() => {
    fetchBriefing();
    fetchBriefingList();
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch('/api/briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: selectedDate }),
      });
      const data = await res.json();
      if (res.ok) {
        setBriefing(data);
        fetchBriefingList();
      } else {
        setError(data.error || '生成简报失败，请重试');
      }
    } catch (e) {
      setError('网络请求失败，请检查服务器是否正常运行');
    } finally {
      setGenerating(false);
    }
  };

  const topThreats = briefing?.top_threats ? JSON.parse(briefing.top_threats) : [];
  const actionItems = briefing?.action_items ? JSON.parse(briefing.action_items) : [];
  const trends = briefing?.trends ? JSON.parse(briefing.trends) : [];

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-amber-500" />
            每日安全简报
          </h1>
          <p className="text-sm text-zinc-500 mt-1">AI 自动生成的每日安全态势高管摘要</p>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => { setSelectedDate(e.target.value); fetchBriefing(e.target.value); }}
            className="px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm bg-white dark:bg-zinc-900"
          />
          <Button onClick={handleGenerate} disabled={generating}>
            {generating ? (
              <><Loader2 className="h-4 w-4 mr-1 animate-spin" /> AI生成中...</>
            ) : (
              <><Sparkles className="h-4 w-4 mr-1" /> {briefing ? '重新生成' : '生成简报'}</>
            )}
          </Button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg flex gap-3">
          <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-red-700 dark:text-red-300">生成失败</p>
            <p className="text-sm text-red-600 dark:text-red-400 mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Briefing History */}
      {briefings.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {briefings.slice(0, 7).map((b) => (
            <Badge
              key={b.id}
              variant={b.date === selectedDate && briefing ? 'default' : 'outline'}
              className="cursor-pointer"
              onClick={() => { setSelectedDate(b.date); fetchBriefing(b.date); }}
            >
              <Calendar className="h-3 w-3 mr-1" />
              {b.date} ({b.article_count}篇)
            </Badge>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : !briefing && !error ? (
        <div className="text-center py-20">
          <FileText className="h-16 w-16 text-zinc-300 mx-auto mb-4" />
          <p className="text-lg text-zinc-500">{selectedDate} 暂无简报</p>
          <p className="text-sm text-zinc-400 mt-2">
            请先点击左下角<span className="text-blue-600 font-medium">「立即收集」</span>收集文章，等待收集完成后再点击<span className="text-amber-600 font-medium">「生成简报」</span>
          </p>
        </div>
      ) : !briefing && error ? (
        <div className="text-center py-20">
          <FileText className="h-16 w-16 text-zinc-300 mx-auto mb-4" />
          <p className="text-lg text-zinc-500">{selectedDate} 暂无简报</p>
        </div>
      ) : briefing && (
        <div className="space-y-6">
          {/* Executive Summary */}
          <Card className="border-l-4 border-l-blue-600">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-600" />
                执行摘要
              </CardTitle>
              <p className="text-xs text-zinc-400">
                {briefing.date} · 基于 {briefing.article_count} 篇文章 · 生成于 {new Date(briefing.generated_at).toLocaleString('zh-CN')}
              </p>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                {briefing.executive_summary}
              </p>
            </CardContent>
          </Card>

          {/* Top Threats */}
          {topThreats.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-500" />
                  重点威胁
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {topThreats.map((threat: any, i: number) => (
                  <div key={i} className="flex gap-3 p-3 bg-zinc-50 dark:bg-zinc-900 rounded-lg">
                    <div className={`w-1 rounded-full ${threatColors[threat.level] || 'bg-zinc-400'}`} />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-sm font-semibold">{threat.title}</h4>
                        <Badge variant={threat.level === 'high' ? 'destructive' : 'secondary'} className="text-xs">
                          {threat.level === 'high' ? '高危' : threat.level === 'medium' ? '中危' : '低危'}
                        </Badge>
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">{threat.summary}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Threat Landscape */}
            {briefing.threat_landscape && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Target className="h-4 w-4 text-orange-500" />
                    威胁态势
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed whitespace-pre-wrap">
                    {briefing.threat_landscape}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Action Items */}
            {actionItems.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    行动建议
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {actionItems.map((item: string, i: number) => (
                      <li key={i} className="flex gap-2 text-sm">
                        <span className="text-blue-500 font-bold shrink-0">{i + 1}.</span>
                        <span className="text-zinc-700 dark:text-zinc-300">{item}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Trends */}
          {trends.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <TrendingUp className="h-4 w-4 text-purple-500" />
                  行业趋势
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {trends.map((trend: string, i: number) => (
                    <div key={i} className="flex gap-2 items-start p-3 bg-purple-50 dark:bg-purple-950/30 rounded-lg">
                      <TrendingUp className="h-4 w-4 text-purple-500 shrink-0 mt-0.5" />
                      <span className="text-sm text-zinc-700 dark:text-zinc-300">{trend}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
