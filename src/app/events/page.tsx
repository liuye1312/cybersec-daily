'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Flame, RefreshCw, Loader2, AlertTriangle, Clock, Newspaper, ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface SecurityEvent {
  id: string;
  title: string;
  summary: string | null;
  severity: string | null;
  first_seen_at: string;
  last_updated_at: string;
  article_count: number;
  status: string;
}

interface Article {
  id: string;
  title: string;
  url: string;
  source_name: string | null;
  published_at: string | null;
  threat_level: string | null;
  category: string | null;
}

const severityConfig: Record<string, { label: string; className: string }> = {
  high: { label: '高危', className: 'bg-red-500 text-white' },
  medium: { label: '中危', className: 'bg-yellow-500 text-white' },
  low: { label: '低危', className: 'bg-green-500 text-white' },
};

export default function EventsPage() {
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedEvent, setExpandedEvent] = useState<string | null>(null);
  const [eventArticles, setEventArticles] = useState<Record<string, Article[]>>({});

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/events');
      const data = await res.json();
      setEvents(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchEvents(); }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch('/api/events', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        await fetchEvents();
      } else {
        setError(data.error || '聚合失败');
      }
    } catch {
      setError('网络错误');
    } finally {
      setGenerating(false);
    }
  };

  const toggleExpand = async (eventId: string) => {
    if (expandedEvent === eventId) {
      setExpandedEvent(null);
      return;
    }
    setExpandedEvent(eventId);
    if (!eventArticles[eventId]) {
      const res = await fetch(`/api/events?event_id=${eventId}`);
      const articles = await res.json();
      setEventArticles(prev => ({ ...prev, [eventId]: articles }));
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Flame className="h-6 w-6 text-orange-500" /> 热点事件
          </h1>
          <p className="text-sm text-zinc-500 mt-1">AI 自动聚合近3天同一安全事件的多篇报道</p>
        </div>
        <Button
          onClick={handleGenerate}
          disabled={generating}
          className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white"
        >
          {generating ? (
            <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> AI 聚合中...</>
          ) : (
            <><RefreshCw className="h-4 w-4 mr-2" /> 重新聚合</>
          )}
        </Button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : events.length === 0 ? (
        <Card>
          <CardContent className="text-center py-16">
            <Flame className="h-12 w-12 text-zinc-300 mx-auto mb-4" />
            <p className="text-zinc-500 mb-2">暂无聚合事件</p>
            <p className="text-sm text-zinc-400">点击"重新聚合"按钮，AI 将分析近3天文章并识别热点事件</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {events.map((event) => {
            const severity = event.severity ? severityConfig[event.severity] : null;
            const isExpanded = expandedEvent === event.id;
            const articles = eventArticles[event.id];

            return (
              <Card key={event.id} className="overflow-hidden">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        {severity && (
                          <Badge className={severity.className}>
                            <AlertTriangle className="h-3 w-3 mr-1" />{severity.label}
                          </Badge>
                        )}
                        <Badge variant="outline" className="text-xs">
                          <Newspaper className="h-3 w-3 mr-1" />{event.article_count} 篇报道
                        </Badge>
                      </div>
                      <CardTitle className="text-base">{event.title}</CardTitle>
                      {event.summary && (
                        <p className="text-sm text-zinc-500 mt-1 line-clamp-2">{event.summary}</p>
                      )}
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => toggleExpand(event.id)}>
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-zinc-400 mt-2">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(event.first_seen_at).toLocaleString('zh-CN')}
                    </span>
                  </div>
                </CardHeader>

                {isExpanded && (
                  <CardContent className="pt-0">
                    <div className="border-t border-zinc-100 dark:border-zinc-800 pt-3 space-y-2">
                      {!articles ? (
                        <p className="text-sm text-zinc-400 text-center py-4">加载中...</p>
                      ) : articles.length === 0 ? (
                        <p className="text-sm text-zinc-400 text-center py-4">无关联文章</p>
                      ) : (
                        articles.map((article) => (
                          <div key={article.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800">
                            <div className="flex-1 min-w-0">
                              <Link href={`/articles/${article.id}`} className="text-sm font-medium text-zinc-800 dark:text-zinc-200 hover:text-blue-600 truncate block">
                                {article.title}
                              </Link>
                              <div className="flex items-center gap-2 text-xs text-zinc-400 mt-0.5">
                                <span>{article.source_name}</span>
                                {article.published_at && (
                                  <span>{new Date(article.published_at).toLocaleDateString('zh-CN')}</span>
                                )}
                              </div>
                            </div>
                            {article.threat_level && (
                              <Badge variant="outline" className="text-xs shrink-0">
                                {article.threat_level}
                              </Badge>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
