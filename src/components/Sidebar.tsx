'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Newspaper,
  Rss,
  Settings,
  BarChart3,
  Shield,
  RefreshCw,
  Sparkles,
  Radar,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';

const navItems = [
  { href: '/', label: '资讯首页', icon: Newspaper },
  { href: '/briefing', label: '每日简报', icon: Sparkles, highlight: true },
  { href: '/threat-radar', label: '态势雷达', icon: Radar, highlight: true },
  { href: '/dashboard', label: '数据面板', icon: BarChart3 },
  { href: '/sources', label: '来源管理', icon: Rss },
  { href: '/settings', label: '系统设置', icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [collecting, setCollecting] = useState(false);
  const [collectResult, setCollectResult] = useState<string | null>(null);

  const handleCollect = async () => {
    setCollecting(true);
    setCollectResult(null);
    try {
      const res = await fetch('/api/collect', { method: 'POST' });
      if (res.ok) {
        setCollectResult('收集已启动，后台运行中...');
      } else {
        const data = await res.json();
        setCollectResult(data.error || '启动失败');
      }
    } catch {
      setCollectResult('网络错误');
    } finally {
      setCollecting(false);
      setTimeout(() => setCollectResult(null), 5000);
    }
  };

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 flex flex-col z-50">
      {/* Logo */}
      <div className="p-6 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-3">
          <Shield className="h-8 w-8 text-blue-600" />
          <div>
            <h1 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">CyberSec</h1>
            <p className="text-xs text-zinc-500">每日安全资讯</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-auto">
        <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 px-3">导航</p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors relative',
                isActive
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                  : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800',
                item.highlight && !isActive && 'text-amber-600 dark:text-amber-400'
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
              {item.highlight && (
                <span className="ml-auto text-[10px] bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 rounded-full font-bold">
                  NEW
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Manual Collect Button */}
      <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
        <button
          onClick={handleCollect}
          disabled={collecting}
          className={cn(
            'w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors',
            collecting
              ? 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-600'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          )}
        >
          <RefreshCw className={cn('h-4 w-4', collecting && 'animate-spin')} />
          {collecting ? '收集中...' : '立即收集'}
        </button>
        {collectResult && (
          <p className="text-xs text-center text-zinc-500">{collectResult}</p>
        )}
      </div>
    </aside>
  );
}
