import { NextRequest, NextResponse } from 'next/server';
import { getCalendarData } from '@/lib/db-extend';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const year = parseInt(searchParams.get('year') || String(new Date().getFullYear()));
  const month = parseInt(searchParams.get('month') || String(new Date().getMonth() + 1));

  if (isNaN(year) || isNaN(month) || month < 1 || month > 12) {
    return NextResponse.json({ error: '无效的年月参数' }, { status: 400 });
  }

  const data = getCalendarData(year, month);
  return NextResponse.json({ year, month, data });
}
