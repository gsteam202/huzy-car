import { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { CAR_GUIDES } from "@/lib/car-guides";
import { dedupeCanonicalModels } from "@/lib/canonical-slug";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://car.huzy.net";
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/calculator`, lastModified: now, changeFrequency: "weekly", priority: 0.95 },
    { url: `${baseUrl}/new-cars`, lastModified: now, changeFrequency: "daily", priority: 0.95 },
    { url: `${baseUrl}/used-cars`, lastModified: now, changeFrequency: "daily", priority: 0.95 },
    { url: `${baseUrl}/calculator/budget`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/calculator/tax`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/calculator/installment`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${baseUrl}/guide`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    ...CAR_GUIDES.map((g) => ({
      url: `${baseUrl}/guide/${g.slug}`,
      lastModified: new Date(g.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: `${baseUrl}/compare`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${baseUrl}/lookup`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${baseUrl}/community`, lastModified: now, changeFrequency: "hourly", priority: 0.8 },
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

    const brandNewRoutes: MetadataRoute.Sitemap = brands.map((b) => ({
      url: `${baseUrl}/new-cars/${b.slug}`,
      lastModified: b.updatedAt || now,
      changeFrequency: "weekly",
      priority: 0.9,
    }));

    const brandUsedRoutes: MetadataRoute.Sitemap = brands.map((b) => ({
      url: `${baseUrl}/used-cars/${b.slug}`,
      lastModified: b.updatedAt || now,
      changeFrequency: "daily",
      priority: 0.9,
    }));

    const canonicalModels = dedupeCanonicalModels(models);

    const modelNewRoutes: MetadataRoute.Sitemap = canonicalModels.map((m) => ({
      url: `${baseUrl}/new-cars/${m.brand.slug}/${m.slug}`,
      lastModified: m.updatedAt || now,
      changeFrequency: "weekly",
      priority: 0.9,
    }));

    const modelUsedRoutes: MetadataRoute.Sitemap = canonicalModels.map((m) => ({
      url: `${baseUrl}/used-cars/${m.brand.slug}/${m.slug}`,
      lastModified: m.updatedAt || now,
      changeFrequency: "daily",
      priority: 0.9,
    }));

    const postRoutes: MetadataRoute.Sitemap = recentPosts.map((p) => ({
      url: `${baseUrl}/community/${p.id}`,
      lastModified: p.updatedAt || now,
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
    return staticRoutes;
  }
}
