import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = path.join(process.cwd(), 'data', 'cybersec.db');

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

let db: Database.Database;

function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initializeDatabase(db);
  }
  return db;
}

function syncDefaultSources(db: Database.Database) {
  const defaultSources = [
    // === 国内安全媒体 ===
    { id: 's9', name: 'FreeBuf', url: 'https://www.freebuf.com/feed', category: '安全媒体', language: 'zh' },
    { id: 's10', name: '安全客', url: 'https://www.anquanke.com/rss', category: '安全媒体', language: 'zh' },
    { id: 's13', name: '安全牛', url: 'https://www.aqniu.com/feed', category: '安全媒体', language: 'zh' },
    { id: 's14', name: '嘶吼专业版', url: 'https://www.4hou.com/feed', category: '安全媒体', language: 'zh' },
    { id: 's22', name: '安全内参', url: 'https://www.secrss.com/feeds', category: '安全媒体', language: 'zh' },
    { id: 's40', name: '安全脉搏', url: 'https://www.secpulse.com/feed', category: '安全媒体', language: 'zh' },
    { id: 's41', name: '跳跳糖', url: 'https://tttang.com/rss', category: '安全媒体', language: 'zh' },
    { id: 's42', name: '先知社区', url: 'https://xz.aliyun.com/feed', category: '安全媒体', language: 'zh' },
    { id: 's43', name: '数世咨询', url: 'https://www.dwcon.cn/feed', category: '安全媒体', language: 'zh' },
    { id: 's44', name: '中国信息安全', url: 'https://www.chinainfosec.com/feed', category: '安全媒体', language: 'zh' },
    // === 国内技术研究 ===
    { id: 's15', name: 'Seebug Paper', url: 'https://paper.seebug.org/rss/', category: '技术研究', language: 'zh' },
    { id: 's23', name: '看雪学院', url: 'https://www.kanxue.com/rss.xml', category: '技术研究', language: 'zh' },
    { id: 's45', name: 'X安全', url: 'https://x.threatbook.com/v5/rss', category: '技术研究', language: 'zh' },
    // === 国内安全厂商博客 ===
    { id: 's16', name: '安恒信息', url: 'https://www.dbappsecurity.com.cn/feed', category: '安全厂商', language: 'zh' },
    { id: 's17', name: '奇安信', url: 'https://www.qianxin.com/feed', category: '安全厂商', language: 'zh' },
    { id: 's18', name: '深信服', url: 'https://www.sangfor.com.cn/feed', category: '安全厂商', language: 'zh' },
    { id: 's19', name: '绿盟科技', url: 'https://blog.nsfocus.net/feed/', category: '安全厂商', language: 'zh' },
    { id: 's24', name: '360 安全', url: 'https://blogs.360.cn/rss', category: '安全厂商', language: 'zh' },
    { id: 's25', name: '腾讯安全', url: 'https://security.tencent.com/index.php/feed', category: '安全厂商', language: 'zh' },
    { id: 's46', name: '阿里云安全', url: 'https://developer.aliyun.com/group/security/rss', category: '安全厂商', language: 'zh' },
    { id: 's47', name: '华为安全', url: 'https://www.huawei.com/cn/rss/security', category: '安全厂商', language: 'zh' },
    // === 国内漏洞/通报 ===
    { id: 's21', name: 'CNVD', url: 'https://www.cnvd.org.cn/rss', category: '漏洞通报', language: 'zh' },
    { id: 's48', name: 'CNNVD', url: 'http://www.cnnvd.org.cn/web/rss/rss.xml', category: '漏洞通报', language: 'zh' },
    // === 国内政策/合规 ===
    { id: 's49', name: '网信中国', url: 'http://www.cac.gov.cn/rss.xml', category: '政策法规', language: 'zh' },
    { id: 's50', name: '公安部网安局', url: 'http://www.mps.gov.cn/n2254314/rss.xml', category: '政策法规', language: 'zh' },
    // === 国际安全媒体（需翻译） ===
    { id: 's30', name: 'The Hacker News', url: 'https://feeds.feedburner.com/TheHackersNews', category: '国际媒体', language: 'en' },
    { id: 's31', name: 'BleepingComputer', url: 'https://www.bleepingcomputer.com/feed/', category: '国际媒体', language: 'en' },
    { id: 's32', name: 'SecurityWeek', url: 'https://www.securityweek.com/feed/', category: '国际媒体', language: 'en' },
    { id: 's33', name: 'Dark Reading', url: 'https://www.darkreading.com/rss.xml', category: '国际媒体', language: 'en' },
    { id: 's34', name: 'SANS ISC', url: 'https://isc.sans.edu/rssfeed_full.xml', category: '国际媒体', language: 'en' },
    { id: 's51', name: 'Krebs on Security', url: 'https://krebsonsecurity.com/feed/', category: '国际媒体', language: 'en' },
    { id: 's52', name: 'Schneier on Security', url: 'https://www.schneier.com/blog/atom.xml', category: '国际媒体', language: 'en' },
    { id: 's53', name: 'Threatpost', url: 'https://threatpost.com/feed/', category: '国际媒体', language: 'en' },
    { id: 's54', name: 'Ars Technica Security', url: 'https://feeds.arstechnica.com/arstechnica/security', category: '国际媒体', language: 'en' },
    { id: 's55', name: 'ZDNet Security', url: 'https://www.zdnet.com/topic/security/rss.xml', category: '国际媒体', language: 'en' },
    // === 国际漏洞/通报 ===
    { id: 's35', name: 'CISA Alerts', url: 'https://www.cisa.gov/news.xml', category: '国际通报', language: 'en' },
    { id: 's36', name: 'NVD', url: 'https://nvd.nist.gov/feeds/xml/cve/misc/nvd-rss.xml', category: '国际漏洞', language: 'en' },
    { id: 's56', name: 'Google Project Zero', url: 'https://googleprojectzero.blogspot.com/feeds/posts/default', category: '国际研究', language: 'en' },
    { id: 's57', name: 'OWASP Blog', url: 'https://owasp.org/feed.xml', category: '国际研究', language: 'en' },
    { id: 's58', name: 'MITRE CVE Blog', url: 'https://cve.mitre.org/cgi-bin/cvename.cgi?view=rss', category: '国际漏洞', language: 'en' },
    // === AI 安全/泛科技 ===
    { id: 's60', name: '机器之心', url: 'https://www.jiqizhixin.com/rss', category: 'AI安全', language: 'zh' },
    { id: 's61', name: '量子位', url: 'https://www.qbitai.com/feed', category: 'AI安全', language: 'zh' },
  ];

  const updateByUrl = db.prepare(`
    UPDATE rss_sources SET name = ?, category = ?, language = ? WHERE url = ?
  `);
  const insertById = db.prepare(`
    INSERT OR IGNORE INTO rss_sources (id, name, url, category, language) VALUES (?, ?, ?, ?, ?)
  `);

  for (const s of defaultSources) {
    const result = updateByUrl.run(s.name, s.category, s.language, s.url);
    if (result.changes === 0) {
      insertById.run(s.id, s.name, s.url, s.category, s.language);
    }
  }
}

