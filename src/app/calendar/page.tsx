'use client';

import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface DayData {
  date: string;
  count: number;
  high_count: number;
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

export default function CalendarPage() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [data, setData] = useState<DayData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/calendar?year=${year}&month=${month}`)
      .then(res => res.json())
      .then(result => {
        setData(result.data || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [year, month]);

  const prevMonth = () => {
    if (month === 1) { setYear(y => y - 1); setMonth(12); }
    else setMonth(m => m - 1);
  };

  const nextMonth = () => {
    if (month === 12) { setYear(y => y + 1); setMonth(1); }
    else setMonth(m => m + 1);
  };

  // Build calendar grid
  const firstDay = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const dataMap = new Map(data.map(d => [d.date, d]));

  const totalArticles = data.reduce((sum, d) => sum + d.count, 0);
  const totalHigh = data.reduce((sum, d) => sum + d.high_count, 0);
  const maxCount = Math.max(...data.map(d => d.count), 1);

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const getDateStr = (day: number) => `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  const getHeatColor = (count: number, highCount: number) => {
    if (count === 0) return '';
    if (highCount > 0) return 'bg-red-100 dark:bg-red-950 border-red-300 dark:border-red-800';
    const ratio = count / maxCount;
    if (ratio > 0.7) return 'bg-blue-200 dark:bg-blue-900 border-blue-300 dark:border-blue-700';
    if (ratio > 0.4) return 'bg-blue-100 dark:bg-blue-950 border-blue-200 dark:border-blue-800';
    return 'bg-blue-50 dark:bg-blue-950/50 border-blue-100 dark:border-blue-900';
  };

  const selectedData = selectedDate ? dataMap.get(selectedDate) : null;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <CalendarIcon className="h-6 w-6 text-blue-600" /> 事件日历
        </h1>
        <p className="text-sm text-zinc-500 mt-1">按月查看安全事件分布，红色标记表示存在高危事件</p>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-blue-600">{totalArticles}</p>
            <p className="text-xs text-zinc-500">本月文章</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-red-600">{totalHigh}</p>
            <p className="text-xs text-zinc-500">高危事件</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-green-600">{data.filter(d => d.count > 0).length}</p>
            <p className="text-xs text-zinc-500">活跃天数</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="icon" onClick={prevMonth}>
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <CardTitle className="text-lg">
              {year} 年 {month} 月
            </CardTitle>
            <Button variant="ghost" size="icon" onClick={nextMonth}>
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <>
              {/* Weekday headers */}
              <div className="grid grid-cols-7 mb-2">
                {WEEKDAYS.map(day => (
                  <div key={day} className="text-center text-xs font-medium text-zinc-400 py-1">
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar grid */}
              <div className="grid grid-cols-7 gap-1">
                {cells.map((day, i) => {
                  if (day === null) return <div key={`empty-${i}`} />;
                  const dateStr = getDateStr(day);
                  const dayData = dataMap.get(dateStr);
                  const isToday = dateStr === new Date().toISOString().slice(0, 10);
                  const isSelected = selectedDate === dateStr;

                  return (
                    <button
                      key={dateStr}
                      onClick={() => setSelectedDate(isSelected ? null : dateStr)}
                      className={cn(
                        'relative aspect-square rounded-lg border p-1 flex flex-col items-center justify-center transition-all hover:scale-105',
                        dayData && dayData.count > 0
                          ? getHeatColor(dayData.count, dayData.high_count)
                          : 'border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-800',
                        isToday && 'ring-2 ring-blue-500',
                        isSelected && 'ring-2 ring-amber-500'
                      )}
                    >
                      <span className={cn(
                        'text-sm font-medium',
                        isToday ? 'text-blue-600 font-bold' : 'text-zinc-700 dark:text-zinc-300'
                      )}>
                        {day}
                      </span>
                      {dayData && dayData.count > 0 && (
                        <span className="text-[10px] text-zinc-500 leading-none mt-0.5">
                          {dayData.count}篇
                        </span>
                      )}
                      {dayData && dayData.high_count > 0 && (
                        <AlertTriangle className="absolute top-0.5 right-0.5 h-3 w-3 text-red-500" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="flex items-center gap-4 mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800 text-xs text-zinc-500">
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded bg-blue-50 border border-blue-100 dark:bg-blue-950 dark:border-blue-900"></span>
                  少量
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded bg-blue-200 border border-blue-300 dark:bg-blue-900 dark:border-blue-700"></span>
                  较多
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded bg-red-100 border border-red-300 dark:bg-red-950 dark:border-red-800"></span>
                  含高危
                </span>
              </div>

              {/* Selected date detail */}
              {selectedDate && selectedData && (
                <div className="mt-4 p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                  <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                    {selectedDate} 详情
                  </p>
                  <div className="flex gap-6 mt-2 text-sm">
                    <span>文章数：<strong>{selectedData.count}</strong></span>
                    <span className="text-red-600">高危：<strong>{selectedData.high_count}</strong></span>
                  </div>
                  <a
                    href={`/?search=${selectedDate}`}
                    className="text-xs text-blue-600 hover:underline mt-2 inline-block"
                  >
                    查看当天文章 →
                  </a>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
