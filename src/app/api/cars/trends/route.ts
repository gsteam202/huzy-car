import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

const DEFAULT_GROUPS = [
  { groupName: '아반떼', keywords: ['아반떼', '더 뉴 아반떼'] },
  { groupName: '쏘렌토', keywords: ['쏘렌토', '쏘렌토 하이브리드'] },
  { groupName: '그랜저', keywords: ['그랜저', '디 올 뉴 그랜저'] },
  { groupName: '카니발', keywords: ['카니발', '카니발 하이브리드'] },
  { groupName: '스포티지', keywords: ['스포티지', '스포티지 하이브리드'] },
];

export async function GET(req: NextRequest) {
  const q = new URL(req.url).searchParams.get('q')?.trim();
  const cacheKey = q ? `car:${q.toLowerCase().slice(0, 80)}` : 'car:default-top5';

  try {
    const cached = await prisma.$queryRawUnsafe<Array<{ trend_json: string }>>(
      'SELECT trend_json FROM car_trend_caches WHERE cache_key = ? AND expires_at > NOW() LIMIT 1',
      cacheKey
    );
    if (cached.length > 0) {
      return NextResponse.json({ ...JSON.parse(cached[0].trend_json), source: 'cache' });
    }
  } catch {}

  const cid = process.env.NAVER_SEARCH_CLIENT_ID;
  const csec = process.env.NAVER_SEARCH_CLIENT_SECRET;
  if (!cid || !csec) {
    return NextResponse.json({ results: [], source: 'disabled' });
  }

  const end = new Date();
  const start = new Date(end.getTime() - 56 * 24 * 60 * 60 * 1000);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const keywordGroups = q ? [{ groupName: q, keywords: [q] }] : DEFAULT_GROUPS;

  try {
    const res = await fetch('https://naverapihub.apigw.ntruss.com/search-trend/v1/search', {
      method: 'POST',
      headers: {
        'X-NCP-APIGW-API-KEY-ID': cid,
        'X-NCP-APIGW-API-KEY': csec,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        startDate: fmt(start),
        endDate: fmt(end),
        timeUnit: 'week',
        keywordGroups,
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      return NextResponse.json({ results: [], error: `HTTP ${res.status}` });
    }

    const data = await res.json();
    prisma.$executeRawUnsafe(
      `INSERT INTO car_trend_caches (id, cache_key, trend_json, fetched_at, expires_at)
       VALUES (UUID(), ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 24 HOUR))
       ON DUPLICATE KEY UPDATE trend_json = VALUES(trend_json), fetched_at = NOW(), expires_at = DATE_ADD(NOW(), INTERVAL 24 HOUR)`,
      cacheKey,
      JSON.stringify(data)
    ).catch(() => {});

    return NextResponse.json({ ...data, source: 'live' });
  } catch {
    return NextResponse.json({ results: [], source: 'error' });
  }
}