function initializeDatabase(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS articles (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT,
      summary TEXT,
      url TEXT UNIQUE NOT NULL,
      source_name TEXT,
      source_url TEXT,
      category TEXT,
      region TEXT,
      threat_level TEXT,
      tags TEXT,
      published_at DATETIME,
      collected_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      ai_analyzed INTEGER DEFAULT 0,
      is_read INTEGER DEFAULT 0,
      is_starred INTEGER DEFAULT 0,
      cve_ids TEXT,
      matched_keywords TEXT
    );

    CREATE TABLE IF NOT EXISTS rss_sources (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      category TEXT,
      language TEXT DEFAULT 'zh',
      enabled INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_fetch_at DATETIME,
      last_fetch_status TEXT,
      last_fetch_error TEXT,
      fetch_count INTEGER DEFAULT 0,
      success_count INTEGER DEFAULT 0,
      fail_count INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS collection_logs (
      id TEXT PRIMARY KEY,
      started_at DATETIME,
      finished_at DATETIME,
      articles_collected INTEGER DEFAULT 0,
      status TEXT,
      error_message TEXT
    );

    CREATE TABLE IF NOT EXISTS daily_briefings (
      id TEXT PRIMARY KEY,
      date TEXT UNIQUE NOT NULL,
      executive_summary TEXT,
      top_threats TEXT,
      threat_landscape TEXT,
      action_items TEXT,
      trends TEXT,
      article_count INTEGER DEFAULT 0,
      generated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS deep_analysis (
      article_id TEXT PRIMARY KEY,
      impact TEXT,
      affected_systems TEXT,
      recommendations TEXT,
      related_cves TEXT,
      technical_details TEXT,
      severity TEXT,
      value_reason TEXT,
      analyzed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS watch_keywords (
      id TEXT PRIMARY KEY,
      keyword TEXT NOT NULL UNIQUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS article_notes (
      id TEXT PRIMARY KEY,
      article_id TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_articles_published ON articles(published_at);
    CREATE INDEX IF NOT EXISTS idx_articles_category ON articles(category);
    CREATE INDEX IF NOT EXISTS idx_articles_source ON articles(source_name);
    CREATE INDEX IF NOT EXISTS idx_articles_url ON articles(url);
    CREATE INDEX IF NOT EXISTS idx_articles_threat ON articles(threat_level);
    CREATE INDEX IF NOT EXISTS idx_articles_read ON articles(is_read);
    CREATE INDEX IF NOT EXISTS idx_articles_starred ON articles(is_starred);
    CREATE INDEX IF NOT EXISTS idx_briefings_date ON daily_briefings(date);
  `);

  // Migrate: add new columns to existing databases
  try { db.exec('ALTER TABLE articles ADD COLUMN region TEXT'); } catch {}
  try { db.exec('ALTER TABLE deep_analysis ADD COLUMN value_reason TEXT'); } catch {}
  try { db.exec("ALTER TABLE rss_sources ADD COLUMN language TEXT DEFAULT 'zh'"); } catch {}
  try { db.exec('ALTER TABLE rss_sources ADD COLUMN last_fetch_at DATETIME'); } catch {}
  try { db.exec('ALTER TABLE rss_sources ADD COLUMN last_fetch_status TEXT'); } catch {}
  try { db.exec('ALTER TABLE rss_sources ADD COLUMN last_fetch_error TEXT'); } catch {}
  try { db.exec('ALTER TABLE rss_sources ADD COLUMN fetch_count INTEGER DEFAULT 0'); } catch {}
  try { db.exec('ALTER TABLE rss_sources ADD COLUMN success_count INTEGER DEFAULT 0'); } catch {}
  try { db.exec('ALTER TABLE rss_sources ADD COLUMN fail_count INTEGER DEFAULT 0'); } catch {}
  try { db.exec('ALTER TABLE articles ADD COLUMN is_read INTEGER DEFAULT 0'); } catch {}
  try { db.exec('ALTER TABLE articles ADD COLUMN is_starred INTEGER DEFAULT 0'); } catch {}
  try { db.exec('ALTER TABLE articles ADD COLUMN cve_ids TEXT'); } catch {}
  try { db.exec('ALTER TABLE articles ADD COLUMN matched_keywords TEXT'); } catch {}
  try { db.exec('ALTER TABLE articles ADD COLUMN plain_explanation TEXT'); } catch {}
  try { db.exec('ALTER TABLE articles ADD COLUMN affected_roles TEXT'); } catch {}

  // Seed default RSS sources if table is empty
  const count = db.prepare('SELECT COUNT(*) as cnt FROM rss_sources').get() as { cnt: number };
  if (count.cnt === 0) {
    // Seed handled by syncDefaultSources below
  }

  syncDefaultSources(db);

  // Seed default settings
  const settingsCount = db.prepare('SELECT COUNT(*) as cnt FROM settings').get() as { cnt: number };
  if (settingsCount.cnt === 0) {
    const defaults = [
      { key: 'ai_api_key', value: '' },
      { key: 'ai_api_endpoint', value: 'https://api.openai.com/v1' },
      { key: 'ai_model', value: 'gpt-4o-mini' },
      { key: 'cron_schedule', value: '0 9 * * *' },
      { key: 'collection_enabled', value: 'true' },
    ];
    const insert = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
    for (const s of defaults) {
      insert.run(s.key, s.value);
    }
  }
}

// ============ Article CRUD ============

export interface Article {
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

export function insertArticle(article: Omit<Article, 'collected_at'>): boolean {
  const db = getDb();
  try {
    db.prepare(`
      INSERT OR IGNORE INTO articles (id, title, content, summary, url, source_name, source_url, category, region, threat_level, tags, published_at, ai_analyzed, is_read, is_starred, cve_ids, matched_keywords)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      article.id, article.title, article.content, article.summary,
      article.url, article.source_name, article.source_url, article.category,
      article.region, article.threat_level, article.tags, article.published_at, article.ai_analyzed,
      article.is_read || 0, article.is_starred || 0, article.cve_ids || null, article.matched_keywords || null
    );
    return true;
  } catch {
    return false;
  }
}

export function updateArticleAnalysis(id: string, summary: string, category: string, region: string, threatLevel: string, tags: string[], plainExplanation?: string, affectedRoles?: string[]) {
  const db = getDb();
  const text = `${summary} ${tags.join(' ')}`;
  const cveMatches = text.match(/CVE-\d{4}-\d{4,}/gi);
  const cveIds = cveMatches ? JSON.stringify([...new Set(cveMatches.map(m => m.toUpperCase()))]) : null;
  db.prepare(`
    UPDATE articles SET summary = ?, category = ?, region = ?, threat_level = ?, tags = ?, ai_analyzed = 1, cve_ids = COALESCE(?, cve_ids), plain_explanation = ?, affected_roles = ?
    WHERE id = ?
  `).run(summary, category, region, threatLevel, JSON.stringify(tags), cveIds, plainExplanation || null, affectedRoles ? JSON.stringify(affectedRoles) : null, id);
}

export function getArticles(params: {
  page?: number; limit?: number; category?: string; search?: string; source?: string; unreadOnly?: boolean; role?: string;
}): { articles: Article[]; total: number } {
  const db = getDb();
  const { page = 1, limit = 20, category, search, source, unreadOnly, role } = params;
  const offset = (page - 1) * limit;
  let where = '1=1';
  const queryParams: (string | number)[] = [];
  if (category && category !== 'all') { where += ' AND category = ?'; queryParams.push(category); }
  if (source) { where += ' AND source_name = ?'; queryParams.push(source); }
  if (search) { where += ' AND (title LIKE ? OR summary LIKE ? OR content LIKE ? OR tags LIKE ?)'; const term = `%${search}%`; queryParams.push(term, term, term, term); }
  if (unreadOnly) { where += ' AND is_read = 0'; }
  if (role && role !== 'all') { where += ' AND (affected_roles LIKE ? OR affected_roles IS NULL)'; queryParams.push(`%${role}%`); }
  const total = (db.prepare(`SELECT COUNT(*) as cnt FROM articles WHERE ${where}`).get(...queryParams) as { cnt: number }).cnt;
  const articles = db.prepare(`SELECT * FROM articles WHERE ${where} ORDER BY published_at DESC LIMIT ? OFFSET ?`).all(...queryParams, limit, offset) as Article[];
  return { articles, total };
}

export function getArticleById(id: string): Article | undefined {
  const db = getDb();
  return db.prepare('SELECT * FROM articles WHERE id = ?').get(id) as Article | undefined;
}

export function deleteArticle(id: string) {
  const db = getDb();
  db.prepare('DELETE FROM articles WHERE id = ?').run(id);
}

export function getUnanalyzedArticles(): Article[] {
  const db = getDb();
  return db.prepare('SELECT * FROM articles WHERE ai_analyzed = 0 LIMIT 50').all() as Article[];
}

// ============ RSS Sources CRUD ============

export interface RssSource {
  id: string; name: string; url: string; category: string | null; language: string | null;
  enabled: number; created_at: string; last_fetch_at: string | null; last_fetch_status: string | null;
  last_fetch_error: string | null; fetch_count: number; success_count: number; fail_count: number;
}

export interface SourceHealthUpdate { status: 'success' | 'error'; error?: string; }

export function getRssSources(): RssSource[] {
  const db = getDb();
  return db.prepare('SELECT * FROM rss_sources ORDER BY category, name').all() as RssSource[];
}

export function getEnabledRssSources(): RssSource[] {
  const db = getDb();
  return db.prepare('SELECT * FROM rss_sources WHERE enabled = 1 ORDER BY category, name').all() as RssSource[];
}

export function addRssSource(name: string, url: string, category: string, language = 'zh'): RssSource {
  const db = getDb();
  const id = `s_${Date.now()}`;
  db.prepare('INSERT INTO rss_sources (id, name, url, category, language) VALUES (?, ?, ?, ?, ?)').run(id, name, url, category, language);
  return { id, name, url, category, language, enabled: 1, created_at: new Date().toISOString(), last_fetch_at: null, last_fetch_status: null, last_fetch_error: null, fetch_count: 0, success_count: 0, fail_count: 0 };
}

export function updateRssSource(id: string, updates: { name?: string; url?: string; category?: string; language?: string; enabled?: number }) {
  const db = getDb();
  const sets: string[] = [];
  const values: (string | number)[] = [];
  if (updates.name !== undefined) { sets.push('name = ?'); values.push(updates.name); }
  if (updates.url !== undefined) { sets.push('url = ?'); values.push(updates.url); }
  if (updates.category !== undefined) { sets.push('category = ?'); values.push(updates.category); }
  if (updates.language !== undefined) { sets.push('language = ?'); values.push(updates.language); }
  if (updates.enabled !== undefined) { sets.push('enabled = ?'); values.push(updates.enabled); }
  if (sets.length > 0) { values.push(id); db.prepare(`UPDATE rss_sources SET ${sets.join(', ')} WHERE id = ?`).run(...values); }
}

export function updateSourceHealth(id: string, update: SourceHealthUpdate) {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(`UPDATE rss_sources SET last_fetch_at = ?, last_fetch_status = ?, last_fetch_error = ?, fetch_count = fetch_count + 1, success_count = success_count + ?, fail_count = fail_count + ? WHERE id = ?`).run(
    now, update.status, update.error || null, update.status === 'success' ? 1 : 0, update.status === 'error' ? 1 : 0, id
  );
}

export function deleteRssSource(id: string) {
  const db = getDb();
  db.prepare('DELETE FROM rss_sources WHERE id = ?').run(id);
}

// ============ Settings CRUD ============

export function getSetting(key: string): string | null {
  const db = getDb();
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
  return row?.value ?? null;
}

export function getAllSettings(): Record<string, string> {
  const db = getDb();
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
  return Object.fromEntries(rows.map(r => [r.key, r.value]));
}

export function setSetting(key: string, value: string) {
  const db = getDb();
  db.prepare(`INSERT INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP`).run(key, value);
}

// ============ Collection Logs ============

export function createCollectionLog(id: string, startedAt: string) {
  const db = getDb();
  db.prepare('INSERT INTO collection_logs (id, started_at, status) VALUES (?, ?, ?)').run(id, startedAt, 'running');
}

export function updateCollectionLog(id: string, status: string, articlesCollected: number, errorMessage?: string) {
  const db = getDb();
  db.prepare(`UPDATE collection_logs SET status = ?, articles_collected = ?, finished_at = CURRENT_TIMESTAMP, error_message = ? WHERE id = ?`).run(status, articlesCollected, errorMessage || null, id);
}

export function getCollectionLogs(limit = 20) {
  const db = getDb();
  return db.prepare('SELECT * FROM collection_logs ORDER BY started_at DESC LIMIT ?').all(limit);
}

// ============ Dashboard Stats ============

export function getDashboardStats() {
  const db = getDb();
  const totalArticles = (db.prepare('SELECT COUNT(*) as cnt FROM articles').get() as { cnt: number }).cnt;
  const totalSources = (db.prepare('SELECT COUNT(*) as cnt FROM rss_sources WHERE enabled = 1').get() as { cnt: number }).cnt;
  const lastCollection = db.prepare('SELECT * FROM collection_logs ORDER BY started_at DESC LIMIT 1').get() as any;
  const byCategory = db.prepare(`SELECT category, COUNT(*) as count FROM articles WHERE category IS NOT NULL GROUP BY category ORDER BY count DESC`).all() as { category: string; count: number }[];
  const bySource = db.prepare(`SELECT source_name, COUNT(*) as count FROM articles WHERE source_name IS NOT NULL GROUP BY source_name ORDER BY count DESC LIMIT 10`).all() as { source_name: string; count: number }[];
  const last7Days = db.prepare(`SELECT DATE(collected_at) as date, COUNT(*) as count FROM articles WHERE collected_at >= DATE('now', '-7 days') GROUP BY DATE(collected_at) ORDER BY date`).all() as { date: string; count: number }[];
  return { totalArticles, totalSources, lastCollection, byCategory, bySource, last7Days };
}

// ============ Daily Briefings ============

export interface DailyBriefing {
  id: string; date: string; executive_summary: string | null; top_threats: string | null;
  threat_landscape: string | null; action_items: string | null; trends: string | null;
  article_count: number; generated_at: string;
}

export function saveDailyBriefing(id: string, date: string, briefing: {
  executiveSummary: string; topThreats: any[]; threatLandscape: string; actionItems: string[]; trends: string[];
}, articleCount: number) {
  const db = getDb();
  db.prepare(`INSERT INTO daily_briefings (id, date, executive_summary, top_threats, threat_landscape, action_items, trends, article_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(date) DO UPDATE SET executive_summary = excluded.executive_summary, top_threats = excluded.top_threats, threat_landscape = excluded.threat_landscape, action_items = excluded.action_items, trends = excluded.trends, article_count = excluded.article_count, generated_at = CURRENT_TIMESTAMP`).run(
    id, date, briefing.executiveSummary, JSON.stringify(briefing.topThreats), briefing.threatLandscape, JSON.stringify(briefing.actionItems), JSON.stringify(briefing.trends), articleCount
  );
}

export function getDailyBriefing(date: string): DailyBriefing | undefined {
  const db = getDb();
  return db.prepare('SELECT * FROM daily_briefings WHERE date = ?').get(date) as DailyBriefing | undefined;
}

export function getDailyBriefings(limit = 30): DailyBriefing[] {
  const db = getDb();
  return db.prepare('SELECT * FROM daily_briefings ORDER BY date DESC LIMIT ?').all(limit) as DailyBriefing[];
}

// ============ Deep Analysis ============

export interface DeepAnalysisRecord {
  article_id: string; impact: string | null; affected_systems: string | null;
  recommendations: string | null; related_cves: string | null; technical_details: string | null;
  severity: string | null; value_reason: string | null; analyzed_at: string;
}

export function saveDeepAnalysis(articleId: string, analysis: {
  impact: string; affectedSystems: string[]; recommendations: string[]; relatedCves: string[];
  technicalDetails: string; severity: { cvss_estimate: string; exploit_likelihood: string }; valueReason?: string;
}) {
  const db = getDb();
  db.prepare(`INSERT INTO deep_analysis (article_id, impact, affected_systems, recommendations, related_cves, technical_details, severity, value_reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(article_id) DO UPDATE SET impact = excluded.impact, affected_systems = excluded.affected_systems, recommendations = excluded.recommendations, related_cves = excluded.related_cves, technical_details = excluded.technical_details, severity = excluded.severity, value_reason = excluded.value_reason, analyzed_at = CURRENT_TIMESTAMP`).run(
    articleId, analysis.impact, JSON.stringify(analysis.affectedSystems), JSON.stringify(analysis.recommendations), JSON.stringify(analysis.relatedCves), analysis.technicalDetails, JSON.stringify(analysis.severity), analysis.valueReason || null
  );
}

export function getDeepAnalysis(articleId: string): DeepAnalysisRecord | undefined {
  const db = getDb();
  return db.prepare('SELECT * FROM deep_analysis WHERE article_id = ?').get(articleId) as DeepAnalysisRecord | undefined;
}

// ============ Threat Radar Stats ============

export function getThreatRadarStats() {
  const db = getDb();
  const threatDistribution = db.prepare(`SELECT threat_level, COUNT(*) as count FROM articles WHERE threat_level IS NOT NULL AND threat_level != 'unknown' GROUP BY threat_level`).all() as { threat_level: string; count: number }[];
  const recentHighThreats = db.prepare(`SELECT id, title, summary, category, threat_level, source_name, published_at, tags FROM articles WHERE threat_level = 'high' ORDER BY published_at DESC LIMIT 10`).all() as Article[];
  const categoryTrend = db.prepare(`SELECT category, threat_level, COUNT(*) as count FROM articles WHERE category IS NOT NULL AND threat_level IS NOT NULL AND threat_level != 'unknown' GROUP BY category, threat_level ORDER BY category`).all() as { category: string; threat_level: string; count: number }[];
  const todayCount = (db.prepare(`SELECT COUNT(*) as cnt FROM articles WHERE DATE(collected_at) = DATE('now')`).get() as { cnt: number }).cnt;
  const weekHighCount = (db.prepare(`SELECT COUNT(*) as cnt FROM articles WHERE threat_level = 'high' AND collected_at >= DATE('now', '-7 days')`).get() as { cnt: number }).cnt;
  const activeCategories = db.prepare(`SELECT DISTINCT category FROM articles WHERE category IS NOT NULL AND collected_at >= DATE('now', '-7 days')`).all() as { category: string }[];
  return { threatDistribution, recentHighThreats, categoryTrend, todayCount, weekHighCount, activeCategories: activeCategories.map(c => c.category) };
}

// ============ DingTalk Articles ============

export function getTodayArticles(): Article[] {
  const db = getDb();
  return db.prepare(`SELECT id, title, summary, url, source_name, category, region, threat_level, tags, published_at FROM articles WHERE DATE(collected_at) = DATE('now') ORDER BY CASE threat_level WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 ELSE 4 END, published_at DESC`).all() as Article[];
}

// ============ Article Read/Star ============

export function markArticleRead(articleId: string) {
  const db = getDb();
  db.prepare('UPDATE articles SET is_read = 1 WHERE id = ?').run(articleId);
}

export function markArticleStarred(articleId: string, starred: boolean) {
  const db = getDb();
  db.prepare('UPDATE articles SET is_starred = ? WHERE id = ?').run(starred ? 1 : 0, articleId);
}

export function getStarredArticles(): Article[] {
  const db = getDb();
  return db.prepare(`SELECT * FROM articles WHERE is_starred = 1 ORDER BY collected_at DESC`).all() as Article[];
}

// ============ Watch Keywords ============

export interface WatchKeyword { id: string; keyword: string; created_at: string; }

export function getWatchKeywords(): WatchKeyword[] {
  const db = getDb();
  return db.prepare('SELECT * FROM watch_keywords ORDER BY created_at DESC').all() as WatchKeyword[];
}

export function addWatchKeyword(keyword: string): WatchKeyword {
  const db = getDb();
  const id = `wk_${Date.now()}`;
  db.prepare('INSERT INTO watch_keywords (id, keyword) VALUES (?, ?)').run(id, keyword);
  return { id, keyword, created_at: new Date().toISOString() };
}

export function deleteWatchKeyword(id: string) {
  const db = getDb();
  db.prepare('DELETE FROM watch_keywords WHERE id = ?').run(id);
}

export function checkArticleKeywords(article: Article): string[] {
  const keywords = getWatchKeywords();
  if (keywords.length === 0) return [];
  const text = `${article.title} ${article.summary || ''} ${article.content || ''}`.toLowerCase();
  return keywords.filter(k => text.includes(k.keyword.toLowerCase())).map(k => k.keyword);
}

// ============ Article Notes ============

export interface ArticleNote { id: string; article_id: string; content: string; created_at: string; updated_at: string; }

export function getArticleNotes(articleId: string): ArticleNote[] {
  const db = getDb();
  return db.prepare('SELECT * FROM article_notes WHERE article_id = ? ORDER BY created_at DESC').all(articleId) as ArticleNote[];
}

export function addArticleNote(articleId: string, content: string): ArticleNote {
  const db = getDb();
  const id = `note_${Date.now()}`;
  const now = new Date().toISOString();
  db.prepare('INSERT INTO article_notes (id, article_id, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?)').run(id, articleId, content, now, now);
  return { id, article_id: articleId, content, created_at: now, updated_at: now };
}

export function updateArticleNote(id: string, content: string) {
  const db = getDb();
  db.prepare('UPDATE article_notes SET content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(content, id);
}

export function deleteArticleNote(id: string) {
  const db = getDb();
  db.prepare('DELETE FROM article_notes WHERE id = ?').run(id);
}

export default getDb;
