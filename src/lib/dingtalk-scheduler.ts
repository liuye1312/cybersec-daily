import { getTodayArticles, getDailyBriefing, saveDailyBriefing, getSetting } from './db';
import { generateDailyBriefing } from './ai';
import { sendToAllChannels } from './notify';
import { generateBriefingImage } from './briefing-image';
import { v4 as uuidv4 } from 'uuid';

// Get local date string in Asia/Shanghai timezone
function getLocalDate(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' });
}

/**
 * Auto-generate daily briefing after collection completes.
 * Called by cron after collection finishes.
 */
export async function autoGenerateBriefing(): Promise<{ success: boolean; message: string }> {
  const today = getLocalDate();

  // Check if briefing already exists for today
  const existing = getDailyBriefing(today);
  if (existing) {
    return { success: true, message: '今日简报已存在，跳过生成' };
  }

  const articles = getTodayArticles();
  if (articles.length === 0) {
    return { success: false, message: '今天没有文章，无法生成简报' };
  }

  const briefingInput = articles.map(a => ({
    title: a.title,
    summary: a.summary || a.content?.slice(0, 300) || '暂无摘要',
    category: a.category,
    threat_level: a.threat_level,
    source_name: a.source_name,
  }));

  const result = await generateDailyBriefing(briefingInput);
  if (!result) {
    return { success: false, message: 'AI 生成简报失败' };
  }

  const briefingId = uuidv4();
  saveDailyBriefing(briefingId, today, result, articles.length);
  console.log(`[Briefing] Auto-generated daily briefing for ${today} (${articles.length} articles)`);
  return { success: true, message: `简报生成成功（${articles.length} 篇文章）` };
}

/**
 * Send AI-generated daily briefing to all notification channels.
 * Called by cron at 9:30.
 */
export async function sendDailyBriefingToChannels(): Promise<{ success: boolean; message: string; count?: number }> {
  const today = getLocalDate();
  const todayLabel = new Date().toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Shanghai',
  });

  // Try to get today's AI briefing
  let briefing = getDailyBriefing(today);

  // If no briefing exists yet, try to generate one
  if (!briefing) {
    console.log('[DingTalk] No briefing found, attempting auto-generation...');
    const genResult = await autoGenerateBriefing();
    if (!genResult.success) {
      return { success: false, message: `无法生成简报: ${genResult.message}` };
    }
    briefing = getDailyBriefing(today);
  }

  if (!briefing) {
    return { success: false, message: '今日简报不存在' };
  }

  // Generate briefing image
  let threats: any[] = [];
  try { threats = typeof briefing.top_threats === 'string' ? JSON.parse(briefing.top_threats) : (briefing.top_threats || []); } catch {}
  let actionItems: string[] = [];
  try { actionItems = typeof briefing.action_items === 'string' ? JSON.parse(briefing.action_items) : (briefing.action_items || []); } catch {}
  let trends: string[] = [];
  try { trends = typeof briefing.trends === 'string' ? JSON.parse(briefing.trends) : (briefing.trends || []); } catch {}

  const imageResult = await generateBriefingImage({
    date: todayLabel,
    articleCount: briefing.article_count || 0,
    executiveSummary: briefing.executive_summary || '',
    topThreats: threats,
    threatLandscape: briefing.threat_landscape || '',
    actionItems,
    trends,
  });

  // Build message with image
  const serverUrl = getSetting('server_base_url') || 'http://10.230.155.229';
  let markdown: string;
  const title = `📋 网络安全每日简报 - ${todayLabel}`;

  if (imageResult) {
    // Use public URL if available (for DingTalk to render), otherwise fallback to local
    const imageUrl = imageResult.publicUrl || `${serverUrl}${imageResult.localPath}`;
    markdown = `# 📋 网络安全每日简报\n\n`;
    markdown += `> ${todayLabel} · 共 ${briefing.article_count || 0} 篇资讯\n\n`;
    markdown += `![每日简报](${imageUrl})\n\n`;
    // Add brief text summary as fallback
    if (briefing.executive_summary) {
      const shortSummary = briefing.executive_summary.slice(0, 150) + (briefing.executive_summary.length > 150 ? '...' : '');
      markdown += `**摘要**: ${shortSummary}\n\n`;
    }
    if (threats.length > 0) {
      markdown += `**重点威胁**: ${threats.map((t: any) => t.title).join('、')}\n\n`;
    }
    markdown += `---\n🔗 [查看完整简报](${serverUrl}/briefing)\n`;
  } else {
    // Fallback to text-only markdown
    markdown = formatBriefingMarkdown(briefing, todayLabel);
  }

  // Send to all enabled channels
  const results = await sendToAllChannels(title, markdown);

  if (results.length === 0) {
    return { success: false, message: '没有已启用的推送渠道' };
  }

  const successCount = results.filter(r => r.success).length;
  const messages = results.map(r => `${r.channel}: ${r.success ? '✓' : '✗ ' + r.message}`).join('; ');

  return {
    success: successCount > 0,
    message: messages,
    count: briefing.article_count,
  };
}

function formatBriefingMarkdown(briefing: any, dateLabel: string): string {
  let md = `# 📋 网络安全每日简报\n\n`;
  md += `> ${dateLabel} · 共 ${briefing.article_count || 0} 篇资讯\n\n`;

  // Executive Summary
  if (briefing.executive_summary) {
    md += `## 📌 执行摘要\n\n${briefing.executive_summary}\n\n`;
  }

  // Top Threats
  if (briefing.top_threats) {
    let threats: any[] = [];
    try {
      threats = typeof briefing.top_threats === 'string' ? JSON.parse(briefing.top_threats) : briefing.top_threats;
    } catch { threats = []; }

    if (threats.length > 0) {
      md += `## 🚨 重点威胁\n\n`;
      for (const t of threats) {
        const levelIcon = t.level === 'high' ? '🔴' : t.level === 'medium' ? '🟡' : '🟢';
        md += `${levelIcon} **${t.title}**\n\n${t.summary}\n\n`;
      }
    }
  }

  // Threat Landscape
  if (briefing.threat_landscape) {
    md += `## 🌐 威胁态势\n\n${briefing.threat_landscape}\n\n`;
  }

  // Action Items
  if (briefing.action_items) {
    let items: string[] = [];
    try {
      items = typeof briefing.action_items === 'string' ? JSON.parse(briefing.action_items) : briefing.action_items;
    } catch { items = []; }

    if (items.length > 0) {
      md += `## ✅ 行动建议\n\n`;
      for (const item of items) {
        md += `- ${item}\n`;
      }
      md += '\n';
    }
  }

  // Trends
  if (briefing.trends) {
    let trends: string[] = [];
    try {
      trends = typeof briefing.trends === 'string' ? JSON.parse(briefing.trends) : briefing.trends;
    } catch { trends = []; }

    if (trends.length > 0) {
      md += `## 📈 行业趋势\n\n`;
      for (const t of trends) {
        md += `- ${t}\n`;
      }
      md += '\n';
    }
  }

  md += `---\n来自 CyberSec Daily AI 自动简报\n`;
  return md;
}

// Keep backward compatibility
export async function sendDailyArticlesToDingTalk(): Promise<{ success: boolean; message: string; count?: number }> {
  return sendDailyBriefingToChannels();
}
