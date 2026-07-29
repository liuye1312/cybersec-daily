import { NextRequest, NextResponse } from 'next/server';
import { getAllSettings, setSetting } from '@/lib/db';
import { restartCron } from '@/lib/cron';

export async function GET() {
  const settings = getAllSettings();
  // Mask API key for security
  if (settings.ai_api_key) {
    const key = settings.ai_api_key;
    settings.ai_api_key = key.length > 8
      ? key.slice(0, 4) + '*'.repeat(key.length - 8) + key.slice(-4)
      : '****';
    settings.ai_api_key_set = 'true';
  } else {
    settings.ai_api_key_set = 'false';
  }
  return NextResponse.json(settings);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const allowedKeys = [
    'ai_api_key', 'ai_api_endpoint', 'ai_model',
    'cron_schedule', 'collection_enabled',
    'dingtalk_access_token', 'dingtalk_secret', 'dingtalk_enabled',
    'wecom_webhook_url', 'wecom_enabled',
    'feishu_webhook_url', 'feishu_enabled',
    'realtime_alert_enabled',
    'server_base_url',
    'user_role',
  ];

  const updates: Record<string, string> = {};
  for (const [key, value] of Object.entries(body)) {
    if (allowedKeys.includes(key)) {
      setSetting(key, value as string);
      updates[key] = key === 'ai_api_key' ? '****' : (value as string);
    }
  }

  // Restart cron if schedule or notification settings changed
  if (body.cron_schedule || body.collection_enabled !== undefined || body.dingtalk_enabled !== undefined) {
    restartCron();
  }

  return NextResponse.json({ success: true, updated: updates });
}
