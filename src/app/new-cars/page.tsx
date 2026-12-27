import { Fragment } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { dedupeCanonicalModels } from "@/lib/canonical-slug";
import { formatKoreanMoney } from "@/lib/finance";
import { Car, Fuel, Zap, Leaf, Filter, ChevronRight } from "lucide-react";
import AdBanner from "@/components/ads/ad-banner";
import { CarImage } from "@/components/cars/car-image";
import { DEFAULT_OG_IMAGE } from "@/lib/metadata";
import {
  buildBreadcrumbListJsonLd,
  buildCollectionPageJsonLd,
  buildItemListJsonLd,
} from "@/lib/seo-jsonld";

export const revalidate = 60;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  const hasQueryParams = Object.keys(params ?? {}).length > 0;
  return {
    title: "2026 대한민국 신차 가격표 · 브랜드별 트림 및 최저가 비교 | CAR HUZY",
    description:
      "현대, 기아, 제네시스, 르노, KGM, 테슬라, BMW, 벤츠 등 국내외 신차 공식 가격표, 트림별 가격과 예상 할부 월 납입금을 비교하세요.",
    alternates: {
      canonical: "https://car.huzy.net/new-cars",
    },
    robots: hasQueryParams
      ? { index: false, follow: true }
      : { index: true, follow: true },
    openGraph: {
      title: "2026 대한민국 신차 가격표 · 브랜드별 트림 및 최저가 비교 | CAR HUZY",
      description:
        "현대, 기아, 제네시스, 르노, KGM, 테슬라, BMW, 벤츠 등 국내외 신차 공식 가격표, 트림별 가격과 예상 할부 월 납입금을 비교하세요.",
      url: "https://car.huzy.net/new-cars",
      siteName: "CAR HUZY",
      locale: "ko_KR",
      type: "website",
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: "2026 대한민국 신차 가격표 · 브랜드별 트림 및 최저가 비교 | CAR HUZY",
      description:
        "현대, 기아, 제네시스, 르노, KGM, 테슬라, BMW, 벤츠 등 국내외 신차 공식 가격표, 트림별 가격과 예상 할부 월 납입금을 비교하세요.",
      images: [DEFAULT_OG_IMAGE.url],
    },
  };
}

interface Props {
  searchParams: Promise<{
    brand?: string;
    type?: string;
    fuel?: string;
    q?: string;
    [key: string]: string | string[] | undefined;
  }>;
}

