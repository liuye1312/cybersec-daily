import { v4 as uuidv4 } from 'uuid';
import { fetchRssFeed, RssItem } from './rss';
import { analyzeArticle } from './ai';
import {
  getEnabledRssSources,
  insertArticle,
  updateArticleAnalysis,
  createCollectionLog,
  updateCollectionLog,
} from './db';

let isCollecting = false;

export async function runCollection(): Promise<{ success: boolean; count: number; error?: string }> {
  if (isCollecting) {
    return { success: false, count: 0, error: 'Collection already in progress' };
  }

  isCollecting = true;
  const logId = uuidv4();
  const startedAt = new Date().toISOString();
  createCollectionLog(logId, startedAt);

  let totalCollected = 0;
  const errors: string[] = [];

  try {
    const sources = getEnabledRssSources();
    console.log(`[Collector] Starting collection from ${sources.length} sources...`);

    for (const source of sources) {
      try {
        console.log(`[Collector] Fetching: ${source.name} (${source.url})`);
        const items: RssItem[] = await fetchRssFeed(source.url, source.name);
        console.log(`[Collector] Got ${items.length} items from ${source.name}`);

        for (const item of items) {
          const articleId = uuidv4();
          const inserted = insertArticle({
            id: articleId,
            title: item.title,
            content: item.content,
            summary: null,
            url: item.link,
            source_name: item.sourceName,
            source_url: item.sourceUrl,
            category: null,
            threat_level: null,
            tags: null,
            published_at: item.pubDate,
            ai_analyzed: 0,
          });

          if (inserted) {
            totalCollected++;

            // Run AI analysis
            try {
              const analysis = await analyzeArticle(item.title, item.content);
              if (analysis) {
                updateArticleAnalysis(
                  articleId,
                  analysis.summary,
                  analysis.category,
                  analysis.threatLevel,
                  analysis.tags
                );
              }
            } catch (aiError) {
              console.error(`[Collector] AI analysis failed for: ${item.title}`, aiError);
            }
          }
        }
      } catch (sourceError) {
        const msg = `Failed to process ${source.name}: ${sourceError}`;
        console.error(`[Collector] ${msg}`);
        errors.push(msg);
      }
    }

    const status = errors.length > 0 ? 'partial' : 'success';
    updateCollectionLog(logId, status, totalCollected, errors.length > 0 ? errors.join('\n') : undefined);
    console.log(`[Collector] Done. Collected ${totalCollected} articles.`);

    return { success: true, count: totalCollected };
  } catch (error) {
    const msg = String(error);
    updateCollectionLog(logId, 'failed', totalCollected, msg);
    return { success: false, count: totalCollected, error: msg };
  } finally {
    isCollecting = false;
  }
}

export function getCollectionStatus(): boolean {
  return isCollecting;
}
