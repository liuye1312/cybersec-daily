'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, Filter, ChevronLeft, ChevronRight, Eye, EyeOff, Star } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import ArticleCard from '@/components/ArticleCard';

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

const categories = ['all', '厂商动态', '技术研究', '政策法规', '安全事件·漏洞'];
const categoryLabels: Record<string, string> = {
  all: '全部',
  '厂商动态': '🏢 厂商动态',
  '技术研究': '🔬 技术研究',
  '政策法规': '📜 政策法规',
  '安全事件·漏洞': '🚨 安全事件·漏洞',
};

const viewFilters = [
  { key: 'all', label: '全部', icon: null },
  { key: 'unread', label: '未读', icon: EyeOff },
  { key: 'read', label: '已读', icon: Eye },
  { key: 'starred', label: '收藏', icon: Star },
];

export default function HomePage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [viewFilter, setViewFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState('all');

  // Fetch user role from settings
  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => { if (data.user_role) setUserRole(data.user_role); })
      .catch(() => {});
  }, []);

  const fetchArticles = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      limit: '20',
      ...(category !== 'all' && { category }),
      ...(search && { search }),
      ...(userRole !== 'all' && { role: userRole }),
    });

    // Handle view filters
    if (viewFilter === 'starred') {
      params.set('starred', 'true');
    } else if (viewFilter === 'unread') {
      params.set('unreadOnly', 'true');
    }

    try {
      const res = await fetch(`/api/articles?${params}`);
      const data = await res.json();
      setArticles(data.articles || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
    } finally {
      setLoading(false);
    }
  }, [page, category, search, viewFilter, userRole]);

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchArticles();
  };

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
          网络安全资讯
        </h1>
        <p className="text-sm text-zinc-500 mt-1">
          自动收集的最近24小时安全动态 · 共 {total} 篇
        </p>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <form onSubmit={handleSearch} className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索文章标题或摘要..."
              className="pl-10"
            />
          </div>
          <Button type="submit" variant="outline" size="icon">
            <Filter className="h-4 w-4" />
          </Button>
        </form>
      </div>

      {/* View Filter Tabs */}
      <div className="flex flex-wrap gap-2 mb-4">
        {viewFilters.map((vf) => {
          const Icon = vf.icon;
          return (
            <Badge
              key={vf.key}
              variant={viewFilter === vf.key ? 'default' : 'outline'}
              className={`cursor-pointer flex items-center gap-1 ${viewFilter === vf.key ? 'bg-blue-600' : ''}`}
              onClick={() => { setViewFilter(vf.key); setPage(1); }}
            >
              {Icon && <Icon className="h-3 w-3" />}
              {vf.label}
            </Badge>
          );
        })}
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {categories.map((cat) => (
          <Badge
            key={cat}
            variant={category === cat ? 'default' : 'outline'}
            className={`cursor-pointer ${category === cat ? 'bg-blue-600' : ''}`}
            onClick={() => { setCategory(cat); setPage(1); }}
          >
            {categoryLabels[cat]}
          </Badge>
        ))}
      </div>

      {/* Article List */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : articles.length === 0 ? (
        <div className="text-center py-16 text-zinc-500">
          <p className="text-lg">暂无文章</p>
          <p className="text-sm mt-2">点击侧边栏的"立即收集"按钮开始收集资讯</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {articles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-8">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage(p => p - 1)}
          >
            <ChevronLeft className="h-4 w-4 mr-1" /> 上一页
          </Button>
          <span className="text-sm text-zinc-500">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage(p => p + 1)}
          >
            下一页 <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      )}
    </div>
  );
}
