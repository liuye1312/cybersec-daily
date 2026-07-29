'use client';

import { useState, useEffect } from 'react';
import { Star, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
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

export default function FavoritesPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFavorites = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/articles?starred=true');
      const data = await res.json();
      setArticles(data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchFavorites(); }, []);

  const handleUnstar = async (id: string) => {
    await fetch('/api/articles', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'mark-starred', id, starred: false }),
    });
    fetchFavorites();
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <Star className="h-6 w-6 text-amber-500" /> 我的收藏
        </h1>
        <p className="text-sm text-zinc-500 mt-1">共 {articles.length} 篇收藏文章</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : articles.length === 0 ? (
        <div className="text-center py-16 text-zinc-500">
          <Star className="h-12 w-12 mx-auto mb-4 text-zinc-300" />
          <p className="text-lg">暂无收藏文章</p>
          <p className="text-sm mt-2">在文章卡片上点击收藏按钮即可添加</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {articles.map((article) => (
            <div key={article.id} className="relative group">
              <ArticleCard article={article} />
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => handleUnstar(article.id)}
                title="取消收藏"
              >
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
