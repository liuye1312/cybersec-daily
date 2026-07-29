'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, ExternalLink, Clock, Tag, AlertTriangle, Shield,
  Sparkles, Brain, Loader2, Target, Server, FileCheck, Bug, Zap, Globe,
  AlertCircle, StickyNote, Plus, Trash2, Edit3, Check, X, Star,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

interface Article {
  id: string;
  title: string;
  content: string | null;
  summary: string | null;
  url: string;
  source_name: string | null;
  source_url: string | null;
  category: string | null;
  region: string | null;
  threat_level: string | null;
  tags: string | null;
  published_at: string | null;
  collected_at: string;
  ai_analyzed: number;
  is_read: number;
  is_starred: number;
  cve_ids: string | null;
  matched_keywords: string | null;
  plain_explanation: string | null;
  affected_roles: string | null;
}

interface DeepAnalysis {
  article_id: string;
  impact: string | null;
  affected_systems: string | null;
  recommendations: string | null;
  related_cves: string | null;
  technical_details: string | null;
  severity: string | null;
  value_reason: string | null;
  analyzed_at: string;
}

const threatLabels: Record<string, { label: string; className: string }> = {
  high: { label: '高危威胁', className: 'bg-red-500 text-white' },
  medium: { label: '中等威胁', className: 'bg-yellow-500 text-white' },
  low: { label: '低危威胁', className: 'bg-green-500 text-white' },
};

const categoryIcons: Record<string, string> = {
  '厂商动态': '🏢',
  '技术研究': '🔬',
  '政策法规': '📜',
  '安全事件·漏洞': '🚨',
};

