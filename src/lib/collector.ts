import { v4 as uuidv4 } from 'uuid';
import { fetchRssFeed, RssItem } from './rss';
import { analyzeArticle, translateToChinese } from './ai';
import {
  getEnabledRssSources,
  insertArticle,
  updateArticleAnalysis,
  createCollectionLog,
  updateCollectionLog,
  getUnanalyzedArticles,
  getSetting,
  updateSourceHealth,
  checkArticleKeywords,
} from './db';
import { findSimilarArticles } from './db-extend';
import { sendHighSeverityAlert } from './notify';

let isCollecting = false;
let collectionProgress = { current: 0, total: 0, aiSuccess: 0, aiFailed: 0, skipped: 0, errors: [] as string[] };

// Check if text contains Chinese characters
function containsChinese(text: string): boolean {
  return /[\u4e00-\u9fff\u3400-\u4dbf]/.test(text);
}

// Extract CVE IDs from text
function extractCveIds(text: string): string[] {
  const matches = text.match(/CVE-\d{4}-\d{4,}/gi);
  return matches ? [...new Set(matches.map(m => m.toUpperCase()))] : [];
}

export async function runCollection(): Promise<{ success: boolean; count: number; error?: string }> {
  if (isCollecting) {
    return { success: false, count: 0, error: 'Collection already in progress' };
  }

  isCollecting = true;
  collectionProgress = { current: 0, total: 0, aiSuccess: 0, aiFailed: 0, skipped: 0, errors: [] };
  const logId = uuidv4();
  const startedAt = new Date().toISOString();
  createCollectionLog(logId, startedAt);

  let totalCollected = 0;
  let skippedNonChinese = 0;
  const errors: string[] = [];

  // Check AI config
  const aiKey = getSetting('ai_api_key');
  const aiEndpoint = getSetting('ai_api_endpoint') || 'https://api.openai.com/v1';
  const aiModel = getSetting('ai_model') || 'gpt-4o-mini';
  const aiConfigured = !!aiKey;
  console.log(`[Collector] AI: configured=${aiConfigured}, endpoint=${aiEndpoint}, model=${aiModel}`);
  if (!aiConfigured) {
    const warn = 'AI API Key 未配置，文章将保存但不分类。请在系统设置中配置 API Key。';
    console.warn(`[Collector] ${warn}`);
    errors.push(warn);
  }

  try {
    const sources = getEnabledRssSources();
    console.log(`[Collector] Starting collection from ${sources.length} sources...`);

    // First pass: collect all items (Chinese only, translate international sources)
    const allItems: { item: RssItem; articleId: string }[] = [];

    for (const source of sources) {
      try {
        console.log(`[Collector] Fetching: ${source.name} (${source.url})`);
        const items: RssItem[] = await fetchRssFeed(source.url, source.name);
        console.log(`[Collector] Got ${items.length} items from ${source.name}`);

        // Record source health: success
        updateSourceHealth(source.id, { status: 'success' });

        for (const item of items) {
          let title = item.title;
          let content = item.content || '';

          // For international sources, translate to Chinese
          if (source.language === 'en') {
            if (!containsChinese(title)) {
              try {
                const translated = await translateToChinese(title, content);
                title = translated.title;
                content = translated.content;
              } catch (transError) {
                console.error(`[Collector] Translation failed for ${item.title}:`, transError);
              }
            }
          }

          // Filter: only keep articles with Chinese in title (after translation)
          if (!containsChinese(title)) {
            skippedNonChinese++;
            continue;
          }

          // Deduplication check: skip if very similar article exists
          const similar = findSimilarArticles(title, item.link);
          if (similar.length > 0) {
            collectionProgress.skipped++;
            console.log(`[Collector] Skipped duplicate: "${title.slice(0, 40)}" (similar to "${similar[0].title.slice(0, 40)}")`);
            continue;
          }

          const articleId = uuidv4();
          // Extract CVE IDs and check watch keywords
          const cveIds = extractCveIds(`${title} ${content}`);
          const matchedKeywords = checkArticleKeywords({
            id: articleId,
            title,
            content,
            summary: null,
            url: item.link,
            source_name: item.sourceName,
            source_url: item.sourceUrl,
            category: null,
            region: source.language === 'en' ? '国外' : null,
            threat_level: null,
            tags: null,
            published_at: item.pubDate,
            collected_at: new Date().toISOString(),
            ai_analyzed: 0,
            is_read: 0,
            is_starred: 0,
            cve_ids: null,
            matched_keywords: null,
            plain_explanation: null,
            affected_roles: null,
          });

          const inserted = insertArticle({
            id: articleId,
            title,
            content,
            summary: null,
            url: item.link,
            source_name: item.sourceName,
            source_url: item.sourceUrl,
            category: null,
            region: source.language === 'en' ? '国外' : null,
            threat_level: null,
            tags: null,
            published_at: item.pubDate,
            ai_analyzed: 0,
            is_read: 0,
            is_starred: 0,
            cve_ids: cveIds.length > 0 ? JSON.stringify(cveIds) : null,
            matched_keywords: matchedKeywords.length > 0 ? JSON.stringify(matchedKeywords) : null,
            plain_explanation: null,
            affected_roles: null,
          });

          if (inserted) {
            totalCollected++;
            allItems.push({ item: { ...item, title, content }, articleId });
          }
        }
      } catch (sourceError) {
        const msg = `抓取 ${source.name} 失败: ${sourceError}`;
        console.error(`[Collector] ${msg}`);
        errors.push(msg);
        updateSourceHealth(source.id, {
          status: 'error',
          error: sourceError instanceof Error ? sourceError.message : String(sourceError),
        });
      }
    }

    console.log(`[Collector] Collected ${totalCollected} Chinese articles, skipped ${skippedNonChinese} non-Chinese.`);
    collectionProgress.total = allItems.length;
    collectionProgress.skipped = skippedNonChinese;

    // Second pass: AI analysis
    if (allItems.length > 0 && aiConfigured) {
      console.log(`[Collector] Starting AI analysis for ${allItems.length} articles...`);

      for (const { item, articleId } of allItems) {
        collectionProgress.current++;
        try {
          const analysis = await analyzeArticle(item.title, item.content || '', item.sourceName);
          if (analysis && analysis.category !== '未分类') {
            // For translated articles, ensure region is international unless AI says otherwise
            const region = item.sourceName && sourceLanguageIsEnglish(item.sourceName) && analysis.region === '未知'
              ? '国外'
              : analysis.region;
            updateArticleAnalysis(
              articleId,
              analysis.summary,
              analysis.category,
              region,
              analysis.threatLevel,
              analysis.tags,
              analysis.plainExplanation,
              analysis.affectedRoles
            );
            collectionProgress.aiSuccess++;
            console.log(`[Collector] [${collectionProgress.current}/${collectionProgress.total}] ✓ ${region}·${analysis.category}: "${item.title.slice(0, 40)}" (${analysis.threatLevel})`);

            // Real-time alert for high severity threats
            if (analysis.threatLevel === 'high') {
              try {
                const alertResults = await sendHighSeverityAlert({
                  title: item.title,
                  url: item.link,
                  category: analysis.category,
                  threat_level: analysis.threatLevel,
                  source_name: item.sourceName,
                  cve_ids: JSON.stringify(extractCveIds(`${item.title} ${item.content || ''}`)),
                });
                if (alertResults.length > 0) {
                  console.log(`[Collector] ⚡ High-severity alert sent: ${alertResults.map(r => `${r.channel}:${r.success ? '✓' : '✗'}`).join(', ')}`);
                }
              } catch (alertErr) {
                console.error(`[Collector] Alert failed:`, alertErr);
              }
            }
          } else {
            collectionProgress.aiFailed++;
            console.warn(`[Collector] [${collectionProgress.current}/${collectionProgress.total}] ✗ AI未返回分类: "${item.title.slice(0, 40)}"`);
          }
        } catch (aiError) {
          collectionProgress.aiFailed++;
          const msg = `AI分析 "${item.title.slice(0, 30)}" 失败: ${aiError}`;
          console.error(`[Collector] ${msg}`);
          collectionProgress.errors.push(msg);
        }
      }
    } else if (allItems.length > 0 && !aiConfigured) {
      console.log(`[Collector] Skipping AI analysis (API Key not configured)`);
    }

    const summary = [
      `收集 ${totalCollected} 篇中文文章`,
      `跳过 ${skippedNonChinese} 篇非中文`,
      aiConfigured
        ? `AI分类: ${collectionProgress.aiSuccess} 成功, ${collectionProgress.aiFailed} 失败`
        : 'AI未配置，跳过分类',
    ].join('，');

    const status = errors.length > 0 ? 'partial' : 'success';
    const allErrors = [...errors, ...collectionProgress.errors];
    updateCollectionLog(logId, status, totalCollected, summary + (allErrors.length > 0 ? '\n' + allErrors.join('\n') : undefined));
    console.log(`[Collector] Done. ${summary}`);

    return { success: true, count: totalCollected };
  } catch (error) {
    const msg = String(error);
    updateCollectionLog(logId, 'failed', totalCollected, msg);
    return { success: false, count: totalCollected, error: msg };
  } finally {
    isCollecting = false;
  }
}

