import Parser from 'rss-parser';

const parser = new Parser({
  timeout: 15000,
  headers: {
    'User-Agent': 'CyberSecDaily/1.0',
  },
});

export interface RssItem {
  title: string;
  link: string;
  content: string;
  pubDate: string | null;
  sourceName: string;
  sourceUrl: string;
}

export async function fetchRssFeed(feedUrl: string, sourceName: string, hoursBack = 24): Promise<RssItem[]> {
  try {
    const feed = await parser.parseURL(feedUrl);
    const cutoff = new Date(Date.now() - hoursBack * 60 * 60 * 1000);

    return (feed.items || [])
      .filter(item => {
        if (!item.pubDate) return true; // include if no date
        const pubDate = new Date(item.pubDate);
        return pubDate >= cutoff;
      })
      .map(item => ({
        title: item.title || 'Untitled',
        link: item.link || '',
        content: item.contentSnippet || item.content || item.content?.replace(/<[^>]*>/g, '') || '',
        pubDate: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
        sourceName,
        sourceUrl: feedUrl,
      }))
      .filter(item => item.link); // must have link
  } catch (error) {
    console.error(`[RSS] Failed to fetch ${feedUrl}:`, error);
    return [];
  }
}
