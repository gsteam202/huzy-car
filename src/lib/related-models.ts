export interface RelatedModelCandidate {
  id: string;
  slug: string;
  nameKo: string;
  vehicleType: string;
  minPrice: number;
  maxPrice: number;
  brand: { slug: string; nameKo: string };
}

/**
 * Pick models a shopper is likely to compare next: same vehicle type first,
 * then closest starting price. The current model is always excluded.
 */
export function pickRelatedModels<T extends RelatedModelCandidate>(
  candidates: T[],
  current: { id: string; vehicleType: string; minPrice: number },
  limit = 6
): T[] {
  return candidates
    .filter((candidate) => candidate.id !== current.id && candidate.minPrice > 0)
    .sort((a, b) => {
      const typeRank = (m: T) => (m.vehicleType === current.vehicleType ? 0 : 1);
      if (typeRank(a) !== typeRank(b)) return typeRank(a) - typeRank(b);
      return Math.abs(a.minPrice - current.minPrice) - Math.abs(b.minPrice - current.minPrice);
    })
    .slice(0, limit);
}

/**
 * Pick cross-brand competitor models in the same vehicle segment, sorted by
 * closest starting price to the current model.
 */
export function pickCompetitorModels<T extends RelatedModelCandidate>(
  candidates: T[],
  current: { id: string; brandSlug?: string; vehicleType: string; minPrice: number },
  limit = 3
): T[] {
  return candidates
    .filter(
      (candidate) =>
        candidate.id !== current.id &&
        candidate.minPrice > 0 &&
        candidate.vehicleType === current.vehicleType &&
        (!current.brandSlug || candidate.brand.slug !== current.brandSlug)
    )
    .sort(
      (a, b) =>
        Math.abs(a.minPrice - current.minPrice) - Math.abs(b.minPrice - current.minPrice)
    )
    .slice(0, limit);
}
