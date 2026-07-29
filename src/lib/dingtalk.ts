import crypto from 'crypto';

export interface DingTalkConfig {
  accessToken: string;
  secret: string;
}

export interface ArticleForDingTalk {
  title: string;
  summary?: string | null;
  url: string;
  category?: string | null;
  sourceName?: string | null;
  threatLevel?: string | null;
}

function sign(secret: string, timestamp: string): string {
  const stringToSign = `${timestamp}\n${secret}`;
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(stringToSign);
  return encodeURIComponent(hmac.digest('base64'));
}

export function buildWebhookUrl(config: DingTalkConfig): string {
  const timestamp = String(Date.now());
  const signature = sign(config.secret, timestamp);
  return `https://oapi.dingtalk.com/robot/send?access_token=${config.accessToken}&timestamp=${timestamp}&sign=${signature}`;
}

export async function sendTextMessage(config: DingTalkConfig, content: string): Promise<{ success: boolean; message: string }> {
  if (!config.accessToken || !config.secret) {
    return { success: false, message: 'DingTalk access token 或 secret 未配置' };
  }

  const url = buildWebhookUrl(config);
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      msgtype: 'text',
      text: { content },
    }),
  });

  const data = await response.json();
  if (data.errcode === 0) {
    return { success: true, message: '发送成功' };
  }
  return { success: false, message: `发送失败: [${data.errcode}] ${data.errmsg}` };
}

export async function sendMarkdownMessage(config: DingTalkConfig, title: string, markdown: string): Promise<{ success: boolean; message: string }> {
  if (!config.accessToken || !config.secret) {
    return { success: false, message: 'DingTalk access token 或 secret 未配置' };
  }

  const url = buildWebhookUrl(config);
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      msgtype: 'markdown',
      markdown: { title, text: markdown },
    }),
  });

  const data = await response.json();
  if (data.errcode === 0) {
    return { success: true, message: '发送成功' };
  }
  return { success: false, message: `发送失败: [${data.errcode}] ${data.errmsg}` };
}

export function formatArticlesMessage(articles: ArticleForDingTalk[], dateLabel: string): { title: string; markdown: string } {
  const title = `网络安全资讯 - ${dateLabel}`;
  const categoryOrder = ['安全事件·漏洞', '厂商动态', '技术研究', '政策法规'];
  const grouped: Record<string, ArticleForDingTalk[]> = {};

  for (const article of articles) {
    const cat = article.category || '未分类';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(article);
  }

  let markdown = `# 网络安全资讯 - ${dateLabel}\n\n`;
  markdown += `今日共收集 **${articles.length}** 篇文章\n\n`;

  const categories = Object.keys(grouped).sort((a, b) => {
    const ia = categoryOrder.indexOf(a);
    const ib = categoryOrder.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  for (const category of categories) {
    markdown += `## ${category}（${grouped[category].length}）\n\n`;
    for (const article of grouped[category].slice(0, 10)) {
      const threatBadge = article.threatLevel && article.threatLevel !== 'low'
        ? ` [${article.threatLevel.toUpperCase()}]`
        : '';
      const summary = article.summary
        ? article.summary.slice(0, 80).replace(/\n/g, ' ') + (article.summary.length > 80 ? '...' : '')
        : '';
      markdown += `- **${article.title}${threatBadge}**\n`;
      if (summary) markdown += `  ${summary}\n`;
      markdown += `  [查看原文](${article.url})\n\n`;
    }
    if (grouped[category].length > 10) {
      markdown += `> 该分类还有 ${grouped[category].length - 10} 篇文章，请打开应用查看全部。\n\n`;
    }
  }

  markdown += `---\n`;
  markdown += `来自 CyberSec Daily 自动推送\n`;

  return { title, markdown };
}
