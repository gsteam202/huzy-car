import { prisma } from "@/lib/db";
import { buildCarRssXml } from "@/lib/rss";

export const dynamic = "force-dynamic";

export async function GET() {
  const base = "https://car.huzy.net";
  try {
    const [models, posts] = await Promise.all([
      prisma.carModel.findMany({
        take: 30,
        orderBy: { updatedAt: "desc" },
        include: { brand: true },
      }),
      prisma.post.findMany({
        take: 20,
        orderBy: { createdAt: "desc" },
        include: { board: true },
      }),
    ]);

    const xml = buildCarRssXml({ base, models, posts });

    return new Response(xml, {
      headers: {
        "Content-Type": "application/rss+xml; charset=utf-8",
        "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
      },
    });
  } catch {
    return new Response("Error generating RSS", { status: 500 });
  }
}
