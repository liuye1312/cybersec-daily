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
      threat_level TEXT,
      tags TEXT,
      published_at DATETIME,
      collected_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      ai_analyzed INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS rss_sources (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      category TEXT,
      enabled INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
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
      analyzed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_articles_published ON articles(published_at);
    CREATE INDEX IF NOT EXISTS idx_articles_category ON articles(category);
    CREATE INDEX IF NOT EXISTS idx_articles_source ON articles(source_name);
    CREATE INDEX IF NOT EXISTS idx_articles_url ON articles(url);
    CREATE INDEX IF NOT EXISTS idx_articles_threat ON articles(threat_level);
    CREATE INDEX IF NOT EXISTS idx_briefings_date ON daily_briefings(date);
  `);

  // Seed default RSS sources if table is empty
  const count = db.prepare('SELECT COUNT(*) as cnt FROM rss_sources').get() as { cnt: number };
  if (count.cnt === 0) {
    const sources = [
      { id: 's1', name: 'The Hacker News', url: 'https://feeds.feedburner.com/TheHackersNews', category: '综合安全' },
      { id: 's2', name: 'BleepingComputer', url: 'https://www.bleepingcomputer.com/feed/', category: '综合安全' },
      { id: 's3', name: 'Krebs on Security', url: 'https://krebsonsecurity.com/feed/', category: '综合安全' },
      { id: 's4', name: 'Dark Reading', url: 'https://www.darkreading.com/rss.xml', category: '综合安全' },
      { id: 's5', name: 'Exploit-DB', url: 'https://www.exploit-db.com/rss.xml', category: '漏洞披露' },
      { id: 's6', name: 'SecureList (Kaspersky)', url: 'https://securelist.com/feed/', category: 'AI+安全' },
      { id: 's7', name: 'SecurityWeek', url: 'https://www.securityweek.com/feed/', category: '综合安全' },
      { id: 's8', name: 'SANS ISC', url: 'https://isc.sans.edu/rssfeed.xml', category: '综合安全' },
      { id: 's9', name: 'FreeBuf', url: 'https://www.freebuf.com/feed', category: '中文源' },
      { id: 's10', name: '安全客', url: 'https://www.anquanke.com/rss', category: '中文源' },
      { id: 's11', name: 'Nuclei Templates', url: 'https://github.com/projectdiscovery/nuclei-templates/releases.atom', category: '漏洞披露' },
      { id: 's12', name: 'Schneier on Security', url: 'https://www.schneier.com/feed/', category: '综合安全' },
    ];
    const insert = db.prepare(
      'INSERT INTO rss_sources (id, name, url, category) VALUES (?, ?, ?, ?)'
    );
    for (const s of sources) {
      insert.run(s.id, s.name, s.url, s.category);
    }
  }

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
  threat_level: string | null;
  tags: string | null;
  published_at: string | null;
  collected_at: string;
  ai_analyzed: number;
}

export function insertArticle(article: Omit<Article, 'collected_at'>): boolean {
  const db = getDb();
  try {
    db.prepare(`
      INSERT OR IGNORE INTO articles (id, title, content, summary, url, source_name, source_url, category, threat_level, tags, published_at, ai_analyzed)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      article.id, article.title, article.content, article.summary,
      article.url, article.source_name, article.source_url, article.category,
      article.threat_level, article.tags, article.published_at, article.ai_analyzed
    );
    return true;
  } catch {
    return false;
  }
}

export function updateArticleAnalysis(id: string, summary: string, category: string, threatLevel: string, tags: string[]) {
  const db = getDb();
  db.prepare(`
    UPDATE articles SET summary = ?, category = ?, threat_level = ?, tags = ?, ai_analyzed = 1
    WHERE id = ?
  `).run(summary, category, threatLevel, JSON.stringify(tags), id);
}

