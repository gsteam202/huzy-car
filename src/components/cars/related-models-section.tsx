import Link from "next/link";
import type { VehicleType } from "@prisma/client";
import { dedupeCanonicalModels } from "@/lib/canonical-slug";
import { prisma } from "@/lib/db";
import { formatKoreanMoney } from "@/lib/finance";
import { carDisplayName } from "@/lib/metadata";
import { pickCompetitorModels, pickRelatedModels } from "@/lib/related-models";

interface Props {
  current: {
    id: string;
    slug?: string;
    brandId: string;
    brandSlug?: string;
    vehicleType: string;
    minPrice: number;
    nameKo: string;
  };
  kind: "new-cars" | "used-cars";
}

/** Same-brand and same-segment competitor models shoppers compare next. */
export async function RelatedModelsSection({ current, kind }: Props) {
  const [sameBrandCandidates, segmentCandidates] = await Promise.all([
    prisma.carModel.findMany({
      where: { brandId: current.brandId, isDiscontinued: false },
      select: {
        id: true,
        slug: true,
        nameKo: true,
        vehicleType: true,
        minPrice: true,
        maxPrice: true,
        brand: { select: { slug: true, nameKo: true } },
      },
    }),
    prisma.carModel.findMany({
      where: {
        brandId: { not: current.brandId },
        vehicleType: current.vehicleType as VehicleType,
        isDiscontinued: false,
      },
      select: {
        id: true,
        slug: true,
        nameKo: true,
        vehicleType: true,
        minPrice: true,
        maxPrice: true,
        brand: { select: { slug: true, nameKo: true } },
      },
      take: 24,
    }),
  ]);

  const competitors = pickCompetitorModels(
    dedupeCanonicalModels(segmentCandidates),
    {
      id: current.id,
      brandSlug: current.brandSlug,
      vehicleType: current.vehicleType,
      minPrice: current.minPrice,
    },
    3
  );
  const related = pickRelatedModels(
    dedupeCanonicalModels(sameBrandCandidates, current.brandSlug),
    current
  );

  if (competitors.length === 0 && related.length === 0) return null;

  const compareBaseSlug = current.slug || current.id;

  return (
    <section
      aria-label={`${current.nameKo} 경쟁 모델 및 같은 브랜드 모델 추천`}
      className="bg-white p-5 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6"
    >
      {competitors.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-black text-slate-900">
              {current.nameKo} 동급 경쟁 모델
            </h2>
            <Link
              href={`/compare?car1=${encodeURIComponent(compareBaseSlug)}`}
              className="inline-flex min-h-[44px] items-center px-3 text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              직접 비교하기 →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {competitors.map((m) => (
              <div
                key={m.id}
                className="min-w-0 p-4 rounded-2xl border border-slate-200 bg-slate-50/70 hover:border-blue-400 hover:bg-white transition-all flex flex-col justify-between gap-3"
              >
                <Link
                  href={`/${kind}/${m.brand.slug}/${m.slug}`}
                  className="min-h-[44px] flex flex-col justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <div className="font-bold text-sm text-slate-900 truncate">
                    {carDisplayName(m.brand.nameKo, m.nameKo)}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {kind === "new-cars" ? "신차" : "중고 시세"} · {formatKoreanMoney(m.minPrice)}부터
                  </div>
                </Link>
                <Link
                  href={`/compare?car1=${encodeURIComponent(compareBaseSlug)}&car2=${encodeURIComponent(m.slug)}`}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-white border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:border-blue-400 hover:text-blue-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  {current.nameKo} vs {m.nameKo} 비교
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {related.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-black text-slate-900">
            {current.nameKo}와 함께 비교하는 같은 브랜드 모델
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {related.map((m) => (
              <Link
                key={m.id}
                href={`/${kind}/${m.brand.slug}/${m.slug}`}
                className="min-w-0 min-h-[44px] p-4 rounded-2xl border border-slate-200 bg-slate-50/70 hover:border-blue-400 hover:bg-white transition-all flex flex-col justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <div className="font-bold text-sm text-slate-900 truncate">
                  {carDisplayName(m.brand.nameKo, m.nameKo)}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {kind === "new-cars" ? "신차" : "중고 시세"} · {formatKoreanMoney(m.minPrice)}부터
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
