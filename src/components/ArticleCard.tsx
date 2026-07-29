'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ExternalLink, Clock, Tag, AlertTriangle, Globe, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface Article {
  id: string;
  title: string;
  summary: string | null;
  url: string;
  source_name: string | null;
  category: string | null;
  region: string | null;
  threat_level: string | null;
  tags: string | null;
  published_at: string | null;
  is_read: number;
  is_starred: number;
  cve_ids: string | null;
  matched_keywords: string | null;
}

const categoryColors: Record<string, string> = {
  '厂商动态': 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  '技术研究': 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300',
  '政策法规': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300',
  '安全事件·漏洞': 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
  '未分类': 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
};

const categoryIcons: Record<string, string> = {
  '厂商动态': '🏢',
  '技术研究': '🔬',
  '政策法规': '📜',
  '安全事件·漏洞': '🚨',
};

const threatBadges: Record<string, { label: string; className: string }> = {
  high: { label: '高危', className: 'bg-red-500 text-white' },
  medium: { label: '中危', className: 'bg-yellow-500 text-white' },
  low: { label: '低危', className: 'bg-green-500 text-white' },
};

function formatDate(dateStr: string | null) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function ArticleCard({ article }: { article: Article }) {
  const [starred, setStarred] = useState(article.is_starred === 1);
  const tags: string[] = article.tags ? JSON.parse(article.tags) : [];
  const threat = article.threat_level ? threatBadges[article.threat_level] : null;
  const categoryClass = categoryColors[article.category || '未分类'] || categoryColors['未分类'];
  const catIcon = article.category ? (categoryIcons[article.category] || '') : '';
  const cveIds: string[] = article.cve_ids ? JSON.parse(article.cve_ids) : [];
  const matchedKeywords: string[] = article.matched_keywords ? JSON.parse(article.matched_keywords) : [];

  const handleToggleStar = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const newState = !starred;
    setStarred(newState);
    try {
      await fetch('/api/articles', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark-starred', id: article.id, starred: newState }),
      });
    } catch {
      setStarred(!newState);
    }
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/articles/${article.id}`} className="flex-1">
            <CardTitle className="text-base leading-snug hover:text-blue-600 line-clamp-2">
              {article.title}
            </CardTitle>
          </Link>
          {threat && (
            <Badge className={`${threat.className} shrink-0`}>
              <AlertTriangle className="h-3 w-3 mr-1" />
              {threat.label}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          {article.category && (
            <Badge variant="outline" className={categoryClass}>
              {catIcon} {article.category}
            </Badge>
          )}
          {article.region && (
            <Badge variant="outline" className="text-xs">
              <Globe className="h-3 w-3 mr-1" /> {article.region}
            </Badge>
          )}
          {article.source_name && (
            <span className="text-xs text-zinc-500">{article.source_name}</span>
          )}
          {article.published_at && (
            <span className="text-xs text-zinc-400 flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatDate(article.published_at)}
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {article.summary && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-3 mb-3">
            {article.summary}
          </p>
        )}
        <div className="flex items-center justify-between">
          <div className="flex flex-wrap gap-1">
            {tags.slice(0, 3).map((tag, i) => (
              <Badge key={i} variant="secondary" className="text-xs">
                <Tag className="h-3 w-3 mr-1" />
                {tag}
              </Badge>
            ))}
            {cveIds.slice(0, 2).map((cve, i) => (
              <a
                key={`cve-${i}`}
                href={`https://nvd.nist.gov/vuln/detail/${cve}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-orange-100 text-orange-700 hover:bg-orange-200 dark:bg-orange-900 dark:text-orange-300"
              >
                {cve}
              </a>
            ))}
            {matchedKeywords.map((kw, i) => (
              <Badge key={`kw-${i}`} variant="default" className="text-xs bg-amber-500">
                {kw}
              </Badge>
            ))}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleToggleStar}
              className={cn(
                'p-1.5 rounded-md border transition-colors',
                starred
                  ? 'text-amber-500 border-amber-300 bg-amber-50 dark:bg-amber-950 dark:border-amber-700'
                  : 'text-zinc-400 border-zinc-200 hover:text-amber-500 hover:border-amber-300 dark:text-zinc-500 dark:border-zinc-700 dark:hover:text-amber-400'
              )}
              title={starred ? '取消收藏' : '收藏'}
            >
              <Star className={cn('h-4 w-4', starred && 'fill-amber-500')} />
            </button>
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-600 hover:underline flex items-center gap-1"
            >
              原文 <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
