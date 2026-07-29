'use client';

import { useState, useEffect, useRef } from 'react';
import { Key, Clock, Bot, Save, Check, Eye, EyeOff, Send, MessageCircle, Target, Plus, X, Database, Download, Upload, Zap, Bell, User } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    ai_api_key: '',
    ai_api_endpoint: '',
    ai_model: '',
    cron_schedule: '',
    collection_enabled: 'true',
    ai_api_key_set: 'false',
    dingtalk_access_token: '',
    dingtalk_secret: '',
    dingtalk_enabled: 'false',
    wecom_webhook_url: '',
    wecom_enabled: 'false',
    feishu_webhook_url: '',
    feishu_enabled: 'false',
    realtime_alert_enabled: 'false',
    server_base_url: '',
    user_role: 'all',
  });
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [sendingDingTalk, setSendingDingTalk] = useState(false);
  const [dingTalkResult, setDingTalkResult] = useState<{ success: boolean; message: string } | null>(null);
  const [keywords, setKeywords] = useState<{ id: string; keyword: string; created_at: string }[]>([]);
  const [newKeyword, setNewKeyword] = useState('');
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => setSettings(data));
    fetch('/api/articles', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'list-keywords' }),
    })
      .then(res => res.json())
      .then(data => setKeywords(data || []));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const payload: Record<string, string> = {
      ai_api_endpoint: settings.ai_api_endpoint,
      ai_model: settings.ai_model,
      cron_schedule: settings.cron_schedule,
      collection_enabled: settings.collection_enabled,
      dingtalk_access_token: settings.dingtalk_access_token,
      dingtalk_secret: settings.dingtalk_secret,
      dingtalk_enabled: settings.dingtalk_enabled,
      wecom_webhook_url: settings.wecom_webhook_url,
      wecom_enabled: settings.wecom_enabled,
      feishu_webhook_url: settings.feishu_webhook_url,
      feishu_enabled: settings.feishu_enabled,
      realtime_alert_enabled: settings.realtime_alert_enabled,
      server_base_url: settings.server_base_url,
      user_role: settings.user_role,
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
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => setSettings(data));
  };

  const handleSendDingTalk = async () => {
    setSendingDingTalk(true);
    setDingTalkResult(null);
    try {
      const res = await fetch('/api/dingtalk/send', { method: 'POST' });
      const data = await res.json();
      setDingTalkResult(data);
    } catch (error) {
      setDingTalkResult({ success: false, message: error instanceof Error ? error.message : '请求失败' });
    } finally {
      setSendingDingTalk(false);
    }
  };

  const handleAddKeyword = async () => {
    if (!newKeyword.trim()) return;
    try {
      const res = await fetch('/api/articles', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add-keyword', keyword: newKeyword.trim() }),
      });
      if (res.ok) {
        const kw = await res.json();
        setKeywords(prev => [kw, ...prev]);
        setNewKeyword('');
      }
    } catch {}
  };

  const handleDeleteKeyword = async (id: string) => {
    try {
      await fetch('/api/articles', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete-keyword', id }),
      });
      setKeywords(prev => prev.filter(k => k.id !== id));
    } catch {}
  };

  const handleBackup = () => {
    setBackupMsg('正在生成备份...');
    window.open('/api/backup', '_blank');
    setTimeout(() => setBackupMsg('备份文件已开始下载'), 1000);
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!confirm('确定要恢复此备份？当前数据将被覆盖（会先自动备份当前数据）')) return;
    setRestoring(true);
    setBackupMsg(null);
    try {
      const formData = new FormData();
      formData.append('backup', file);
      const res = await fetch('/api/backup', { method: 'POST', body: formData });
      const data = await res.json();
      setBackupMsg(data.success ? '✓ 恢复成功，请刷新页面' : `✗ ${data.error}`);
    } catch {
      setBackupMsg('✗ 恢复失败');
    } finally {
      setRestoring(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">系统设置</h1>
        <p className="text-sm text-zinc-500 mt-1">配置 AI 服务、通知推送、数据管理等</p>
      </div>

      <div className="space-y-6">
        {/* AI Configuration */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Bot className="h-5 w-5" /> AI 服务配置
            </CardTitle>
            <CardDescription>配置 AI API 用于文章自动摘要、分类和威胁评估</CardDescription>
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
                  <button type="button" onClick={() => setShowKey(!showKey)} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400">
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              {settings.ai_api_key_set === 'true' && (
                <p className="text-xs text-green-600 mt-1 flex items-center gap-1"><Check className="h-3 w-3" /> API Key 已配置</p>
              )}
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">API 端点</label>
              <Input value={settings.ai_api_endpoint} onChange={(e) => setSettings({ ...settings, ai_api_endpoint: e.target.value })} placeholder="https://api.openai.com/v1" />
              <p className="text-xs text-zinc-500 mt-1">支持 OpenAI 兼容的 API 端点（如 DeepSeek, 通义千问等）</p>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">模型名称</label>
              <Input value={settings.ai_model} onChange={(e) => setSettings({ ...settings, ai_model: e.target.value })} placeholder="gpt-4o-mini" />
            </div>
          </CardContent>
        </Card>

        {/* User Role Configuration */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <User className="h-5 w-5" /> 我的角色
            </CardTitle>
            <CardDescription>选择你的角色，系统将优先展示与你相关的安全资讯</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: 'all', label: '👁️ 查看全部', desc: '不做过滤，显示所有资讯' },
                { key: 'developer', label: '👨‍💻 开发人员', desc: '框架漏洞、供应链攻击、代码安全' },
                { key: 'all_staff', label: '🖥️ 全体员工', desc: '钓鱼邮件、密码安全、日常防护' },
                { key: 'management', label: '📊 管理层', desc: '合规罚款、数据泄露、行业态势' },
                { key: 'ops', label: '🔧 运维人员', desc: '服务器漏洞、配置安全、应急响应' },
              ].map((role) => (
                <button
                  key={role.key}
                  onClick={() => setSettings({ ...settings, user_role: role.key })}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${
                    settings.user_role === role.key
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30'
                      : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-300'
                  }`}
                >
                  <div className="font-medium text-sm">{role.label}</div>
                  <div className="text-xs text-zinc-500 mt-0.5">{role.desc}</div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Schedule Configuration */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Clock className="h-5 w-5" /> 定时任务配置
            </CardTitle>
            <CardDescription>设置自动收集的时间和频率</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Cron 表达式</label>
              <Input value={settings.cron_schedule} onChange={(e) => setSettings({ ...settings, cron_schedule: e.target.value })} placeholder="0 9 * * *" />
              <p className="text-xs text-zinc-500 mt-1">默认: 每天早上9点 (0 9 * * *) · 时区: Asia/Shanghai</p>
              <div className="flex flex-wrap gap-2 mt-2">
                {[
                  { label: '每6小时', value: '0 */6 * * *' },
                  { label: '每天9点', value: '0 9 * * *' },
                  { label: '每天两次', value: '0 9,21 * * *' },
                ].map((preset) => (
                  <Button key={preset.value} variant="outline" size="sm" onClick={() => setSettings({ ...settings, cron_schedule: preset.value })}>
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
              <Button variant={settings.collection_enabled === 'true' ? 'default' : 'outline'} size="sm"
                onClick={() => setSettings({ ...settings, collection_enabled: settings.collection_enabled === 'true' ? 'false' : 'true' })}>
                {settings.collection_enabled === 'true' ? '已启用' : '已禁用'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Real-time Alert */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Zap className="h-5 w-5 text-red-500" /> 高危实时告警
            </CardTitle>
            <CardDescription>收集到高危威胁文章时，立即推送到所有已启用的通知渠道</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">启用实时告警</p>
                <p className="text-xs text-zinc-500">threat_level 为 high 的文章将触发即时通知</p>
              </div>
              <Button variant={settings.realtime_alert_enabled === 'true' ? 'default' : 'outline'} size="sm"
                className={settings.realtime_alert_enabled === 'true' ? 'bg-red-600 hover:bg-red-700' : ''}
                onClick={() => setSettings({ ...settings, realtime_alert_enabled: settings.realtime_alert_enabled === 'true' ? 'false' : 'true' })}>
                {settings.realtime_alert_enabled === 'true' ? '已启用' : '已禁用'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* DingTalk Configuration */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <MessageCircle className="h-5 w-5" /> 钉钉群机器人
            </CardTitle>
            <CardDescription>配置 Webhook 机器人，每日自动推送网络安全资讯到钉钉群</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Access Token</label>
              <Input value={settings.dingtalk_access_token} onChange={(e) => setSettings({ ...settings, dingtalk_access_token: e.target.value })} placeholder="从钉钉群机器人 Webhook 地址中复制 access_token" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">加签 Secret</label>
              <Input value={settings.dingtalk_secret} onChange={(e) => setSettings({ ...settings, dingtalk_secret: e.target.value })} placeholder="从钉钉群机器人安全设置中复制 secret" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">每日自动推送</p>
                <p className="text-xs text-zinc-500">每天早上 9:30 自动发送 AI 简报图片</p>
              </div>
              <Button variant={settings.dingtalk_enabled === 'true' ? 'default' : 'outline'} size="sm"
                onClick={() => setSettings({ ...settings, dingtalk_enabled: settings.dingtalk_enabled === 'true' ? 'false' : 'true' })}>
                {settings.dingtalk_enabled === 'true' ? '已启用' : '已禁用'}
              </Button>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">服务器访问地址</label>
              <Input value={settings.server_base_url} onChange={(e) => setSettings({ ...settings, server_base_url: e.target.value })} placeholder="http://10.230.155.229 （用于推送消息中的图片链接）" />
              <p className="text-xs text-zinc-500 mt-1">填写本服务的访问地址，推送的简报图片将通过此地址引用</p>
            </div>
            <Separator />
            <div className="space-y-2">
              <Button variant="outline" className="w-full" onClick={handleSendDingTalk} disabled={sendingDingTalk}>
                <Send className="h-4 w-4 mr-2" />{sendingDingTalk ? '发送中...' : '立即测试发送'}
              </Button>
              {dingTalkResult && (
                <p className={`text-xs flex items-center gap-1 ${dingTalkResult.success ? 'text-green-600' : 'text-red-600'}`}>
                  {dingTalkResult.success ? <Check className="h-3 w-3" /> : <span className="text-base">×</span>}
                  {dingTalkResult.message}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* WeCom Configuration */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Bell className="h-5 w-5" /> 企业微信机器人
            </CardTitle>
            <CardDescription>配置企业微信群机器人 Webhook</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Webhook URL</label>
              <Input value={settings.wecom_webhook_url} onChange={(e) => setSettings({ ...settings, wecom_webhook_url: e.target.value })} placeholder="https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=..." />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">启用企业微信推送</p>
                <p className="text-xs text-zinc-500">每日推送 + 实时告警将同步发送</p>
              </div>
              <Button variant={settings.wecom_enabled === 'true' ? 'default' : 'outline'} size="sm"
                onClick={() => setSettings({ ...settings, wecom_enabled: settings.wecom_enabled === 'true' ? 'false' : 'true' })}>
                {settings.wecom_enabled === 'true' ? '已启用' : '已禁用'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Feishu Configuration */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Send className="h-5 w-5" /> 飞书机器人
            </CardTitle>
            <CardDescription>配置飞书群机器人 Webhook</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Webhook URL</label>
              <Input value={settings.feishu_webhook_url} onChange={(e) => setSettings({ ...settings, feishu_webhook_url: e.target.value })} placeholder="https://open.feishu.cn/open-apis/bot/v2/hook/..." />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">启用飞书推送</p>
                <p className="text-xs text-zinc-500">每日推送 + 实时告警将同步发送</p>
              </div>
              <Button variant={settings.feishu_enabled === 'true' ? 'default' : 'outline'} size="sm"
                onClick={() => setSettings({ ...settings, feishu_enabled: settings.feishu_enabled === 'true' ? 'false' : 'true' })}>
                {settings.feishu_enabled === 'true' ? '已启用' : '已禁用'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Watch Keywords */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Target className="h-5 w-5" /> 关键词预警
            </CardTitle>
            <CardDescription>添加关注关键词，新文章命中后自动高亮标记</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input value={newKeyword} onChange={(e) => setNewKeyword(e.target.value)} placeholder="输入关键词，如：零日漏洞、APT、勒索软件"
                onKeyDown={(e) => { if (e.key === 'Enter' && newKeyword.trim()) handleAddKeyword(); }} />
              <Button onClick={handleAddKeyword} disabled={!newKeyword.trim()}>
                <Plus className="h-4 w-4 mr-1" /> 添加
              </Button>
            </div>
            {keywords.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {keywords.map((kw) => (
                  <Badge key={kw.id} variant="default" className="bg-amber-500 text-white flex items-center gap-1">
                    {kw.keyword}
                    <button onClick={() => handleDeleteKeyword(kw.id)} className="ml-1 hover:text-red-200"><X className="h-3 w-3" /></button>
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-sm text-zinc-500">暂无关注关键词</p>
            )}
          </CardContent>
        </Card>

        {/* Data Backup & Restore */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Database className="h-5 w-5" /> 数据备份与恢复
            </CardTitle>
            <CardDescription>备份 SQLite 数据库文件，支持一键恢复</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={handleBackup}>
                <Download className="h-4 w-4 mr-2" /> 下载备份
              </Button>
              <Button variant="outline" className="flex-1" onClick={() => fileInputRef.current?.click()} disabled={restoring}>
                <Upload className="h-4 w-4 mr-2" /> {restoring ? '恢复中...' : '恢复备份'}
              </Button>
              <input ref={fileInputRef} type="file" accept=".db" className="hidden" onChange={handleRestore} />
            </div>
            {backupMsg && (
              <p className={`text-xs ${backupMsg.startsWith('✓') ? 'text-green-600' : backupMsg.startsWith('✗') ? 'text-red-600' : 'text-zinc-500'}`}>
                {backupMsg}
              </p>
            )}
            <p className="text-xs text-zinc-400">
              提示：系统自动保留最近 7 份备份。恢复前会自动备份当前数据。
            </p>
          </CardContent>
        </Card>

        {/* Save Button */}
        <Button onClick={handleSave} disabled={saving} className="w-full" size="lg">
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
