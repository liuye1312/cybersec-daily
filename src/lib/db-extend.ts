import getDb, { Article } from './db';

// ============ Security Events (Hot Event Aggregation) ============

export interface SecurityEvent {
  id: string;
  title: string;
  summary: string | null;
  severity: string | null;
  first_seen_at: string;
  last_updated_at: string;
  article_count: number;
  status: string;
}

export function initEventsTable() {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS security_events (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      summary TEXT,
      severity TEXT DEFAULT 'medium',
      first_seen_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      article_count INTEGER DEFAULT 1,
      status TEXT DEFAULT 'active'
    );
    CREATE TABLE IF NOT EXISTS event_articles (
      event_id TEXT NOT NULL,
      article_id TEXT NOT NULL,
      PRIMARY KEY (event_id, article_id),
      FOREIGN KEY (event_id) REFERENCES security_events(id) ON DELETE CASCADE,
      FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE
    );
  `);
}

export function getSecurityEvents(limit = 20): SecurityEvent[] {
  const db = getDb();
  initEventsTable();
  return db.prepare(`
    SELECT se.*, COUNT(ea.article_id) as article_count
    FROM security_events se
    LEFT JOIN event_articles ea ON se.id = ea.event_id
    GROUP BY se.id
    ORDER BY se.last_updated_at DESC
    LIMIT ?
  `).all(limit) as SecurityEvent[];
}

export function getEventArticles(eventId: string): Article[] {
  const db = getDb();
  initEventsTable();
  return db.prepare(`
    SELECT a.* FROM articles a
    JOIN event_articles ea ON a.id = ea.article_id
    WHERE ea.event_id = ?
    ORDER BY a.published_at DESC
  `).all(eventId) as Article[];
}

export function createSecurityEvent(id: string, title: string, summary: string, severity: string, articleIds: string[]): SecurityEvent {
  const db = getDb();
  initEventsTable();
  const now = new Date().toISOString();
  db.prepare(`
    INSERT OR REPLACE INTO security_events (id, title, summary, severity, first_seen_at, last_updated_at, article_count, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'active')
  `).run(id, title, summary, severity, now, now, articleIds.length);
  const insertLink = db.prepare('INSERT OR IGNORE INTO event_articles (event_id, article_id) VALUES (?, ?)');
  for (const aid of articleIds) {
    insertLink.run(id, aid);
  }
  return { id, title, summary, severity, first_seen_at: now, last_updated_at: now, article_count: articleIds.length, status: 'active' };
}

// ============ Calendar Data ============

export function getCalendarData(year: number, month: number): { date: string; count: number; high_count: number }[] {
  const db = getDb();
  const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
  const endMonth = month === 12 ? 1 : month + 1;
  const endYear = month === 12 ? year + 1 : year;
  const endDate = `${endYear}-${String(endMonth).padStart(2, '0')}-01`;
  return db.prepare(`
    SELECT DATE(published_at) as date, COUNT(*) as count,
      SUM(CASE WHEN threat_level = 'high' THEN 1 ELSE 0 END) as high_count
    FROM articles
    WHERE published_at >= ? AND published_at < ?
    GROUP BY DATE(published_at)
    ORDER BY date
  `).all(startDate, endDate) as { date: string; count: number; high_count: number }[];
}

// ============ Article Deduplication ============

export function findSimilarArticles(title: string, excludeUrl: string): Article[] {
  const db = getDb();
  const words = title.replace(/[\s\-\|\[\]()（）【】：:，。、]/g, ' ').split(' ').filter(w => w.length > 2);
  if (words.length === 0) return [];
  const candidates = db.prepare(`
    SELECT * FROM articles WHERE url != ? AND published_at > datetime('now', '-7 days')
    ORDER BY published_at DESC LIMIT 100
  `).all(excludeUrl) as Article[];
  return candidates.filter(candidate => {
    const candidateWords = candidate.title.replace(/[\s\-\|\[\]()（）【】：:，。、]/g, ' ').split(' ').filter(w => w.length > 2);
    const overlap = words.filter(w => candidateWords.some(cw => cw.includes(w) || w.includes(cw)));
    return overlap.length / Math.max(words.length, 1) >= 0.6;
  });
}

// ============ Report Data ============

export function getArticlesByDateRange(startDate: string, endDate: string): Article[] {
  const db = getDb();
  return db.prepare(`
    SELECT * FROM articles
    WHERE published_at >= ? AND published_at < ?
    ORDER BY published_at DESC
  `).all(startDate, endDate) as Article[];
}

export function getStatsByDateRange(startDate: string, endDate: string) {
  const db = getDb();
  const total = (db.prepare(`SELECT COUNT(*) as cnt FROM articles WHERE published_at >= ? AND published_at < ?`).get(startDate, endDate) as { cnt: number }).cnt;
  const byCategory = db.prepare(`
    SELECT category, COUNT(*) as count FROM articles
    WHERE published_at >= ? AND published_at < ? AND category IS NOT NULL
    GROUP BY category ORDER BY count DESC
  `).all(startDate, endDate) as { category: string; count: number }[];
  const byThreat = db.prepare(`
    SELECT threat_level, COUNT(*) as count FROM articles
    WHERE published_at >= ? AND published_at < ? AND threat_level IS NOT NULL
    GROUP BY threat_level ORDER BY count DESC
  `).all(startDate, endDate) as { threat_level: string; count: number }[];
  const topArticles = db.prepare(`
    SELECT * FROM articles
    WHERE published_at >= ? AND published_at < ? AND threat_level = 'high'
    ORDER BY published_at DESC LIMIT 10
  `).all(startDate, endDate) as Article[];
  return { total, byCategory, byThreat, topArticles };
}
