import OpenAI from 'openai';
import { getSetting } from './db';

interface AnalysisResult {
  summary: string;
  category: string;
  threatLevel: string;
  tags: string[];
}

interface DeepAnalysisResult {
  summary: string;
  category: string;
  threatLevel: string;
  tags: string[];
  impact: string;
  affectedSystems: string[];
  recommendations: string[];
  relatedCves: string[];
  technicalDetails: string;
  severity: {
    cvss_estimate: string;
    exploit_likelihood: string;
  };
}

interface DailyBriefingResult {
  executiveSummary: string;
  topThreats: { title: string; level: string; summary: string }[];
  threatLandscape: string;
  actionItems: string[];
  trends: string[];
}

function getOpenAIClient(): OpenAI | null {
  const apiKey = getSetting('ai_api_key');
  if (!apiKey) return null;

  const endpoint = getSetting('ai_api_endpoint') || 'https://api.openai.com/v1';
  return new OpenAI({ apiKey, baseURL: endpoint });
}

function parseJsonFromText(text: string): any {
  // Try direct parse first
  try {
    return JSON.parse(text);
  } catch {}

  // Try to extract JSON from markdown code fences
  const codeBlockMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/);
  if (codeBlockMatch) {
    try {
      return JSON.parse(codeBlockMatch[1].trim());
    } catch {}
  }

  // Try to find JSON object in text
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[0]);
    } catch {}
  }

  throw new Error('Could not parse JSON from AI response');
}

export async function analyzeArticle(title: string, content: string): Promise<AnalysisResult | null> {
  const client = getOpenAIClient();
  if (!client) {
    return {
      summary: content.slice(0, 300),
      category: '未分类',
      threatLevel: 'unknown',
      tags: [],
    };
  }

  const model = getSetting('ai_model') || 'gpt-4o-mini';

  try {
    const response = await client.chat.completions.create({
      model,
      messages: [
        {
          role: 'system',
          content: `你是一个资深网络安全分析师。请分析以下文章并返回严格的JSON格式结果。

要求：
1. summary: 用中文撰写150-250字的专业摘要，突出：(a)核心事件 (b)影响范围 (c)技术要点 (d)行业意义
2. category: 必须从以下类别中选一个: 漏洞披露, AI安全, 技术文章, 行业动态, 安全工具, 威胁情报, 数据泄露, 合规法规
3. threat_level: 评估威胁等级 high/medium/low，依据：
   - high: 零日漏洞、大规模数据泄露、关键基础设施攻击、活跃利用
   - medium: 已修复漏洞、中等影响范围、潜在风险
   - low: 一般资讯、学术研究、工具介绍
4. tags: 提取3-5个精准标签（中文），包含技术关键词如CVE编号、攻击类型、受影响系统等

请只返回纯JSON，不要markdown代码块、不要其他文字。
格式: {"summary": "...", "category": "...", "threat_level": "...", "tags": ["...", "..."]}`,
        },
        {
          role: 'user',
          content: `标题: ${title}\n\n内容: ${content.slice(0, 3000)}`,
        },
      ],
      temperature: 0.2,
      max_tokens: 800,
    });

    const text = response.choices[0]?.message?.content;
    if (!text) throw new Error('Empty AI response');

    const result = parseJsonFromText(text) as AnalysisResult;
    return {
      summary: result.summary || content.slice(0, 300),
      category: result.category || '未分类',
      threatLevel: result.threatLevel || 'low',
      tags: result.tags || [],
    };
  } catch (error) {
    console.error('[AI] Analysis failed:', error);
    return {
      summary: content.slice(0, 300),
      category: '未分类',
      threatLevel: 'unknown',
      tags: [],
    };
  }
}

