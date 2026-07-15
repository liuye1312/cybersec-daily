'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Radar, Shield, AlertTriangle, Zap, Activity, Crosshair } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface ThreatRadarStats {
  threatDistribution: { threat_level: string; count: number }[];
  recentHighThreats: any[];
  categoryTrend: { category: string; threat_level: string; count: number }[];
  todayCount: number;
  weekHighCount: number;
  activeCategories: string[];
}

const threatConfig = {
  high: { label: '高危', color: '#ef4444', bgClass: 'bg-red-500', ringClass: 'ring-red-500/30' },
  medium: { label: '中危', color: '#eab308', bgClass: 'bg-yellow-500', ringClass: 'ring-yellow-500/30' },
  low: { label: '低危', color: '#22c55e', bgClass: 'bg-green-500', ringClass: 'ring-green-500/30' },
};

export default function ThreatRadarPage() {
  const [stats, setStats] = useState<ThreatRadarStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/threat-radar')
      .then(res => res.json())
      .then(data => { setStats(data); setLoading(false); });
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!stats) return null;

  const totalThreats = stats.threatDistribution.reduce((sum, t) => sum + t.count, 0);
  const highCount = stats.threatDistribution.find(t => t.threat_level === 'high')?.count || 0;
  const mediumCount = stats.threatDistribution.find(t => t.threat_level === 'medium')?.count || 0;
  const lowCount = stats.threatDistribution.find(t => t.threat_level === 'low')?.count || 0;

  // Calculate overall threat level
  const overallLevel = highCount > 5 ? 'critical' : highCount > 2 ? 'elevated' : highCount > 0 ? 'guarded' : 'normal';
  const overallConfig = {
    critical: { label: '严重', color: 'text-red-600', bg: 'bg-red-100 dark:bg-red-950', desc: '检测到大量高危威胁，需要立即关注' },
    elevated: { label: '升高', color: 'text-orange-600', bg: 'bg-orange-100 dark:bg-orange-950', desc: '存在多个高危威胁，建议加强监控' },
    guarded: { label: '警戒', color: 'text-yellow-600', bg: 'bg-yellow-100 dark:bg-yellow-950', desc: '存在少量高危威胁，保持警惕' },
    normal: { label: '正常', color: 'text-green-600', bg: 'bg-green-100 dark:bg-green-950', desc: '当前无重大威胁' },
  }[overallLevel];

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <Radar className="h-6 w-6 text-blue-600" />
          安全态势雷达
        </h1>
        <p className="text-sm text-zinc-500 mt-1">实时威胁等级可视化与安全态势评估</p>
      </div>

      {/* Overall Threat Level Indicator */}
      <Card className={`mb-6 ${overallConfig.bg}`}>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-zinc-500 mb-1">当前威胁态势等级</p>
              <div className="flex items-center gap-3">
                <div className={`relative`}>
                  <div className={`w-16 h-16 rounded-full ${overallLevel === 'critical' ? 'bg-red-500' : overallLevel === 'elevated' ? 'bg-orange-500' : overallLevel === 'guarded' ? 'bg-yellow-500' : 'bg-green-500'} flex items-center justify-center ring-4 ${overallLevel === 'critical' ? 'ring-red-500/30' : overallLevel === 'elevated' ? 'ring-orange-500/30' : overallLevel === 'guarded' ? 'ring-yellow-500/30' : 'ring-green-500/30'} ${overallLevel === 'critical' ? 'animate-pulse' : ''}`}>
                    <Shield className="h-8 w-8 text-white" />
                  </div>
                </div>
                <div>
                  <h2 className={`text-3xl font-bold ${overallConfig.color}`}>
                    {overallConfig.label}
                  </h2>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">{overallConfig.desc}</p>
                </div>
              </div>
            </div>
            <div className="text-right space-y-1">
              <p className="text-sm text-zinc-500">今日收集: <span className="font-bold text-lg">{stats.todayCount}</span> 篇</p>
              <p className="text-sm text-zinc-500">本周高危: <span className="font-bold text-lg text-red-600">{stats.weekHighCount}</span> 个</p>
              <p className="text-sm text-zinc-500">活跃分类: <span className="font-bold">{stats.activeCategories.length}</span> 个</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Threat Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Threat Gauge */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-4 w-4" /> 威胁分布
            </CardTitle>
          </CardHeader>
          <CardContent>
            {totalThreats === 0 ? (
              <p className="text-sm text-zinc-500 text-center py-8">暂无数据</p>
            ) : (
              <div className="space-y-4">
                {/* Visual bar */}
                <div className="h-6 rounded-full overflow-hidden flex bg-zinc-100 dark:bg-zinc-800">
                  {highCount > 0 && (
                    <div className="bg-red-500 transition-all" style={{ width: `${(highCount / totalThreats) * 100}%` }} />
                  )}
                  {mediumCount > 0 && (
                    <div className="bg-yellow-500 transition-all" style={{ width: `${(mediumCount / totalThreats) * 100}%` }} />
                  )}
                  {lowCount > 0 && (
                    <div className="bg-green-500 transition-all" style={{ width: `${(lowCount / totalThreats) * 100}%` }} />
                  )}
                </div>
                {/* Legend */}
                <div className="space-y-2">
                  {[
                    { level: 'high', count: highCount, config: threatConfig.high },
                    { level: 'medium', count: mediumCount, config: threatConfig.medium },
                    { level: 'low', count: lowCount, config: threatConfig.low },
                  ].map(({ level, count, config }) => (
                    <div key={level} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${config.bgClass}`} />
                        <span className="text-sm">{config.label}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold">{count}</span>
                        <span className="text-xs text-zinc-400">
                          ({totalThreats > 0 ? Math.round((count / totalThreats) * 100) : 0}%)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Category Heatmap */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Crosshair className="h-4 w-4" /> 分类热力图
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats.categoryTrend.length === 0 ? (
              <p className="text-sm text-zinc-500 text-center py-8">暂无数据</p>
            ) : (
              <div className="space-y-2">
                {Object.entries(
                  stats.categoryTrend.reduce((acc, ct) => {
                    if (!acc[ct.category]) acc[ct.category] = { high: 0, medium: 0, low: 0 };
                    acc[ct.category][ct.threat_level as keyof typeof acc[typeof ct.category]] = ct.count;
                    return acc;
                  }, {} as Record<string, { high: number; medium: number; low: number }>)
                ).map(([cat, levels]) => (
                  <div key={cat} className="flex items-center justify-between py-1">
                    <span className="text-xs truncate flex-1">{cat}</span>
                    <div className="flex gap-1">
                      {levels.high > 0 && <Badge className="bg-red-500 text-white text-xs px-1.5 py-0">{levels.high}</Badge>}
                      {levels.medium > 0 && <Badge className="bg-yellow-500 text-white text-xs px-1.5 py-0">{levels.medium}</Badge>}
                      {levels.low > 0 && <Badge className="bg-green-500 text-white text-xs px-1.5 py-0">{levels.low}</Badge>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Zap className="h-4 w-4" /> 快速统计
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-2 bg-zinc-50 dark:bg-zinc-900 rounded">
                <span className="text-sm">总威胁评估数</span>
                <span className="font-bold">{totalThreats}</span>
              </div>
              <div className="flex items-center justify-between p-2 bg-red-50 dark:bg-red-950/30 rounded">
                <span className="text-sm">高危占比</span>
                <span className="font-bold text-red-600">
                  {totalThreats > 0 ? Math.round((highCount / totalThreats) * 100) : 0}%
                </span>
              </div>
              <div className="flex items-center justify-between p-2 bg-zinc-50 dark:bg-zinc-900 rounded">
                <span className="text-sm">活跃来源分类</span>
                <span className="font-bold">{stats.activeCategories.length}</span>
              </div>
              <div className="flex flex-wrap gap-1 mt-2">
                {stats.activeCategories.map(cat => (
                  <Badge key={cat} variant="outline" className="text-xs">{cat}</Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent High Threats */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            最新高危威胁
          </CardTitle>
        </CardHeader>
        <CardContent>
          {stats.recentHighThreats.length === 0 ? (
            <p className="text-sm text-zinc-500 text-center py-8">暂无高危威胁</p>
          ) : (
            <div className="space-y-3">
              {stats.recentHighThreats.map((threat) => (
                <Link key={threat.id} href={`/articles/${threat.id}`}>
                  <div className="flex gap-3 p-3 bg-red-50 dark:bg-red-950/20 rounded-lg hover:bg-red-100 dark:hover:bg-red-950/40 transition-colors border border-red-200 dark:border-red-900">
                    <div className="w-1 bg-red-500 rounded-full shrink-0" />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {threat.title}
                      </h4>
                      <div className="flex items-center gap-2 mt-1">
                        {threat.category && <Badge variant="outline" className="text-xs">{threat.category}</Badge>}
                        {threat.source_name && <span className="text-xs text-zinc-500">{threat.source_name}</span>}
                        {threat.published_at && (
                          <span className="text-xs text-zinc-400">
                            {new Date(threat.published_at).toLocaleDateString('zh-CN')}
                          </span>
                        )}
                      </div>
                      {threat.summary && (
                        <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 line-clamp-2">{threat.summary}</p>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