export function getArticles(params: {
  page?: number;
  limit?: number;
  category?: string;
  search?: string;
  source?: string;
}): { articles: Article[]; total: number } {
  const db = getDb();
  const { page = 1, limit = 20, category, search, source } = params;
  const offset = (page - 1) * limit;

  let where = '1=1';
  const queryParams: (string | number)[] = [];

  if (category && category !== 'all') {
    where += ' AND category = ?';
    queryParams.push(category);
  }
  if (source) {
    where += ' AND source_name = ?';
    queryParams.push(source);
  }
  if (search) {
    where += ' AND (title LIKE ? OR summary LIKE ? OR content LIKE ?)';
    const term = `%${search}%`;
    queryParams.push(term, term, term);
  }

  const total = (db.prepare(`SELECT COUNT(*) as cnt FROM articles WHERE ${where}`).get(...queryParams) as { cnt: number }).cnt;
  const articles = db.prepare(
    `SELECT * FROM articles WHERE ${where} ORDER BY published_at DESC LIMIT ? OFFSET ?`
  ).all(...queryParams, limit, offset) as Article[];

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
  id: string;
  name: string;
  url: string;
  category: string | null;
  enabled: number;
  created_at: string;
}

export function getRssSources(): RssSource[] {
  const db = getDb();
  return db.prepare('SELECT * FROM rss_sources ORDER BY category, name').all() as RssSource[];
}

export function getEnabledRssSources(): RssSource[] {
  const db = getDb();
  return db.prepare('SELECT * FROM rss_sources WHERE enabled = 1 ORDER BY category, name').all() as RssSource[];
}

export function addRssSource(name: string, url: string, category: string): RssSource {
  const db = getDb();
  const id = `s_${Date.now()}`;
  db.prepare('INSERT INTO rss_sources (id, name, url, category) VALUES (?, ?, ?, ?)').run(id, name, url, category);
  return { id, name, url, category, enabled: 1, created_at: new Date().toISOString() };
}

export function updateRssSource(id: string, updates: { name?: string; url?: string; category?: string; enabled?: number }) {
  const db = getDb();
  const sets: string[] = [];
  const values: (string | number)[] = [];

  if (updates.name !== undefined) { sets.push('name = ?'); values.push(updates.name); }
  if (updates.url !== undefined) { sets.push('url = ?'); values.push(updates.url); }
  if (updates.category !== undefined) { sets.push('category = ?'); values.push(updates.category); }
  if (updates.enabled !== undefined) { sets.push('enabled = ?'); values.push(updates.enabled); }

  if (sets.length > 0) {
    values.push(id);
    db.prepare(`UPDATE rss_sources SET ${sets.join(', ')} WHERE id = ?`).run(...values);
  }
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
  db.prepare(`
    INSERT INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
  `).run(key, value);
}

// ============ Collection Logs ============

export function createCollectionLog(id: string, startedAt: string) {
  const db = getDb();
  db.prepare('INSERT INTO collection_logs (id, started_at, status) VALUES (?, ?, ?)').run(id, startedAt, 'running');
}

export function updateCollectionLog(id: string, status: string, articlesCollected: number, errorMessage?: string) {
  const db = getDb();
  db.prepare(`
    UPDATE collection_logs SET status = ?, articles_collected = ?, finished_at = CURRENT_TIMESTAMP, error_message = ?
    WHERE id = ?
  `).run(status, articlesCollected, errorMessage || null, id);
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

  const byCategory = db.prepare(`
    SELECT category, COUNT(*) as count FROM articles WHERE category IS NOT NULL GROUP BY category ORDER BY count DESC
  `).all() as { category: string; count: number }[];

  const bySource = db.prepare(`
    SELECT source_name, COUNT(*) as count FROM articles WHERE source_name IS NOT NULL GROUP BY source_name ORDER BY count DESC LIMIT 10
  `).all() as { source_name: string; count: number }[];

  const last7Days = db.prepare(`
    SELECT DATE(collected_at) as date, COUNT(*) as count FROM articles
    WHERE collected_at >= DATE('now', '-7 days')
    GROUP BY DATE(collected_at) ORDER BY date
  `).all() as { date: string; count: number }[];

  return { totalArticles, totalSources, lastCollection, byCategory, bySource, last7Days };
}

// ============ Daily Briefings ============

export interface DailyBriefing {
  id: string;
  date: string;
  executive_summary: string | null;
  top_threats: string | null;
  threat_landscape: string | null;
  action_items: string | null;
  trends: string | null;
  article_count: number;
  generated_at: string;
}

