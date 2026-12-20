import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatKoreanMoney } from "@/lib/finance";
import { carDisplayName } from "@/lib/metadata";
import { pickRelatedModels } from "@/lib/related-models";

interface Props {
  current: { id: string; brandId: string; vehicleType: string; minPrice: number; nameKo: string };
  kind: "new-cars" | "used-cars";
}

/** Same-brand models shoppers compare next, linked for the next page view. */
export async function RelatedModelsSection({ current, kind }: Props) {
  const candidates = await prisma.carModel.findMany({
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
  });
  const related = pickRelatedModels(candidates, current);
  if (related.length === 0) return null;

  return (
    <section className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4">
      <h2 className="text-lg font-black text-slate-900">
        {current.nameKo}와 함께 비교하는 같은 브랜드 모델
      </h2>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {related.map((m) => (
          <Link
            key={m.id}
            href={`/${kind}/${m.brand.slug}/${m.slug}`}
            className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 hover:border-blue-400 hover:bg-white transition-all block"
          >
            <div className="font-bold text-sm text-slate-900">
              {carDisplayName(m.brand.nameKo, m.nameKo)}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              {kind === "new-cars" ? "신차" : "중고 시세"} · {formatKoreanMoney(m.minPrice)}부터
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
