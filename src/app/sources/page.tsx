'use client';

import { useState, useEffect } from 'react';
import { Plus, Trash2, ToggleLeft, ToggleRight, Rss } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface RssSource {
  id: string;
  name: string;
  url: string;
  category: string | null;
  enabled: number;
  created_at: string;
}

export default function SourcesPage() {
  const [sources, setSources] = useState<RssSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newSource, setNewSource] = useState({ name: '', url: '', category: '综合安全' });

  const fetchSources = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/sources');
      const data = await res.json();
      setSources(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSources(); }, []);

  const handleAdd = async () => {
    if (!newSource.name || !newSource.url) return;
    await fetch('/api/sources', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add', ...newSource }),
    });
    setNewSource({ name: '', url: '', category: '综合安全' });
    setDialogOpen(false);
    fetchSources();
  };

  const handleToggle = async (id: string, enabled: number) => {
    await fetch('/api/sources', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update', id, enabled: enabled ? 0 : 1 }),
    });
    fetchSources();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除此来源？')) return;
    await fetch('/api/sources', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete', id }),
    });
    fetchSources();
  };

  // Group sources by category
  const grouped = sources.reduce((acc, s) => {
    const cat = s.category || '其他';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(s);
    return acc;
  }, {} as Record<string, RssSource[]>);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">来源管理</h1>
          <p className="text-sm text-zinc-500 mt-1">管理 RSS/Atom 订阅源</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium h-9 px-4 py-2 bg-blue-600 text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4 mr-1" /> 添加来源
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>添加 RSS 来源</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div>
                <label className="text-sm font-medium">名称</label>
                <Input
                  value={newSource.name}
                  onChange={(e) => setNewSource({ ...newSource, name: e.target.value })}
                  placeholder="e.g. The Hacker News"
                />
              </div>
              <div>
                <label className="text-sm font-medium">RSS URL</label>
                <Input
                  value={newSource.url}
                  onChange={(e) => setNewSource({ ...newSource, url: e.target.value })}
                  placeholder="https://..."
                />
              </div>
              <div>
                <label className="text-sm font-medium">分类</label>
                <Input
                  value={newSource.category}
                  onChange={(e) => setNewSource({ ...newSource, category: e.target.value })}
                  placeholder="综合安全 / 漏洞披露 / AI+安全 / 中文源"
                />
              </div>
              <Button onClick={handleAdd} className="w-full">添加</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([category, items]) => (
            <div key={category}>
              <h2 className="text-lg font-semibold text-zinc-800 dark:text-zinc-200 mb-3">
                {category}
              </h2>
              <div className="grid gap-3">
                {items.map((source) => (
                  <Card key={source.id}>
                    <CardContent className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-3">
                        <Rss className={`h-5 w-5 ${source.enabled ? 'text-blue-600' : 'text-zinc-300'}`} />
                        <div>
                          <p className={`font-medium ${!source.enabled && 'text-zinc-400'}`}>
                            {source.name}
                          </p>
                          <p className="text-xs text-zinc-500 truncate max-w-md">{source.url}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={source.enabled ? 'default' : 'secondary'} className="text-xs">
                          {source.enabled ? '启用' : '禁用'}
                        </Badge>
                        <Button variant="ghost" size="icon" onClick={() => handleToggle(source.id, source.enabled)}>
                          {source.enabled
                            ? <ToggleRight className="h-5 w-5 text-blue-600" />
                            : <ToggleLeft className="h-5 w-5 text-zinc-400" />
                          }
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(source.id)}>
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
