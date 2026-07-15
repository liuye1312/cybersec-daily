'use client';

import { useState, useEffect } from 'react';
import { Key, Clock, Bot, Save, Check, Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    ai_api_key: '',
    ai_api_endpoint: '',
    ai_model: '',
    cron_schedule: '',
    collection_enabled: 'true',
    ai_api_key_set: 'false',
  });
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => setSettings(data));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const payload: Record<string, string> = {
      ai_api_endpoint: settings.ai_api_endpoint,
      ai_model: settings.ai_model,
      cron_schedule: settings.cron_schedule,
      collection_enabled: settings.collection_enabled,
    };
    if (apiKeyInput) {
      payload.ai_api_key = apiKeyInput;
    }
    await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    setSaved(true);
    setApiKeyInput('');
    setTimeout(() => setSaved(false), 2000);
    // Refresh settings
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => setSettings(data));
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">系统设置</h1>
        <p className="text-sm text-zinc-500 mt-1">配置 AI 服务、定时任务等</p>
      </div>

      <div className="space-y-6">
        {/* AI Configuration */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Bot className="h-5 w-5" /> AI 服务配置
            </CardTitle>
            <CardDescription>
              配置 AI API 用于文章自动摘要、分类和威胁评估
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium flex items-center gap-1 mb-1">
                <Key className="h-3 w-3" /> API Key
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    type={showKey ? 'text' : 'password'}
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder={settings.ai_api_key_set === 'true' ? '已配置（留空保持不变）' : '输入你的 API Key'}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400"
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              {settings.ai_api_key_set === 'true' && (
                <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                  <Check className="h-3 w-3" /> API Key 已配置
                </p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">API 端点</label>
              <Input
                value={settings.ai_api_endpoint}
                onChange={(e) => setSettings({ ...settings, ai_api_endpoint: e.target.value })}
                placeholder="https://api.openai.com/v1"
              />
              <p className="text-xs text-zinc-500 mt-1">
                支持 OpenAI 兼容的 API 端点（如 DeepSeek, 通义千问等）
              </p>
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">模型名称</label>
              <Input
                value={settings.ai_model}
                onChange={(e) => setSettings({ ...settings, ai_model: e.target.value })}
                placeholder="gpt-4o-mini"
              />
            </div>
          </CardContent>
        </Card>

        {/* Schedule Configuration */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Clock className="h-5 w-5" /> 定时任务配置
            </CardTitle>
            <CardDescription>
              设置自动收集的时间和频率
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Cron 表达式</label>
              <Input
                value={settings.cron_schedule}
                onChange={(e) => setSettings({ ...settings, cron_schedule: e.target.value })}
                placeholder="0 9 * * *"
              />
              <p className="text-xs text-zinc-500 mt-1">
                默认: 每天早上9点 (0 9 * * *) · 时区: Asia/Shanghai
              </p>
              <div className="flex flex-wrap gap-2 mt-2">
                {[
                  { label: '每6小时', value: '0 */6 * * *' },
                  { label: '每天9点', value: '0 9 * * *' },
                  { label: '每天两次', value: '0 9,21 * * *' },
                ].map((preset) => (
                  <Button
                    key={preset.value}
                    variant="outline"
                    size="sm"
                    onClick={() => setSettings({ ...settings, cron_schedule: preset.value })}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">启用自动收集</p>
                <p className="text-xs text-zinc-500">关闭后将仅支持手动收集</p>
              </div>
              <Button
                variant={settings.collection_enabled === 'true' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSettings({
                  ...settings,
                  collection_enabled: settings.collection_enabled === 'true' ? 'false' : 'true',
                })}
              >
                {settings.collection_enabled === 'true' ? '已启用' : '已禁用'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <Button
          onClick={handleSave}
          disabled={saving}
          className="w-full"
          size="lg"
        >
          {saved ? (
            <><Check className="h-4 w-4 mr-2" /> 保存成功</>
          ) : (
            <><Save className="h-4 w-4 mr-2" /> {saving ? '保存中...' : '保存设置'}</>
          )}
        </Button>
      </div>
    </div>
  );
}
