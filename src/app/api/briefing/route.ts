import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { generateDailyBriefing } from '@/lib/ai';
import { getArticles, saveDailyBriefing, getDailyBriefing, getDailyBriefings } from '@/lib/db';

// Get local date string in Asia/Shanghai timezone
function getLocalDate(date?: Date): string {
  const d = date || new Date();
  return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' }); // en-CA gives YYYY-MM-DD format
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get('date');
  const list = searchParams.get('list');

  if (list === 'true') {
    const briefings = getDailyBriefings(30);
    return NextResponse.json(briefings);
  }

  if (date) {
    const briefing = getDailyBriefing(date);
    if (!briefing) {
      return NextResponse.json({ error: 'Briefing not found' }, { status: 404 });
    }
    return NextResponse.json(briefing);
  }

  // Default: today's briefing (local timezone)
  const today = getLocalDate();
  const briefing = getDailyBriefing(today);
  return NextResponse.json(briefing || { error: 'No briefing for today yet' });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const targetDate = body.date || getLocalDate();

  // Get all articles (larger limit to capture the full day)
  const { articles } = getArticles({ page: 1, limit: 500 });

  // Match articles by local date (handle both UTC and local stored dates)
  const todayArticles = articles.filter(a => {
    if (!a.collected_at) return false;
    // Try multiple date parsing approaches
    const dt = new Date(a.collected_at);
    const localDate = dt.toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' });
    const rawDate = a.collected_at.split('T')[0] || a.collected_at.split(' ')[0];
    return localDate === targetDate || rawDate === targetDate;
  });

  if (todayArticles.length === 0) {
    return NextResponse.json(
      { error: `未找到 ${targetDate} 的文章。请先点击左下角"立即收集"按钮收集文章，等待收集完成后再尝试生成简报。` },
      { status: 404 }
    );
  }

  const briefingInput = todayArticles.map(a => ({
    title: a.title,
    summary: a.summary || a.content?.slice(0, 300) || '暂无摘要',
    category: a.category,
    threat_level: a.threat_level,
    source_name: a.source_name,
  }));

  const result = await generateDailyBriefing(briefingInput);
  if (!result) {
    return NextResponse.json(
      { error: 'AI 生成简报失败。请检查系统设置中的 AI API Key 是否正确配置，以及 API 端点和模型名称是否正确。' },
      { status: 500 }
    );
  }

  const briefingId = uuidv4();
  saveDailyBriefing(briefingId, targetDate, result, todayArticles.length);

  const saved = getDailyBriefing(targetDate);
  return NextResponse.json(saved);
}
