import OpenAI from 'openai';
import { getSetting } from './db';

interface AnalysisResult {
  summary: string;
  category: string;
  region: string;
  threatLevel: string;
  tags: string[];
  plainExplanation: string;
  affectedRoles: string[];
}

interface DeepAnalysisResult {
  summary: string;
  category: string;
  region: string;
  threatLevel: string;
  tags: string[];
  impact: string;
  affectedSystems: string[];
  recommendations: string[];
  relatedCves: string[];
  technicalDetails: string;
  valueReason: string;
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
  try {
    return JSON.parse(text);
  } catch {}

  const codeBlockMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/);
  if (codeBlockMatch) {
    try {
      return JSON.parse(codeBlockMatch[1].trim());
    } catch {}
  }

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[0]);
    } catch {}
  }

  throw new Error('Could not parse JSON from AI response');
}

// ====== 基础分类（收集时自动调用） ======
export async function analyzeArticle(title: string, content: string, sourceName?: string): Promise<AnalysisResult | null> {
  const client = getOpenAIClient();
  if (!client) {
    return {
      summary: content.slice(0, 300),
      category: '未分类',
      region: '未知',
      threatLevel: 'unknown',
      tags: [],
      plainExplanation: '',
      affectedRoles: ['all_staff'],
    };
  }

  const model = getSetting('ai_model') || 'gpt-4o-mini';

  try {
    const response = await client.chat.completions.create({
      model,
      messages: [
        {
          role: 'system',
          content: `你是一位资深网络安全分析师。请分析以下文章并返回严格的JSON格式。

## 分类维度（必须从以下选一个）
- **厂商动态**：安全厂商发布新产品/新方案/融资/合作/战略调整
- **技术研究**：安全技术研究/论文/白皮书/攻防技术/安全工具
- **政策法规**：网络安全相关政策法规/标准/合规要求
- **安全事件·漏洞**：安全事件/漏洞通报/CVE/数据泄露/勒索攻击/安全告警

## 地域（必须选一个）
- **国内**：中国相关的安全动态
- **国外**：国际安全动态
根据文章内容、厂商所在地、事件发生地判断。如果是中国厂商或中国政策，选"国内"。

## 威胁等级
- **high**：零日漏洞、大规模数据泄露、关键基础设施攻击、活跃利用、国家级攻击
- **medium**：已修复漏洞、中等影响范围、潜在风险、一般安全事件
- **low**：一般资讯、学术研究、工具介绍、厂商宣传

## 输出格式（纯JSON，不要markdown代码块）
{"summary": "150-250字中文摘要：(a)核心事件 (b)影响范围 (c)技术要点 (d)行业意义", "category": "四选一", "region": "国内或国外", "threat_level": "high/medium/low", "tags": ["3-5个标签，含CVE编号/攻击类型/受影响系统等"], "plain_explanation": "50-100字通俗解读：用非技术人员能懂的大白话解释这件事意味着什么、跟普通人有什么关系、需要担心吗", "affected_roles": ["从以下选1-3个：developer,all_staff,management,ops"]}`,
        },
        {
          role: 'user',
          content: `来源: ${sourceName || '未知'}\n标题: ${title}\n\n内容: ${content.slice(0, 3000)}`,
        },
      ],
      temperature: 0.2,
      max_tokens: 800,
    });

    const text = response.choices[0]?.message?.content;
    if (!text) throw new Error('Empty AI response');

    const result = parseJsonFromText(text) as any;
    return {
      summary: result.summary || content.slice(0, 300),
      category: result.category || '未分类',
      region: result.region || '未知',
      threatLevel: result.threat_level || result.threatLevel || 'low',
      tags: result.tags || [],
      plainExplanation: result.plain_explanation || result.plainExplanation || '',
      affectedRoles: result.affected_roles || result.affectedRoles || ['all_staff'],
    };
  } catch (error) {
    console.error('[AI] Analysis failed:', error);
    return {
      summary: content.slice(0, 300),
      category: '未分类',
      region: '未知',
      threatLevel: 'unknown',
      tags: [],
      plainExplanation: '',
      affectedRoles: ['all_staff'],
    };
  }
}