// Deep analysis for a single article - generates a full briefing
export async function deepAnalyzeArticle(title: string, content: string): Promise<DeepAnalysisResult | null> {
  const client = getOpenAIClient();
  if (!client) return null;

  const model = getSetting('ai_model') || 'gpt-4o-mini';

  try {
    const response = await client.chat.completions.create({
      model,
      messages: [
        {
          role: 'system',
          content: `你是一位顶级安全顾问，为企业CISO撰写安全情报简报。请对以下安全文章进行深度分析。

请返回严格JSON格式（不要用markdown代码块）：
{
  "summary": "200-300字中文专业摘要",
  "category": "从以下选一个: 漏洞披露/AI安全/技术文章/行业动态/安全工具/威胁情报/数据泄露/合规法规",
  "threat_level": "high/medium/low",
  "tags": ["3-5个标签"],
  "impact": "150-200字影响评估：谁会受影响、影响程度、时间窗口",
  "affected_systems": ["受影响的系统/软件/平台列表，如: Windows Server 2019, Apache 2.4.x"],
  "recommendations": ["3-5条具体可操作的应对建议，每条50-100字"],
  "related_cves": ["相关CVE编号，如CVE-2024-XXXX，无则返回空数组"],
  "technical_details": "300-500字技术分析：攻击原理/漏洞机制/利用方式",
  "severity": {
    "cvss_estimate": "预估CVSS分数如 7.5 或 9.8，无则填 N/A",
    "exploit_likelihood": "高/中/低"
  }
}`,
        },
        {
          role: 'user',
          content: `标题: ${title}\n\n内容: ${content.slice(0, 4000)}`,
        },
      ],
      temperature: 0.2,
      max_tokens: 1500,
    });

    const text = response.choices[0]?.message?.content;
    if (!text) throw new Error('Empty AI response');

    return parseJsonFromText(text) as DeepAnalysisResult;
  } catch (error) {
    console.error('[AI] Deep analysis failed:', error);
    return null;
  }
}

// Generate daily security briefing from all articles of the day
export async function generateDailyBriefing(articles: { title: string; summary: string | null; category: string | null; threat_level: string | null; source_name: string | null }[]): Promise<DailyBriefingResult | null> {
  const client = getOpenAIClient();
  if (!client) return null;

  const model = getSetting('ai_model') || 'gpt-4o-mini';

  const articleSummaries = articles.map((a, i) =>
    `${i + 1}. [${a.category || '未分类'}][${a.threat_level || 'N/A'}] ${a.title}\n   来源: ${a.source_name || '未知'}\n   摘要: ${a.summary || '无摘要'}`
  ).join('\n\n');

  try {
    const response = await client.chat.completions.create({
      model,
      messages: [
        {
          role: 'system',
          content: `你是一位网络安全首席分析师，为企业安全团队撰写每日安全情报简报。

基于今天收集到的所有安全文章，请生成一份专业的每日安全简报。

请返回严格JSON格式（不要用markdown代码块）：
{
  "executive_summary": "300-500字的执行摘要，概述今日安全态势，突出最重要的事件和趋势",
  "top_threats": [
    {
      "title": "威胁标题",
      "level": "high/medium/low",
      "summary": "100字威胁概述"
    }
  ],
  "threat_landscape": "200-300字威胁态势分析：今日攻击趋势、活跃威胁行为者、主要攻击向量",
  "action_items": [
    "3-5条今日需要安全团队关注的具体行动项"
  ],
  "trends": [
    "3-5个值得关注的行业趋势或模式"
  ]
}

top_threats 最多5个，按严重程度排序。`,
        },
        {
          role: 'user',
          content: `以下是今日收集到的 ${articles.length} 篇安全文章：\n\n${articleSummaries}`,
        },
      ],
      temperature: 0.3,
      max_tokens: 2000,
    });

    const text = response.choices[0]?.message?.content;
    if (!text) throw new Error('Empty AI response');

    return parseJsonFromText(text) as DailyBriefingResult;
  } catch (error) {
    console.error('[AI] Daily briefing generation failed:', error);
    return null;
  }
}

export async function analyzeBatch(articles: { id: string; title: string; content: string }[]): Promise<Map<string, AnalysisResult>> {
  const results = new Map<string, AnalysisResult>();

  for (const article of articles) {
    const result = await analyzeArticle(article.title, article.content);
    if (result) {
      results.set(article.id, result);
    }
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  return results;
}