export default function ArticleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [article, setArticle] = useState<Article | null>(null);
  const [deepAnalysis, setDeepAnalysis] = useState<DeepAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<{ id: string; content: string; created_at: string; updated_at: string }[]>([]);
  const [newNote, setNewNote] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteContent, setEditingNoteContent] = useState('');

  useEffect(() => {
    if (!id) return;
    Promise.all([
      fetch(`/api/articles?id=${id}`).then(r => r.ok ? r.json() : null),
      fetch(`/api/analyze?article_id=${id}`).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch(`/api/notes?article_id=${id}`).then(r => r.ok ? r.json() : []).catch(() => []),
    ]).then(([art, analysis, notesData]) => {
      setArticle(art);
      if (analysis?.article_id) setDeepAnalysis(analysis);
      setNotes(notesData || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [id]);

  const handleDeepAnalyze = async () => {
    if (!id) return;
    setAnalyzing(true);
    setError(null);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ article_id: id }),
      });
      if (res.ok) {
        const data = await res.json();
        setArticle(data.article);
        setDeepAnalysis(data.analysis);
      } else {
        const data = await res.json();
        setError(data.error || 'AI 分析失败');
      }
    } catch {
      setError('网络错误，请稍后重试');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAddNote = async () => {
    if (!id || !newNote.trim()) return;
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add', article_id: id, content: newNote.trim() }),
      });
      if (res.ok) {
        const note = await res.json();
        setNotes(prev => [note, ...prev]);
        setNewNote('');
      }
    } catch {}
  };

  const handleDeleteNote = async (noteId: string) => {
    try {
      await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id: noteId }),
      });
      setNotes(prev => prev.filter(n => n.id !== noteId));
    } catch {}
  };

  const handleStartEditNote = (noteId: string, content: string) => {
    setEditingNoteId(noteId);
    setEditingNoteContent(content);
  };

  const handleSaveEditNote = async (noteId: string) => {
    if (!editingNoteContent.trim()) return;
    try {
      await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update', id: noteId, content: editingNoteContent.trim() }),
      });
      setNotes(prev => prev.map(n => n.id === noteId ? { ...n, content: editingNoteContent.trim(), updated_at: new Date().toISOString() } : n));
      setEditingNoteId(null);
      setEditingNoteContent('');
    } catch {}
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="text-center py-16">
        <p className="text-zinc-500">文章未找到</p>
        <Link href="/" className="text-blue-600 hover:underline text-sm mt-2 inline-block">返回首页</Link>
      </div>
    );
  }

  const tags: string[] = article.tags ? JSON.parse(article.tags) : [];
  const cveIds: string[] = article.cve_ids ? JSON.parse(article.cve_ids) : [];
  const matchedKeywords: string[] = article.matched_keywords ? JSON.parse(article.matched_keywords) : [];
  const threat = article.threat_level ? threatLabels[article.threat_level] : null;
  const affectedSystems: string[] = deepAnalysis?.affected_systems ? JSON.parse(deepAnalysis.affected_systems) : [];
  const recommendations: string[] = deepAnalysis?.recommendations ? JSON.parse(deepAnalysis.recommendations) : [];
  const relatedCves: string[] = deepAnalysis?.related_cves ? JSON.parse(deepAnalysis.related_cves) : [];
  const severity = deepAnalysis?.severity ? JSON.parse(deepAnalysis.severity) : null;
  const catIcon = article.category ? (categoryIcons[article.category] || '📰') : '';

  return (
    <div className="max-w-4xl mx-auto">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-700 mb-6">
        <ArrowLeft className="h-4 w-4" /> 返回列表
      </Link>

      {/* Article Header */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-4 leading-tight">{article.title}</h1>

          {/* Meta tags row */}
          <div className="flex flex-wrap items-center gap-2 mb-4">
            {article.region && (
              <Badge variant="outline" className="text-xs">
                <Globe className="h-3 w-3 mr-1" /> {article.region}
              </Badge>
            )}
            {article.category && (
              <Badge variant="outline" className="text-xs">
                {catIcon} {article.category}
              </Badge>
            )}
            {threat && (
              <Badge className={threat.className}>
                <AlertTriangle className="h-3 w-3 mr-1" />{threat.label}
              </Badge>
            )}
          </div>

          {/* Source & time */}
          <div className="flex flex-wrap items-center gap-4 mb-4 text-sm text-zinc-500">
            {article.source_name && (
              <span className="flex items-center gap-1">
                <Shield className="h-3 w-3" /> {article.source_name}
              </span>
            )}
            {article.published_at && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" /> {new Date(article.published_at).toLocaleString('zh-CN')}
              </span>
            )}
          </div>

          {/* Tags */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {tags.map((tag, i) => (
                <Badge key={i} variant="secondary" className="text-xs">
                  <Tag className="h-3 w-3 mr-1" /> {tag}
                </Badge>
              ))}
            </div>
          )}

          {/* CVE IDs */}
          {cveIds.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {cveIds.map((cve, i) => (
                <a
                  key={`cve-${i}`}
                  href={`https://nvd.nist.gov/vuln/detail/${cve}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-orange-100 text-orange-700 hover:bg-orange-200 dark:bg-orange-900 dark:text-orange-300"
                >
                  <Bug className="h-3 w-3" /> {cve}
                </a>
              ))}
            </div>
          )}

          {/* Matched Keywords */}
          {matchedKeywords.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {matchedKeywords.map((kw, i) => (
                <Badge key={`kw-${i}`} variant="default" className="text-xs bg-amber-500">
                  <Target className="h-3 w-3 mr-1" /> {kw}
                </Badge>
              ))}
            </div>
          )}

          <Separator className="my-4" />

          {/* AI Actions */}
          <div className="flex items-center gap-3 mb-4">
            <Button
              onClick={handleDeepAnalyze}
              disabled={analyzing}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white"
            >
              {analyzing ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> AI 分析中...</>
              ) : (
                <><Brain className="h-4 w-4 mr-2" /> {deepAnalysis ? '重新生成简报' : '生成 AI 简报'}</>
              )}
            </Button>
            <a href={article.url} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm">
                <ExternalLink className="h-4 w-4 mr-1" /> 查看原文
              </Button>
            </a>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                if (!article) return;
                const newState = article.is_starred !== 1;
                setArticle({ ...article, is_starred: newState ? 1 : 0 });
                try {
                  await fetch('/api/articles', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'mark-starred', id: article.id, starred: newState }),
                  });
                } catch {
                  setArticle({ ...article, is_starred: article.is_starred });
                }
              }}
              className={article.is_starred === 1
                ? 'border-amber-300 bg-amber-50 text-amber-600 hover:bg-amber-100 dark:bg-amber-950 dark:border-amber-700 dark:text-amber-400'
                : ''}
            >
              <Star className={`h-4 w-4 mr-1 ${article.is_starred === 1 ? 'fill-amber-500 text-amber-500' : ''}`} />
              {article.is_starred === 1 ? '已收藏' : '收藏'}
            </Button>
          </div>

          {/* Error message */}
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg mb-4">
              <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* AI Summary (basic analysis) */}
          {article.summary && (
            <div className="mb-4">
              <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2 flex items-center gap-1">
                <Sparkles className="h-3 w-3" /> AI 摘要
              </h2>
              <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">{article.summary}</p>
              </div>
            </div>
          )}

          {/* Plain Explanation (通俗解读) */}
          {article.plain_explanation && (
            <div className="mb-4">
              <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2 flex items-center gap-1">
                💬 通俗解读
              </h2>
              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">{article.plain_explanation}</p>
              </div>
            </div>
          )}

          {/* Affected Roles */}
          {article.affected_roles && (() => {
            const roles: string[] = JSON.parse(article.affected_roles);
            const roleLabels: Record<string, string> = {
              developer: '👨‍💻 开发人员',
              all_staff: '🖥️ 全体员工',
              management: '📊 管理层',
              ops: '🔧 运维人员',
            };
            return roles.length > 0 ? (
              <div className="mb-4 flex items-center gap-2 flex-wrap">
                <span className="text-xs text-zinc-500">相关人群：</span>
                {roles.map((r, i) => (
                  <Badge key={i} variant="outline" className="text-xs bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800">
                    {roleLabels[r] || r}
                  </Badge>
                ))}
              </div>
            ) : null;
          })()}

          {/* Original content (collapsed) */}
          {article.content && (
            <details className="mb-4">
              <summary className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer mb-2">
                查看原文内容
              </summary>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap p-3 bg-zinc-50 dark:bg-zinc-900 rounded-lg">
                {article.content}
              </p>
            </details>
          )}
        </CardContent>
      </Card>

      {/* Deep Analysis Loading */}
      {analyzing && (
        <Card className="mb-6">
          <CardContent className="p-8 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-3" />
            <p className="text-sm text-zinc-500">AI 正在进行深度分析，请稍候...</p>
            <p className="text-xs text-zinc-400 mt-1">将生成价值评估、影响分析、应对建议和技术细节</p>
          </CardContent>
        </Card>
      )}

      {/* Deep Analysis Results */}
      {deepAnalysis && !analyzing && (
        <div className="space-y-4">
          {/* Value Reason - Why this matters */}
          {deepAnalysis.value_reason && (
            <Card className="border-l-4 border-l-amber-500">
              <CardContent className="p-4">
                <h3 className="text-sm font-semibold text-amber-700 dark:text-amber-400 mb-1">为什么值得关注</h3>
                <p className="text-sm text-zinc-700 dark:text-zinc-300">{deepAnalysis.value_reason}</p>
              </CardContent>
            </Card>
          )}

          {/* Severity & CVSS */}
          {severity && (
            <Card className="border-l-4 border-l-red-500">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-6">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-red-600">{severity.cvss_estimate || 'N/A'}</p>
                    <p className="text-xs text-zinc-500">CVSS 预估</p>
                  </div>
                  <div>
                    <Badge variant={severity.exploit_likelihood === '高' ? 'destructive' : 'secondary'}>
                      利用可能性: {severity.exploit_likelihood || 'N/A'}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Impact Assessment */}
          {deepAnalysis.impact && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Target className="h-4 w-4 text-orange-500" /> 影响评估
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">{deepAnalysis.impact}</p>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Affected Systems */}
            {affectedSystems.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Server className="h-4 w-4 text-blue-500" /> 受影响系统
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {affectedSystems.map((sys, i) => (
                      <Badge key={i} variant="outline" className="text-xs">{sys}</Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Related CVEs */}
            {relatedCves.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Bug className="h-4 w-4 text-red-500" /> 关联 CVE
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {relatedCves.map((cve, i) => (
                      <a
                        key={i}
                        href={`https://nvd.nist.gov/vuln/detail/${cve}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Badge className="bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300 text-xs cursor-pointer hover:opacity-80">
                          {cve}
                        </Badge>
                      </a>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Technical Details */}
          {deepAnalysis.technical_details && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Zap className="h-4 w-4 text-amber-500" /> 技术分析
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                  {deepAnalysis.technical_details}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Recommendations */}
          {recommendations.length > 0 && (
            <Card className="border-l-4 border-l-green-500">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileCheck className="h-4 w-4 text-green-500" /> 应对建议
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="space-y-3">
                  {recommendations.map((rec, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 text-xs font-bold shrink-0">
                        {i + 1}
                      </span>
                      <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">{rec}</p>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Personal Notes */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <StickyNote className="h-4 w-4 text-amber-500" /> 个人笔记
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Add new note */}
          <div className="flex gap-2">
            <textarea
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="添加个人笔记..."
              className="flex-1 min-h-[80px] p-3 text-sm border border-zinc-200 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <Button
              onClick={handleAddNote}
              disabled={!newNote.trim()}
              className="self-end"
            >
              <Plus className="h-4 w-4 mr-1" /> 添加
            </Button>
          </div>

          {/* Notes list */}
          {notes.length > 0 ? (
            <div className="space-y-3">
              {notes.map((note) => (
                <div
                  key={note.id}
                  className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg"
                >
                  {editingNoteId === note.id ? (
                    <div className="space-y-2">
                      <textarea
                        value={editingNoteContent}
                        onChange={(e) => setEditingNoteContent(e.target.value)}
                        className="w-full min-h-[60px] p-2 text-sm border border-zinc-200 dark:border-zinc-700 rounded bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleSaveEditNote(note.id)}
                        >
                          <Check className="h-3 w-3 mr-1" /> 保存
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingNoteId(null);
                            setEditingNoteContent('');
                          }}
                        >
                          <X className="h-3 w-3 mr-1" /> 取消
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">{note.content}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-zinc-400">
                          {new Date(note.updated_at).toLocaleString('zh-CN')}
                        </span>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => handleStartEditNote(note.id, note.content)}
                          >
                            <Edit3 className="h-3 w-3 text-zinc-500" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => handleDeleteNote(note.id)}
                          >
                            <Trash2 className="h-3 w-3 text-red-500" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-500 text-center py-4">暂无笔记，添加你的第一个笔记吧</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