// Helper to check if a source is one of the English sources (used for region fallback)
function sourceLanguageIsEnglish(sourceName: string): boolean {
  const englishSources = ['The Hacker News', 'BleepingComputer', 'SecurityWeek', 'Dark Reading', 'SANS ISC', 'CISA Alerts', 'NVD'];
  return englishSources.some(name => sourceName.includes(name));
}

// Re-analyze all unclassified articles
export async function reanalyzeAll(): Promise<{ analyzed: number; success: number; failed: number }> {
  if (isCollecting) {
    return { analyzed: 0, success: 0, failed: 0 };
  }

  isCollecting = true;
  let success = 0;
  let failed = 0;

  try {
    const unanalyzed = getUnanalyzedArticles();
    console.log(`[Reanalyze] Found ${unanalyzed.length} unanalyzed articles`);

    for (const article of unanalyzed) {
      try {
        const analysis = await analyzeArticle(article.title, article.content || '', article.source_name || undefined);
        if (analysis && analysis.category !== '未分类') {
          updateArticleAnalysis(
            article.id,
            analysis.summary,
            analysis.category,
            analysis.region,
            analysis.threatLevel,
            analysis.tags
          );
          success++;
          console.log(`[Reanalyze] ✓ ${analysis.region}·${analysis.category}: "${article.title.slice(0, 40)}"`);
        } else {
          failed++;
        }
      } catch {
        failed++;
      }
      await new Promise(resolve => setTimeout(resolve, 300));
    }

    console.log(`[Reanalyze] Done. ${success} success, ${failed} failed`);
    return { analyzed: unanalyzed.length, success, failed };
  } finally {
    isCollecting = false;
  }
}

export function getCollectionStatus(): boolean {
  return isCollecting;
}

export function getCollectionProgress() {
  return collectionProgress;
}
