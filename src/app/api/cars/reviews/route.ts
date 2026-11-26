import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { searchNaverCarContent } from '@/lib/naver-search';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const q = new URL(req.url).searchParams.get('q')?.trim() || '';
  if (!q || q.length > 80) {
    return NextResponse.json({ blogs: [], cafes: [], news: [] });
  }

  const queryKey = q.toLowerCase();
  try {
    const rows = await prisma.$queryRawUnsafe<Array<{ blogs_json: string; news_json: string }>>(
      'SELECT blogs_json, news_json FROM car_naver_caches WHERE query_key = ? AND expires_at > NOW() LIMIT 1',
      queryKey
    );
    if (rows.length > 0) {
      const parsedBlogs = JSON.parse(rows[0].blogs_json);
      return NextResponse.json({
        blogs: parsedBlogs,
        news: JSON.parse(rows[0].news_json),
        source: 'cache',
      });
    }
  } catch {}

  const [blogs, cafes, news] = await Promise.all([
    searchNaverCarContent('blog', `${q} 시승기 후기`, 2),
    searchNaverCarContent('cafearticle', `${q} 오너 후기`, 2),
    searchNaverCarContent('news', q, 3),
  ]);
  const mergedBlogs = [...blogs.map((b) => ({ ...b, sourceName: `[블로그] ${b.sourceName}` })), ...cafes.map((c) => ({ ...c, sourceName: `[카페] ${c.sourceName}` }))];

  if (mergedBlogs.length > 0 || news.length > 0) {
    prisma.$executeRawUnsafe(
      `INSERT INTO car_naver_caches (id, query_key, blogs_json, news_json, fetched_at, expires_at)
       VALUES (UUID(), ?, ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 7 DAY))
       ON DUPLICATE KEY UPDATE blogs_json = VALUES(blogs_json), news_json = VALUES(news_json), fetched_at = NOW(), expires_at = DATE_ADD(NOW(), INTERVAL 7 DAY)`,
      queryKey,
      JSON.stringify(mergedBlogs),
      JSON.stringify(news)
    ).catch(() => {});
  }

  return NextResponse.json({ blogs: mergedBlogs, news, source: 'live' });
}
