import { NextRequest, NextResponse } from 'next/server';
import { getSecurityEvents, getEventArticles, createSecurityEvent } from '@/lib/db-extend';
import { getArticlesByDateRange } from '@/lib/db-extend';
import { getSetting } from '@/lib/db';
import OpenAI from 'openai';
import { v4 as uuidv4 } from 'uuid';

// GET: List security events
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const eventId = searchParams.get('event_id');

  if (eventId) {
    const articles = getEventArticles(eventId);
    return NextResponse.json(articles);
  }

  const events = getSecurityEvents(30);
  return NextResponse.json(events);
}

// POST: Generate events via AI clustering
export async function POST() {
  const apiKey = getSetting('ai_api_key');
  if (!apiKey) {
    return NextResponse.json({ error: 'AI API Key 未配置，无法进行事件聚合' }, { status: 400 });
  }

  const endpoint = getSetting('ai_api_endpoint') || 'https://api.openai.com/v1';
  const model = getSetting('ai_model') || 'gpt-4o-mini';

  // Get recent 3 days articles
  const now = new Date();
  const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
  const articles = getArticlesByDateRange(threeDaysAgo.toISOString(), now.toISOString());

  if (articles.length < 3) {
    return NextResponse.json({ error: '近3天文章数量不足，无法聚合' }, { status: 400 });
  }

  // Prepare article list for AI
  const articleList = articles.slice(0, 50).map(a => ({
    id: a.id,
    title: a.title,
    category: a.category,
    threat_level: a.threat_level,
    source: a.source_name,
  }));

  try {
    const client = new OpenAI({ apiKey, baseURL: endpoint });
    const response = await client.chat.completions.create({
      model,
      messages: [
        {
          role: 'system',
          content: `你是一位网络安全事件分析师。请分析以下文章列表，识别出报道同一安全事件的文章组。

返回严格JSON格式：
{
  "events": [
    {
      "title": "事件标题（简洁概括）",
      "summary": "事件摘要（2-3句话）",
      "severity": "high/medium/low",
      "article_ids": ["文章id1", "文章id2"]
    }
  ]
}

规则：
1. 只聚合确实报道同一事件的文章（至少2篇）
2. severity 根据事件严重程度判断
3. 最多返回5个最重要的事件
4. article_ids 必须使用提供的文章id`
        },
        {
          role: 'user',
          content: JSON.stringify(articleList, null, 2)
        }
      ],
      temperature: 0.3,
    });

    const text = response.choices[0]?.message?.content || '';
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
      else throw new Error('AI 返回格式错误');
    }

    const events = parsed.events || [];
    const created = [];

    for (const event of events) {
      if (event.article_ids && event.article_ids.length >= 2) {
        const id = `evt_${uuidv4().slice(0, 8)}`;
        const created_event = createSecurityEvent(
          id,
          event.title,
          event.summary || '',
          event.severity || 'medium',
          event.article_ids
        );
        created.push(created_event);
      }
    }

    return NextResponse.json({ success: true, events: created, total_articles: articles.length });
  } catch (error) {
    return NextResponse.json({ error: `事件聚合失败: ${error}` }, { status: 500 });
  }
}
