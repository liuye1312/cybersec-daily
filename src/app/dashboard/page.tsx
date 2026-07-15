'use client';

import { useState, useEffect } from 'react';
import { BarChart3, Newspaper, Rss, Clock, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface Stats {
  totalArticles: number;
  totalSources: number;
  lastCollection: {
    started_at: string;
    status: string;
    articles_collected: number;
  } | null;
  byCategory: { category: string; count: number }[];
  bySource: { source_name: string; count: number }[];
  last7Days: { date: string; count: number }[];
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/stats')
      .then(res => res.json())
      .then(data => {
        setStats(data);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!stats) return null;

  const maxCategoryCount = Math.max(...stats.byCategory.map(c => c.count), 1);
  const maxSourceCount = Math.max(...stats.bySource.map(s => s.count), 1);
  const maxDayCount = Math.max(...stats.last7Days.map(d => d.count), 1);

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">数据面板</h1>
        <p className="text-sm text-zinc-500 mt-1">统计概览与趋势分析</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <Newspaper className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.totalArticles}</p>
              <p className="text-sm text-zinc-500">总文章数</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
              <Rss className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.totalSources}</p>
              <p className="text-sm text-zinc-500">活跃来源</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-lg">
              <Clock className="h-6 w-6 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {stats.lastCollection ? stats.lastCollection.articles_collected : 0}
              </p>
              <p className="text-sm text-zinc-500">
                最近收集 ·{' '}
                {stats.lastCollection ? (
                  <Badge variant={stats.lastCollection.status === 'success' ? 'default' : 'destructive'} className="text-xs">
                    {stats.lastCollection.status === 'success' ? '成功' : stats.lastCollection.status}
                  </Badge>
                ) : '无记录'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 7-Day Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4" /> 近7天收集趋势
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats.last7Days.length === 0 ? (
              <p className="text-sm text-zinc-500 text-center py-8">暂无数据</p>
            ) : (
              <div className="flex items-end gap-2 h-40">
                {stats.last7Days.map((day) => (
                  <div key={day.date} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-xs text-zinc-500">{day.count}</span>
                    <div
                      className="w-full bg-blue-500 rounded-t transition-all"
                      style={{ height: `${(day.count / maxDayCount) * 100}%`, minHeight: '4px' }}
                    />
                    <span className="text-xs text-zinc-400">
                      {new Date(day.date).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Category Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4" /> 分类分布
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats.byCategory.length === 0 ? (
              <p className="text-sm text-zinc-500 text-center py-8">暂无数据</p>
            ) : (
              <div className="space-y-3">
                {stats.byCategory.map((cat) => (
                  <div key={cat.category}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm">{cat.category}</span>
                      <span className="text-sm text-zinc-500">{cat.count}</span>
                    </div>
                    <div className="h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full transition-all"
                        style={{ width: `${(cat.count / maxCategoryCount) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Sources */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Rss className="h-4 w-4" /> 来源文章数 TOP 10
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats.bySource.length === 0 ? (
              <p className="text-sm text-zinc-500 text-center py-8">暂无数据</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {stats.bySource.map((source, i) => (
                  <div key={source.source_name} className="flex items-center gap-3">
                    <span className="text-sm font-mono text-zinc-400 w-6">#{i + 1}</span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm truncate">{source.source_name}</span>
                        <span className="text-sm text-zinc-500">{source.count}</span>
                      </div>
                      <div className="h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500 rounded-full transition-all"
                          style={{ width: `${(source.count / maxSourceCount) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