export function saveDailyBriefing(id: string, date: string, briefing: {
  executiveSummary: string;
  topThreats: any[];
  threatLandscape: string;
  actionItems: string[];
  trends: string[];
}, articleCount: number) {
  const db = getDb();
  db.prepare(`
    INSERT INTO daily_briefings (id, date, executive_summary, top_threats, threat_landscape, action_items, trends, article_count)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(date) DO UPDATE SET
      executive_summary = excluded.executive_summary,
      top_threats = excluded.top_threats,
      threat_landscape = excluded.threat_landscape,
      action_items = excluded.action_items,
      trends = excluded.trends,
      article_count = excluded.article_count,
      generated_at = CURRENT_TIMESTAMP
  `).run(
    id, date,
    briefing.executiveSummary,
    JSON.stringify(briefing.topThreats),
    briefing.threatLandscape,
    JSON.stringify(briefing.actionItems),
    JSON.stringify(briefing.trends),
    articleCount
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
  article_id: string;
  impact: string | null;
  affected_systems: string | null;
  recommendations: string | null;
  related_cves: string | null;
  technical_details: string | null;
  severity: string | null;
  analyzed_at: string;
}

export function saveDeepAnalysis(articleId: string, analysis: {
  impact: string;
  affectedSystems: string[];
  recommendations: string[];
  relatedCves: string[];
  technicalDetails: string;
  severity: { cvss_estimate: string; exploit_likelihood: string };
}) {
  const db = getDb();
  db.prepare(`
    INSERT INTO deep_analysis (article_id, impact, affected_systems, recommendations, related_cves, technical_details, severity)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(article_id) DO UPDATE SET
      impact = excluded.impact,
      affected_systems = excluded.affected_systems,
      recommendations = excluded.recommendations,
      related_cves = excluded.related_cves,
      technical_details = excluded.technical_details,
      severity = excluded.severity,
      analyzed_at = CURRENT_TIMESTAMP
  `).run(
    articleId,
    analysis.impact,
    JSON.stringify(analysis.affectedSystems),
    JSON.stringify(analysis.recommendations),
    JSON.stringify(analysis.relatedCves),
    analysis.technicalDetails,
    JSON.stringify(analysis.severity)
  );
}

export function getDeepAnalysis(articleId: string): DeepAnalysisRecord | undefined {
  const db = getDb();
  return db.prepare('SELECT * FROM deep_analysis WHERE article_id = ?').get(articleId) as DeepAnalysisRecord | undefined;
}

// ============ Threat Radar Stats ============

export function getThreatRadarStats() {
  const db = getDb();

  const threatDistribution = db.prepare(`
    SELECT threat_level, COUNT(*) as count FROM articles
    WHERE threat_level IS NOT NULL AND threat_level != 'unknown'
    GROUP BY threat_level
  `).all() as { threat_level: string; count: number }[];

  const recentHighThreats = db.prepare(`
    SELECT id, title, summary, category, threat_level, source_name, published_at, tags
    FROM articles WHERE threat_level = 'high'
    ORDER BY published_at DESC LIMIT 10
  `).all() as Article[];

  const categoryTrend = db.prepare(`
    SELECT category, threat_level, COUNT(*) as count FROM articles
    WHERE category IS NOT NULL AND threat_level IS NOT NULL AND threat_level != 'unknown'
    GROUP BY category, threat_level
    ORDER BY category
  `).all() as { category: string; threat_level: string; count: number }[];

  const todayCount = (db.prepare(`
    SELECT COUNT(*) as cnt FROM articles WHERE DATE(collected_at) = DATE('now')
  `).get() as { cnt: number }).cnt;

  const weekHighCount = (db.prepare(`
    SELECT COUNT(*) as cnt FROM articles
    WHERE threat_level = 'high' AND collected_at >= DATE('now', '-7 days')
  `).get() as { cnt: number }).cnt;

  const activeCategories = db.prepare(`
    SELECT DISTINCT category FROM articles
    WHERE category IS NOT NULL AND collected_at >= DATE('now', '-7 days')
  `).all() as { category: string }[];

  return {
    threatDistribution,
    recentHighThreats,
    categoryTrend,
    todayCount,
    weekHighCount,
    activeCategories: activeCategories.map(c => c.category),
  };
}

export default getDb;
