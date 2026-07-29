import crypto from 'crypto';
import { getSetting } from './db';

// ============ DingTalk (existing) ============

function dingtalkSign(secret: string, timestamp: string): string {
  const stringToSign = `${timestamp}\n${secret}`;
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(stringToSign);
  return encodeURIComponent(hmac.digest('base64'));
}

async function sendDingTalk(title: string, markdown: string): Promise<{ success: boolean; message: string }> {
  const accessToken = getSetting('dingtalk_access_token');
  const secret = getSetting('dingtalk_secret');
  if (!accessToken || !secret) return { success: false, message: '钉钉未配置' };

  const timestamp = String(Date.now());
  const signature = dingtalkSign(secret, timestamp);
  const url = `https://oapi.dingtalk.com/robot/send?access_token=${accessToken}&timestamp=${timestamp}&sign=${signature}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ msgtype: 'markdown', markdown: { title, text: markdown } }),
  });
  const data = await res.json();
  return data.errcode === 0
    ? { success: true, message: '钉钉发送成功' }
    : { success: false, message: `钉钉: [${data.errcode}] ${data.errmsg}` };
}

// ============ WeCom (企业微信) ============

async function sendWeCom(title: string, markdown: string): Promise<{ success: boolean; message: string }> {
  const webhookUrl = getSetting('wecom_webhook_url');
  if (!webhookUrl) return { success: false, message: '企业微信未配置' };

  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      msgtype: 'markdown',
      markdown: { content: `## ${title}\n\n${markdown}` },
    }),
  });
  const data = await res.json();
  return data.errcode === 0
    ? { success: true, message: '企业微信发送成功' }
    : { success: false, message: `企业微信: [${data.errcode}] ${data.errmsg}` };
}

// ============ Feishu (飞书) ============

async function sendFeishu(title: string, markdown: string): Promise<{ success: boolean; message: string }> {
  const webhookUrl = getSetting('feishu_webhook_url');
  if (!webhookUrl) return { success: false, message: '飞书未配置' };

  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      msg_type: 'interactive',
      card: {
        header: {
          title: { tag: 'plain_text', content: title },
          template: 'red',
        },
        elements: [
          { tag: 'markdown', content: markdown },
        ],
      },
    }),
  });
  const data = await res.json();
  return data.code === 0 || data.StatusCode === 0
    ? { success: true, message: '飞书发送成功' }
    : { success: false, message: `飞书: ${data.msg || data.StatusMessage || '发送失败'}` };
}

// ============ Unified Multi-Channel Send ============

export interface NotifyResult {
  channel: string;
  success: boolean;
  message: string;
}

export async function sendToAllChannels(title: string, markdown: string): Promise<NotifyResult[]> {
  const results: NotifyResult[] = [];

  // DingTalk
  if (getSetting('dingtalk_enabled') === 'true') {
    const r = await sendDingTalk(title, markdown);
    results.push({ channel: '钉钉', ...r });
  }

  // WeCom
  if (getSetting('wecom_enabled') === 'true') {
    const r = await sendWeCom(title, markdown);
    results.push({ channel: '企业微信', ...r });
  }

  // Feishu
  if (getSetting('feishu_enabled') === 'true') {
    const r = await sendFeishu(title, markdown);
    results.push({ channel: '飞书', ...r });
  }

  return results;
}

// ============ Real-time Alert for High Severity ============

export async function sendHighSeverityAlert(article: {
  title: string;
  url: string;
  category?: string | null;
  threat_level?: string | null;
  source_name?: string | null;
  cve_ids?: string | null;
}): Promise<NotifyResult[]> {
  const alertEnabled = getSetting('realtime_alert_enabled');
  if (alertEnabled !== 'true') return [];

  const cveIds = article.cve_ids ? JSON.parse(article.cve_ids) : [];
  const now = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });

  const title = `🚨 高危安全告警`;
  const markdown = [
    `# 🚨 高危安全告警\n`,
    `**${article.title}**\n`,
    `- 分类：${article.category || '未知'}`,
    `- 来源：${article.source_name || '未知'}`,
    `- 时间：${now}`,
    cveIds.length > 0 ? `- CVE：${cveIds.join(', ')}` : '',
    `- [查看原文](${article.url})`,
    `\n---\n> ⚡ 实时告警 · CyberSec Daily`,
  ].filter(Boolean).join('\n');

  return sendToAllChannels(title, markdown);
}