// ====== 深度简报（点击文章手动触发） ======
export async function deepAnalyzeArticle(title: string, content: string, sourceName?: string): Promise<DeepAnalysisResult | null> {
  const client = getOpenAIClient();
  if (!client) return null;

  const model = getSetting('ai_model') || 'gpt-4o-mini';

  try {
    const response = await client.chat.completions.create({
      model,
      messages: [
        {
          role: 'system',
          content: `你是一位顶级安全顾问，为企业CISO撰写安全情报简报。请对以下安全文章进行深度分析，生成结构化的安全简报。

## 分类维度（四选一）
厂商动态 / 技术研究 / 政策法规 / 安全事件·漏洞

## 地域
国内 / 国外

## 输出格式（纯JSON，不要markdown代码块）
{
  "summary": "200-300字中文专业摘要，概述事件全貌",
  "category": "四选一",
  "region": "国内或国外",
  "threat_level": "high/medium/low",
  "tags": ["3-5个标签"],
  "value_reason": "50-100字说明为什么这条资讯值得关注（影响范围、严重程度、行业意义）",
  "impact": "150-200字影响评估：谁会受影响、影响程度、时间窗口",
  "affected_systems": ["受影响的系统/软件/平台列表"],
  "recommendations": ["3-5条具体可操作的应对建议，每条50-100字"],
  "related_cves": ["相关CVE编号，无则空数组"],
  "technical_details": "300-500字技术分析：攻击原理/漏洞机制/利用方式/防御要点",
  "severity": {
    "cvss_estimate": "预估CVSS分数如 7.5 或 9.8，无则填 N/A",
    "exploit_likelihood": "高/中/低"
  }
}`,
        },
        {
          role: 'user',
          content: `来源: ${sourceName || '未知'}\n标题: ${title}\n\n内容: ${content.slice(0, 4000)}`,
        },
      ],
      temperature: 0.2,
      max_tokens: 1500,
    });

    const text = response.choices[0]?.message?.content;
    if (!text) throw new Error('Empty AI response');

    const r = parseJsonFromText(text) as any;
    // Map snake_case AI response to camelCase interface
    return {
      summary: r.summary || '',
      category: r.category || '未分类',
      region: r.region || '未知',
      threatLevel: r.threat_level || r.threatLevel || 'low',
      tags: r.tags || [],
      impact: r.impact || '',
      affectedSystems: r.affected_systems || r.affectedSystems || [],
      recommendations: r.recommendations || [],
      relatedCves: r.related_cves || r.relatedCves || [],
      technicalDetails: r.technical_details || r.technicalDetails || '',
      valueReason: r.value_reason || r.valueReason || '',
      severity: r.severity || { cvss_estimate: 'N/A', exploit_likelihood: '低' },
    };
  } catch (error) {
    console.error('[AI] Deep analysis failed:', error);
    return null;
  }
}

// ====== 每日安全简报 ======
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

基于今天收集到的所有安全文章，按四大维度（厂商动态/技术研究/政策法规/安全事件·漏洞）生成专业简报。

## 输出格式（纯JSON，不要markdown代码块）
{
  "executive_summary": "300-500字执行摘要：今日安全态势概述，突出最重要的事件和趋势",
  "top_threats": [
    {
      "title": "威胁标题",
      "level": "high/medium/low",
      "summary": "100字威胁概述及价值理由"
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

top_threats 最多5个，按严重程度排序。每条需说明为什么值得关注。`,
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

    const r = parseJsonFromText(text) as any;
    return {
      executiveSummary: r.executive_summary || r.executiveSummary || '',
      topThreats: r.top_threats || r.topThreats || [],
      threatLandscape: r.threat_landscape || r.threatLandscape || '',
      actionItems: r.action_items || r.actionItems || [],
      trends: r.trends || [],
    };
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

export interface TranslationResult {
  title: string;
  content: string;
}

export async function translateToChinese(title: string, content: string): Promise<TranslationResult> {
  const client = getOpenAIClient();
  if (!client) {
    return { title, content };
  }

  const model = getSetting('ai_model') || 'gpt-4o-mini';

  try {
    const response = await client.chat.completions.create({
      model,
      messages: [
        {
          role: 'system',
          content: `你是一位专业的网络安全翻译。请将以下英文网络安全文章翻译成准确、专业、通顺的中文。
只返回 JSON 格式，不要任何解释：
{"title": "中文标题", "content": "中文内容摘要（300字以内，保留关键技术和安全术语）"}`,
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

    const result = parseJsonFromText(text) as any;
    return {
      title: result.title || title,
      content: result.content || content,
    };
  } catch (error) {
    console.error('[AI] Translation error:', error);
    return { title, content };
  }
}
