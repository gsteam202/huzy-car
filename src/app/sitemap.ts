import { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { CAR_GUIDES } from "@/lib/car-guides";
import { dedupeCanonicalModels } from "@/lib/canonical-slug";

export const dynamic = "force-dynamic";

export const STATIC_SITEMAP_LAST_MODIFIED = new Date("2026-12-23T00:00:00.000Z");

function latestDate(
  dates: Array<Date | string | null | undefined>,
  fallback: Date = STATIC_SITEMAP_LAST_MODIFIED,
): Date {
  let maxTime = Number.NEGATIVE_INFINITY;
  for (const value of dates) {
    if (!value) continue;
    const d = value instanceof Date ? value : new Date(value);
    const time = d.getTime();
    if (!Number.isNaN(time) && time > maxTime) {
      maxTime = time;
    }
  }
  return Number.isFinite(maxTime) ? new Date(maxTime) : fallback;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://car.huzy.net";
  const latestGuideDate = latestDate(CAR_GUIDES.map((g) => g.updatedAt));

  const buildStaticRoutes = (dates?: {
    home?: Date;
    catalog?: Date;
    community?: Date;
  }): MetadataRoute.Sitemap => [
    { url: `${baseUrl}`, lastModified: dates?.home ?? STATIC_SITEMAP_LAST_MODIFIED, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/calculator`, lastModified: STATIC_SITEMAP_LAST_MODIFIED, changeFrequency: "weekly", priority: 0.95 },
    { url: `${baseUrl}/new-cars`, lastModified: dates?.catalog ?? STATIC_SITEMAP_LAST_MODIFIED, changeFrequency: "daily", priority: 0.95 },
    { url: `${baseUrl}/used-cars`, lastModified: dates?.catalog ?? STATIC_SITEMAP_LAST_MODIFIED, changeFrequency: "daily", priority: 0.95 },
    { url: `${baseUrl}/calculator/budget`, lastModified: STATIC_SITEMAP_LAST_MODIFIED, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/calculator/tax`, lastModified: STATIC_SITEMAP_LAST_MODIFIED, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/calculator/installment`, lastModified: STATIC_SITEMAP_LAST_MODIFIED, changeFrequency: "weekly", priority: 0.85 },
    { url: `${baseUrl}/guide`, lastModified: latestGuideDate, changeFrequency: "weekly", priority: 0.85 },
    ...CAR_GUIDES.map((g) => ({
      url: `${baseUrl}/guide/${g.slug}`,
      lastModified: new Date(g.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: `${baseUrl}/compare`, lastModified: STATIC_SITEMAP_LAST_MODIFIED, changeFrequency: "weekly", priority: 0.85 },
    { url: `${baseUrl}/lookup`, lastModified: STATIC_SITEMAP_LAST_MODIFIED, changeFrequency: "weekly", priority: 0.85 },
    { url: `${baseUrl}/community`, lastModified: dates?.community ?? STATIC_SITEMAP_LAST_MODIFIED, changeFrequency: "hourly", priority: 0.8 },
  ];

  try {
    const [models, recentPosts] = await Promise.all([
      prisma.carModel.findMany({
        select: {
          slug: true,
          updatedAt: true,
          brand: { select: { slug: true } },
        },
      }),
      prisma.post.findMany({
        take: 50,
        orderBy: { createdAt: "desc" },
        select: { id: true, updatedAt: true },
      }),
    ]);

    const brands = await prisma.carBrand.findMany({
      where: { isActive: true },
      select: { slug: true, updatedAt: true },
    });

    const latestCatalogDate = latestDate([
      ...models.map((m) => m.updatedAt),
      ...brands.map((b) => b.updatedAt),
    ]);
    const latestCommunityDate = latestDate(recentPosts.map((p) => p.updatedAt));
    const latestHomeDate = latestDate([
      latestCatalogDate,
      latestGuideDate,
      latestCommunityDate,
      STATIC_SITEMAP_LAST_MODIFIED,
    ]);

    const staticRoutes = buildStaticRoutes({
      home: latestHomeDate,
      catalog: latestCatalogDate,
      community: latestCommunityDate,
    });

    const brandNewRoutes: MetadataRoute.Sitemap = brands.map((b) => ({
      url: `${baseUrl}/new-cars/${b.slug}`,
      lastModified: b.updatedAt || STATIC_SITEMAP_LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.9,
    }));

    const brandUsedRoutes: MetadataRoute.Sitemap = brands.map((b) => ({
      url: `${baseUrl}/used-cars/${b.slug}`,
      lastModified: b.updatedAt || STATIC_SITEMAP_LAST_MODIFIED,
      changeFrequency: "daily",
      priority: 0.9,
    }));

    const canonicalModels = dedupeCanonicalModels(models);

    const modelNewRoutes: MetadataRoute.Sitemap = canonicalModels.map((m) => ({
      url: `${baseUrl}/new-cars/${m.brand.slug}/${m.slug}`,
      lastModified: m.updatedAt || STATIC_SITEMAP_LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.9,
    }));

    const modelUsedRoutes: MetadataRoute.Sitemap = canonicalModels.map((m) => ({
      url: `${baseUrl}/used-cars/${m.brand.slug}/${m.slug}`,
      lastModified: m.updatedAt || STATIC_SITEMAP_LAST_MODIFIED,
      changeFrequency: "daily",
      priority: 0.9,
    }));

    const postRoutes: MetadataRoute.Sitemap = recentPosts.map((p) => ({
      url: `${baseUrl}/community/${p.id}`,
      lastModified: p.updatedAt || STATIC_SITEMAP_LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

    return [
      ...staticRoutes,
      ...brandNewRoutes,
      ...brandUsedRoutes,
      ...modelNewRoutes,
      ...modelUsedRoutes,
      ...postRoutes,
    ];
  } catch (e) {
    console.error("Failed to generate dynamic sitemap routes:", e);
    return buildStaticRoutes();
  }
}
