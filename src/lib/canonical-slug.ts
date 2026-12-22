/**
 * Canonical vehicle model slug registry.
 * Maps legacy / provider-ingested duplicate slugs to their single canonical slug
 * so detail routes emit permanent redirects (308) and sitemaps / brand hubs never
 * publish duplicate self-canonical URLs.
 */
export const LEGACY_MODEL_SLUG_REDIRECTS: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = {
  hyundai: {
    "ioniq-5": "ioniq5",
  },
};

export function getCanonicalModelSlug(
  brandSlug: string,
  modelSlug: string,
): string {
  const brandAliases = LEGACY_MODEL_SLUG_REDIRECTS[brandSlug.toLowerCase()];
  if (!brandAliases) return modelSlug;
  return brandAliases[modelSlug.toLowerCase()] ?? modelSlug;
}

export function isLegacyAliasModelSlug(
  brandSlug: string,
  modelSlug: string,
): boolean {
  return getCanonicalModelSlug(brandSlug, modelSlug) !== modelSlug;
}

export function dedupeCanonicalModels<
  T extends { slug: string; brand?: { slug: string } },
>(models: readonly T[], fallbackBrandSlug?: string): T[] {
  return models.filter((m) => {
    const brandSlug = m.brand?.slug ?? fallbackBrandSlug;
    if (!brandSlug) return true;
    return !isLegacyAliasModelSlug(brandSlug, m.slug);
  });
}