export default async function NewCarsPage({ searchParams }: Props) {
  const { brand, type, fuel, q } = await searchParams;

  const brands = await prisma.carBrand.findMany({
    where: { isActive: true },
    orderBy: { orderIndex: "asc" },
  });

  const where: any = {};
  if (brand) where.brand = { slug: brand };
  if (type) where.vehicleType = type;
  if (q) {
    where.OR = [
      { nameKo: { contains: q } },
      { nameEn: { contains: q } },
      { brand: { nameKo: { contains: q } } },
    ];
  }

  const rawModels = await prisma.carModel.findMany({
    where,
    include: {
      brand: true,
      generations: {
        where: { isCurrent: true },
        take: 1,
        include: {
          modelYears: {
            take: 1,
            include: {
              trims: {
                orderBy: { price: "asc" },
              },
            },
          },
        },
      },
    },
    orderBy: { viewCount: "desc" },
  });
  const models = dedupeCanonicalModels(rawModels);

  const pageUrl = "https://car.huzy.net/new-cars";
  const brandItems = brands.map((b) => ({
    name: `${b.nameKo} 신차 가격표`,
    url: `https://car.huzy.net/new-cars/${b.slug}`,
  }));
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      buildBreadcrumbListJsonLd(
        [
          { name: "홈", url: "https://car.huzy.net" },
          { name: "신차 가격표", url: pageUrl },
        ],
        `${pageUrl}#breadcrumb`,
      ),
      buildCollectionPageJsonLd({
        url: pageUrl,
        name: "2026 대한민국 신차 가격표 · 브랜드별 트림 및 최저가 비교",
        mainEntity: buildItemListJsonLd("브랜드별 신차 가격표", brandItems),
      }),
    ],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Top Banner */}
      <AdBanner slot="page-top-slot" compact />

      <nav className="flex items-center gap-1.5 text-xs text-slate-500" aria-label="이동 경로">
        <Link href="/" className="hover:text-slate-900">홈</Link>
        <span>›</span>
        <span className="font-bold text-slate-900">신차 가격표</span>
      </nav>

      {/* Header */}
      <div className="border-b border-slate-200 pb-6 space-y-2">
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">
          대한민국 신차 가격표 및 트림 비교
        </h1>
        <p className="text-sm text-slate-500">
          국내 및 수입 주요 완성차 브랜드의 공식 출고 가격, 트림별 옵션 사양 및 예상 취득비용을 비교하세요.
        </p>
      </div>

      {/* Brand Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <Link
          href="/new-cars"
          className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
            !brand
              ? "bg-slate-900 text-white shadow-sm"
              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          전체 브랜드
        </Link>
        {brands.map((b) => (
          <Link
            key={b.slug}
            href={`/new-cars/${b.slug}`}
            className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
              brand === b.slug
                ? "bg-blue-600 text-white shadow-sm shadow-blue-500/20"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {b.nameKo}
          </Link>
        ))}
      </div>

      {/* Vehicle Type Filters */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "", label: "전체 차종" },
          { key: "SEDAN", label: "세단" },
          { key: "SUV", label: "SUV" },
          { key: "RV", label: "RV / 미니밴" },
          { key: "COMPACT", label: "경차" },
        ].map((t) => (
          <Link
            key={t.key}
            href={`/new-cars?${brand ? `brand=${brand}&` : ""}${t.key ? `type=${t.key}` : ""}`}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
              (type || "") === t.key
                ? "bg-blue-50 text-blue-700 border border-blue-200"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {/* Models Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {models.map((m, idx) => {
          const trims = m.generations[0]?.modelYears[0]?.trims || [];
          const minTrim = trims[0];
          const maxTrim = trims[trims.length - 1];

          return (
            <Fragment key={m.id}>
              {(idx === 5 || (idx > 5 && (idx - 5) % 12 === 0)) && models.length - idx > 3 && (
                <div className="col-span-1 sm:col-span-2 lg:col-span-3 py-2">
                  <AdBanner slot="content-mid-slot" />
                </div>
              )}
              <Link
                href={`/new-cars/${m.brand.slug}/${m.slug}`}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:border-blue-400 hover:shadow-xl transition-all flex flex-col justify-between group"
              >
              <div>
                <div className="relative h-48 bg-slate-100 overflow-hidden">
                  <CarImage
                    src={m.imageUrl}
                    alt={m.nameKo}
                    modelSlug={m.slug}
                    showOfficialBadge
                  />
                  <span className="absolute top-3 left-3 px-2 py-0.5 text-xs font-bold rounded-md bg-blue-600 text-white z-10">
                    {m.brand.nameKo}
                  </span>
                  <span className="absolute top-3 right-3 px-2 py-0.5 text-xs font-semibold rounded-md bg-slate-900/80 text-white z-10">
                    {m.vehicleType}
                  </span>
                </div>

                <div className="p-5 space-y-3">
                  <div>
                    <h3 className="font-extrabold text-lg text-slate-900 group-hover:text-blue-600 transition-colors">
                      {m.nameKo}
                    </h3>
                    <p className="text-xs text-slate-400">{m.nameEn}</p>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {trims.map((t) => (
                      <span
                        key={t.id}
                        className="px-2 py-0.5 text-[11px] rounded bg-slate-100 text-slate-600 font-medium"
                      >
                        {t.fuelType}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-5 pt-0 border-t border-slate-100 mt-4 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-400">판매 가격</span>
                  <div className="text-base font-extrabold text-slate-900">
                    {formatKoreanMoney(m.minPrice)} ~ {formatKoreanMoney(m.maxPrice)}
                  </div>
                </div>
                <div className="w-8 h-8 rounded-full bg-slate-100 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center transition-colors">
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            </Link>
          </Fragment>
        );
      })}
      </div>

      {/* Internal links to calculators and sibling hubs */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <h2 className="text-base font-bold text-slate-900">신차 구매 전 꼭 확인하는 계산기·가이드</h2>
        <div className="flex flex-wrap gap-2.5 text-xs font-bold">
          <Link href="/used-cars" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700">중고차 실거래 시세</Link>
          <Link href="/calculator/tax" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700">취등록세·자동차세 계산</Link>
          <Link href="/calculator/installment" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700">월 할부금 계산</Link>
          <Link href="/calculator/budget" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700">예산별 추천 차종</Link>
          <Link href="/compare" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700">모델 나란히 비교</Link>
          <Link href="/guide" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700">자동차 구매 가이드</Link>
        </div>
      </section>

      {/* Bottom Ad Banner */}
      <AdBanner slot="content-bottom-slot" />
    </div>
  );
}
