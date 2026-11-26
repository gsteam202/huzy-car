export interface NaverSearchItem {
  title: string;
  link: string;
  description: string;
  sourceName: string;
  date: string;
}

function stripHtml(text: string): string {
  return (text || '')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

const cache = new Map<string, { ts: number; items: NaverSearchItem[] }>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
let circuitUntil = 0;

export async function searchNaverCarContent(
  endpoint: 'blog' | 'news' | 'cafearticle',
  query: string,
  display = 4
): Promise<NaverSearchItem[]> {
  const key = `${endpoint}::${query}::${display}`.toLowerCase();
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && now - hit.ts < CACHE_TTL_MS) return hit.items;
  if (now < circuitUntil) return [];

  const clientId = process.env.NAVER_SEARCH_CLIENT_ID;
  const clientSecret = process.env.NAVER_SEARCH_CLIENT_SECRET;
  if (!clientId || !clientSecret) return [];

  try {
    const url = `https://naverapihub.apigw.ntruss.com/search/v1/${endpoint}?query=${encodeURIComponent(query)}&display=${display}&sort=sim&format=json`;
    const res = await fetch(url, {
      headers: {
        'X-NCP-APIGW-API-KEY-ID': clientId,
        'X-NCP-APIGW-API-KEY': clientSecret,
      },
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) {
      if ([401, 403, 429].includes(res.status) || res.status >= 500) {
        circuitUntil = now + 15 * 60 * 1000;
      }
      return [];
    }

    const data = await res.json();
    const items: NaverSearchItem[] = (data.items || []).map((it: any) => ({
      title: stripHtml(it.title),
      link: it.link || it.originallink,
      description: stripHtml(it.description),
      sourceName: stripHtml(it.bloggername || it.cafename || (endpoint === 'news' ? '네이버 뉴스' : endpoint === 'cafearticle' ? '네이버 카페' : '네이버 블로그')),
      date: it.postdate || it.pubDate || '',
    }));

    if (cache.size > 2000) {
      const oldest = cache.keys().next().value;
      if (oldest) cache.delete(oldest);
    }
    if (items.length > 0) cache.set(key, { ts: now, items });
    return items;
  } catch {
    return [];
  }
}
