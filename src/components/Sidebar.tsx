'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  Newspaper,
  Rss,
  Settings,
  BarChart3,
  Shield,
  RefreshCw,
  Sparkles,
  Star,
  Calendar,
  Flame,
  FileText,
  Sun,
  Moon,
  Monitor,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState, useEffect } from 'react';

const navItems = [
  { href: '/', label: '资讯首页', icon: Newspaper },
  { href: '/favorites', label: '我的收藏', icon: Star },
  { href: '/events', label: '热点事件', icon: Flame, highlight: true },
  { href: '/briefing', label: '每日简报', icon: Sparkles },
  { href: '/reports', label: '周报月报', icon: FileText },
  { href: '/calendar', label: '事件日历', icon: Calendar },
  { href: '/dashboard', label: '数据面板', icon: BarChart3 },
  { href: '/sources', label: '来源管理', icon: Rss },
  { href: '/settings', label: '系统设置', icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [collecting, setCollecting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const showMessage = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(null), 6000);
  };

  const handleCollect = async () => {
    setCollecting(true);
    setMessage(null);
    try {
      const res = await fetch('/api/collect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'collect' }),
      });
      if (res.ok) {
        showMessage('收集已启动，后台运行中...');
      } else {
        const data = await res.json();
        showMessage(data.error || '启动失败');
      }
    } catch {
      showMessage('网络错误');
    } finally {
      setCollecting(false);
    }
  };

  const cycleTheme = () => {
    if (theme === 'light') setTheme('dark');
    else if (theme === 'dark') setTheme('system');
    else setTheme('light');
  };

  const themeIcon = mounted ? (
    theme === 'dark' ? <Moon className="h-4 w-4" /> :
    theme === 'light' ? <Sun className="h-4 w-4" /> :
    <Monitor className="h-4 w-4" />
  ) : <Monitor className="h-4 w-4" />;

  const themeLabel = mounted ? (
    theme === 'dark' ? '深色' : theme === 'light' ? '浅色' : '跟随系统'
  ) : '主题';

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

      {/* Manual Collect Button + Theme Toggle */}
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

        <button
          onClick={cycleTheme}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          {themeIcon}
          {themeLabel}
        </button>

        {message && (
          <p className="text-xs text-center text-zinc-500 leading-relaxed">{message}</p>
        )}
      </div>
    </aside>
  );
}
