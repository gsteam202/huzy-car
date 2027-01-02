import { getCanonicalModelSlug } from "./canonical-slug";

export const DEFAULT_RSS_LAST_BUILD_DATE = new Date("2026-01-01T00:00:00.000Z");

export interface RssCarModelInput {
  slug: string;
  nameKo: string;
  updatedAt?: Date | string | null;
  brand: {
    slug: string;
    nameKo: string;
  };
}

export interface RssPostInput {
  id: string;
  title: string;
  content: string;
  createdAt?: Date | string | null;
  board: {
    name: string;
  };
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function resolveRssDate(value?: Date | string | null): Date {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return DEFAULT_RSS_LAST_BUILD_DATE;
}

export function stripFeedText(value: string, maxLength = 200): string {
  const cleaned = value
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/[`*_~>#]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length > maxLength ? `${cleaned.slice(0, maxLength - 1).trimEnd()}…` : cleaned;
}

export function buildCarRssXml({
  base = "https://car.huzy.net",
  models,
  posts,
}: {
  base?: string;
  models: RssCarModelInput[];
  posts: RssPostInput[];
}): string {
  const normalizedBase = base.replace(/\/+$/, "");

  const canonicalModelsByKey = new Map<
    string,
    { model: RssCarModelInput; canonicalSlug: string; date: Date; isExactCanonical: boolean }
  >();
  for (const m of models) {
    const canonicalSlug = getCanonicalModelSlug(m.brand.slug, m.slug);
    const key = `${m.brand.slug.toLowerCase()}/${canonicalSlug.toLowerCase()}`;
    const date = resolveRssDate(m.updatedAt);
    const isExactCanonical = m.slug === canonicalSlug;
    const prev = canonicalModelsByKey.get(key);
    if (
      !prev ||
      (!prev.isExactCanonical && isExactCanonical) ||
      (prev.isExactCanonical === isExactCanonical && date.getTime() > prev.date.getTime())
    ) {
      canonicalModelsByKey.set(key, { model: m, canonicalSlug, date, isExactCanonical });
    }
  }

  const entries = [
    ...Array.from(canonicalModelsByKey.values()).map(({ model: m, canonicalSlug, date }) => {
      const url = `${normalizedBase}/new-cars/${encodeURIComponent(m.brand.slug)}/${encodeURIComponent(canonicalSlug)}`;
      return {
        url,
        title: `[${m.brand.nameKo}] ${m.nameKo} 신차 가격표 및 상세 사양`,
        desc: `${m.brand.nameKo} ${m.nameKo}의 공식 출고가, 트림별 옵션 가격, 복합 연비 및 월 예상 할부금 비교 정보입니다.`,
        category: m.brand.nameKo,
        date,
      };
    }),
    ...posts.map((p) => {
      const url = `${normalizedBase}/community/${encodeURIComponent(p.id)}`;
      const date = resolveRssDate(p.createdAt);
      return {
        url,
        title: `[${p.board.name}] ${p.title}`,
        desc: stripFeedText(p.content, 200),
        category: p.board.name,
        date,
      };
    }),
  ].sort((a, b) => b.date.getTime() - a.date.getTime() || a.url.localeCompare(b.url));

  const lastBuildDate = entries.length > 0 ? entries[0].date : DEFAULT_RSS_LAST_BUILD_DATE;

  const itemsXml = entries
    .map(
      (item) => `<item>
    <title>${escapeXml(item.title)}</title>
    <link>${escapeXml(item.url)}</link>
    <guid isPermaLink="true">${escapeXml(item.url)}</guid>
    <description>${escapeXml(item.desc)}</description>
    <category>${escapeXml(item.category)}</category>
    <pubDate>${item.date.toUTCString()}</pubDate>
  </item>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>CAR HUZY | 대한민국 신차·중고차 가격 비교 &amp; 견적 RSS</title>
    <link>${escapeXml(normalizedBase)}</link>
    <atom:link href="${escapeXml(normalizedBase)}/rss.xml" rel="self" type="application/rss+xml" />
    <description>국산 및 수입 신차 공식 가격표, 트림별 옵션 시세 및 자동차 커뮤니티 최신 업데이트 RSS 피드</description>
    <language>ko-KR</language>
    <lastBuildDate>${lastBuildDate.toUTCString()}</lastBuildDate>
    ${itemsXml}
  </channel>
</rss>`;
}
