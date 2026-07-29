import { NextRequest, NextResponse } from 'next/server';
import { getStatsByDateRange, getArticlesByDateRange } from '@/lib/db-extend';
import { getSetting } from '@/lib/db';
import OpenAI from 'openai';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type') || 'weekly'; // weekly | monthly
  const exportFormat = searchParams.get('export'); // markdown | null

  const now = new Date();
  let startDate: Date;
  let endDate: Date = now;
  let label: string;

  if (type === 'monthly') {
    startDate = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
    label = `月报（${startDate.toLocaleDateString('zh-CN')} ~ ${now.toLocaleDateString('zh-CN')}）`;
  } else {
    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    label = `周报（${startDate.toLocaleDateString('zh-CN')} ~ ${now.toLocaleDateString('zh-CN')}）`;
  }

  const stats = getStatsByDateRange(startDate.toISOString(), endDate.toISOString());
  const articles = getArticlesByDateRange(startDate.toISOString(), endDate.toISOString());

  if (exportFormat === 'markdown') {
    const markdown = generateMarkdownReport(label, stats, articles);
    return new NextResponse(markdown, {
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': `attachment; filename="cybersec-${type}-${now.toISOString().slice(0, 10)}.md"`,
      },
    });
  }

  return NextResponse.json({ type, label, stats, articleCount: articles.length });
}

// POST: Generate AI-enhanced report
export async function POST(request: NextRequest) {
  const body = await request.json();
  const type = body.type || 'weekly';

  const apiKey = getSetting('ai_api_key');
  if (!apiKey) {
    return NextResponse.json({ error: 'AI API Key 未配置' }, { status: 400 });
  }

  const endpoint = getSetting('ai_api_endpoint') || 'https://api.openai.com/v1';
  const model = getSetting('ai_model') || 'gpt-4o-mini';

  const now = new Date();
  let startDate: Date;
  let label: string;

  if (type === 'monthly') {
    startDate = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
    label = `月度安全态势报告（${startDate.toLocaleDateString('zh-CN')} ~ ${now.toLocaleDateString('zh-CN')}）`;
  } else {
    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    label = `周度安全态势报告（${startDate.toLocaleDateString('zh-CN')} ~ ${now.toLocaleDateString('zh-CN')}）`;
  }

  const stats = getStatsByDateRange(startDate.toISOString(), now.toISOString());
  const articles = getArticlesByDateRange(startDate.toISOString(), now.toISOString());

  if (articles.length === 0) {
    return NextResponse.json({ error: '该时间段内没有文章数据' }, { status: 400 });
  }

  const articleSummaries = articles.slice(0, 30).map(a =>
    `- [${a.threat_level || '未知'}] ${a.title}（${a.category || '未分类'}，来源：${a.source_name || '未知'}）`
  ).join('\n');

  try {
    const client = new OpenAI({ apiKey, baseURL: endpoint });
    const response = await client.chat.completions.create({
      model,
      messages: [
        {
          role: 'system',
          content: `你是资深网络安全分析师，请根据以下数据生成一份专业的${type === 'monthly' ? '月度' : '周度'}安全态势报告。

返回JSON格式：
{
  "overview": "总体态势概述（3-5句话）",
  "key_events": ["重点事件1", "重点事件2", ...],
  "threat_analysis": "威胁趋势分析（2-3句话）",
  "category_insights": "分类洞察（哪些领域活跃）",
  "recommendations": ["建议1", "建议2", ...],
  "risk_level": "high/medium/low"
}`
        },
        {
          role: 'user',
          content: `统计期间：${label}\n总文章数：${stats.total}\n\n分类分布：\n${stats.byCategory.map(c => `- ${c.category}: ${c.count}篇`).join('\n')}\n\n威胁等级分布：\n${stats.byThreat.map(t => `- ${t.threat_level}: ${t.count}篇`).join('\n')}\n\n高危文章：\n${articleSummaries}`
        }
      ],
      temperature: 0.4,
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

    return NextResponse.json({ success: true, label, report: parsed, stats });
  } catch (error) {
    return NextResponse.json({ error: `报告生成失败: ${error}` }, { status: 500 });
  }
}

function generateMarkdownReport(label: string, stats: any, articles: any[]): string {
  let md = `# 网络安全${label}\n\n`;
  md += `> 生成时间：${new Date().toLocaleString('zh-CN')}\n\n`;
  md += `## 概览\n\n`;
  md += `- 文章总数：**${stats.total}** 篇\n`;
  md += `- 高危文章：**${stats.byThreat.find((t: any) => t.threat_level === 'high')?.count || 0}** 篇\n\n`;

  md += `## 分类分布\n\n`;
  md += `| 分类 | 数量 |\n|------|------|\n`;
  for (const cat of stats.byCategory) {
    md += `| ${cat.category} | ${cat.count} |\n`;
  }
  md += '\n';

  md += `## 威胁等级分布\n\n`;
  md += `| 等级 | 数量 |\n|------|------|\n`;
  for (const t of stats.byThreat) {
    md += `| ${t.threat_level} | ${t.count} |\n`;
  }
  md += '\n';

  if (stats.topArticles.length > 0) {
    md += `## 高危事件 TOP 10\n\n`;
    for (const a of stats.topArticles) {
      md += `### ${a.title}\n`;
      md += `- 来源：${a.source_name || '未知'}\n`;
      md += `- 时间：${a.published_at ? new Date(a.published_at).toLocaleString('zh-CN') : '未知'}\n`;
      if (a.summary) md += `- 摘要：${a.summary.slice(0, 200)}\n`;
      md += `- 链接：${a.url}\n\n`;
    }
  }

  md += `---\n来自 CyberSec Daily 自动生成\n`;
  return md;
}
