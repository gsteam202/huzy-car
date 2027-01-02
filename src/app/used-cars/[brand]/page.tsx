import { Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { dedupeCanonicalModels, getCanonicalModelSlug } from "@/lib/canonical-slug";
import { formatKoreanMoney } from "@/lib/finance";
import AdBanner from "@/components/ads/ad-banner";
import { CarImage } from "@/components/cars/car-image";
import { Compass } from "lucide-react";
import { DEFAULT_OG_IMAGE, carDisplayName, buildNotFoundMetadata } from "@/lib/metadata";
import {
  buildBreadcrumbListJsonLd,
  buildCollectionPageJsonLd,
  buildItemListJsonLd,
} from "@/lib/seo-jsonld";

export const revalidate = 300;

interface Props {
  params: Promise<{ brand: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand: brandSlug } = await params;
  const brand = await prisma.carBrand.findFirst({
    where: { slug: brandSlug, isActive: true },
    select: { slug: true, nameKo: true, nameEn: true },
  });
  if (!brand) return buildNotFoundMetadata("브랜드를 찾을 수 없습니다 | CAR HUZY");

  const url = `https://car.huzy.net/used-cars/${brand.slug}`;
  return {
    title: `${brand.nameKo} 중고차 시세표 · 모델별 감가율 및 매물 가격 비교 | CAR HUZY`,
    description: `${brand.nameKo}(${brand.nameEn}) 인기 중고차 모델별 연식·주행거리 시세표와 감가율, 실매물 호가 분석을 확인하세요.`,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      title: `${brand.nameKo} 중고차 시세 및 매물 분석 | CAR HUZY`,
      description: `${brand.nameKo} 중고차 매물 가격대와 모델별 시세 추이를 확인하세요.`,
      url,
      siteName: "CAR HUZY",
      locale: "ko_KR",
      type: "website",
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: `${brand.nameKo} 중고차 시세표 · 모델별 감가율 비교 | CAR HUZY`,
      description: `${brand.nameKo} 인기 중고차 모델별 시세와 감가율을 확인하세요.`,
      images: [DEFAULT_OG_IMAGE.url],
    },
  };
}

export default async function BrandUsedCarsPage({ params }: Props) {
  const { brand: brandSlug } = await params;

  const [brand, brands] = await Promise.all([
    prisma.carBrand.findFirst({
      where: { slug: brandSlug, isActive: true },
      select: { id: true, slug: true, nameKo: true, nameEn: true },
    }),
    prisma.carBrand.findMany({
      where: { isActive: true },
      orderBy: { orderIndex: "asc" },
      select: { slug: true, nameKo: true },
    }),
  ]);

  if (!brand) notFound();

  const [rawModels, listings, totalListings] = await Promise.all([
    prisma.carModel.findMany({
      where: { brandId: brand.id },
      orderBy: { viewCount: "desc" },
      take: 18,
      select: { slug: true, nameKo: true, minPrice: true, maxPrice: true },
    }),
    prisma.usedCarListing.findMany({
      where: { listingStatus: "ACTIVE", brandId: brand.id },
      include: { brand: true, model: true },
      orderBy: [{ listedAt: "desc" }, { id: "desc" }],
      take: 30,
    }),
    prisma.usedCarListing.count({
      where: { listingStatus: "ACTIVE", brandId: brand.id },
    }),
  ]);

  const models = dedupeCanonicalModels(rawModels, brand.slug);

  const prices = listings.map((l) => l.price).filter((p) => p > 0);
  const avgPrice =
    prices.length > 0 ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : 0;

  const pageUrl = `https://car.huzy.net/used-cars/${brand.slug}`;
  const listModels = models.slice(0, 36);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      buildBreadcrumbListJsonLd(
        [
          { name: "홈", url: "https://car.huzy.net" },
          { name: "중고차 시세", url: "https://car.huzy.net/used-cars" },
          { name: brand.nameKo, url: pageUrl },
        ],
        `${pageUrl}#breadcrumb`,
      ),
      buildCollectionPageJsonLd({
        url: pageUrl,
        name: `${brand.nameKo} 중고차 시세 & 모델별 감가 분석`,
        mainEntity: buildItemListJsonLd(
          `${brand.nameKo} 중고차 모델별 시세`,
          listModels.map((m) => ({
            name: `${carDisplayName(brand.nameKo, m.nameKo)} 중고차 시세`,
            url: `https://car.huzy.net/used-cars/${brand.slug}/${m.slug}`,
          })),
        ),
      }),
    ],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <AdBanner slot="page-top-slot" compact />

      <nav className="flex items-center gap-1.5 text-xs text-slate-500" aria-label="이동 경로">
        <Link href="/" className="hover:text-slate-900">홈</Link>
        <span>›</span>
        <Link href="/used-cars" className="hover:text-slate-900">중고차 시세</Link>
        <span>›</span>
        <span className="font-bold text-slate-900">{brand.nameKo}</span>
      </nav>

      <div className="border-b border-slate-200 pb-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-amber-700 uppercase tracking-wider">
              <Compass className="w-4 h-4" />
              <span>{brand.nameEn} USED CAR MARKET</span>
            </div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight mt-1">
              {brand.nameKo} 중고차 시세 & 모델별 감가 분석
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/new-cars/${brand.slug}`}
              className="px-3.5 py-2 rounded-xl border border-blue-200 bg-blue-50 text-xs font-bold text-blue-700 hover:bg-blue-100 transition-colors"
            >
              {brand.nameKo} 신차 가격표 보기 →
            </Link>
            <Link
              href="/lookup"
              className="px-3.5 py-2 rounded-xl bg-slate-900 text-xs font-bold text-white hover:bg-slate-800 transition-colors"
            >
              내 차 시세 조회
            </Link>
          </div>
        </div>
        <p className="text-sm text-slate-500">
          {brand.nameKo} 활성 매물 <strong>{totalListings.toLocaleString()}건</strong>
          {avgPrice > 0 && (
            <> · 최근 표본 평균가 <strong>{formatKoreanMoney(avgPrice)}</strong></>
          )}
        </p>
      </div>

      {/* Brand Filters linking to indexable /used-cars/[brand] */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <Link
          href="/used-cars"
          className="px-4 py-2 rounded-xl text-xs font-bold shrink-0 bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 transition-all"
        >
          전체
        </Link>
        {brands.map((b) => (
          <Link
            key={b.slug}
            href={`/used-cars/${b.slug}`}
            className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
              b.slug === brand.slug
                ? "bg-amber-700 text-white shadow-sm shadow-amber-500/20"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {b.nameKo}
          </Link>
        ))}
      </div>

      {/* Popular Model Quick Links */}
      {models.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">{brand.nameKo} 모델별 중고차 시세 바로가기</h2>
          <div className="flex flex-wrap gap-2">
            {models.map((m) => (
              <Link
                key={m.slug}
                href={`/used-cars/${brand.slug}/${m.slug}`}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:border-amber-400 hover:text-amber-700 transition-colors"
              >
                {m.nameKo}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Listings Grid */}
      {listings.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          현재 등록된 {brand.nameKo} 중고차 매물이 없습니다. 위 모델별 시세 페이지에서 신차 대비 감가율을 확인해 보세요.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {listings.map((u, idx) => {
            const canonicalModelSlug = getCanonicalModelSlug(u.brand.slug, u.model.slug);
            return (
            <Fragment key={u.id}>
              {(idx === 5 || (idx > 5 && (idx - 5) % 12 === 0)) && listings.length - idx > 3 && (
                <div className="col-span-1 md:col-span-2 lg:col-span-3 py-2">
                  <AdBanner slot="content-mid-slot" />
                </div>
              )}
              <Link
                href={`/used-cars/${u.brand.slug}/${canonicalModelSlug}`}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:border-amber-400 hover:shadow-lg transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="relative h-44 bg-slate-100 overflow-hidden">
                    <CarImage src={u.imageUrl} alt={u.title} modelSlug={canonicalModelSlug} />
                    {u.accidentHistory === "NONE" && (
                      <span className="absolute top-3 left-3 px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-600 text-white z-10">
                        무사고
                      </span>
                    )}
                    <span className="absolute bottom-3 left-3 px-2 py-0.5 text-[10px] font-semibold rounded bg-slate-900/75 text-white z-10">
                      {u.region}
                    </span>
                  </div>
                  <div className="p-4 space-y-2">
                    <div className="text-[11px] font-semibold text-slate-600">
                      {brand.nameKo} • {u.fuelType}
                    </div>
                    <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-amber-700 transition-colors line-clamp-2">
                      {u.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
                      <span>{u.year}년식</span>
                      <span>•</span>
                      <span>{u.mileageKm.toLocaleString()}km</span>
                    </div>
                  </div>
                </div>
                <div className="p-4 pt-0 border-t border-slate-100 mt-3 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-slate-600">판매 가격</span>
                    <div className="text-base font-black text-slate-900">
                      {formatKoreanMoney(u.price)}
                    </div>
                  </div>
                  <span className="text-xs font-bold text-blue-600 group-hover:translate-x-0.5 transition-transform">
                    시세분석 →
                  </span>
                </div>
              </Link>
            </Fragment>
            );
          })}
        </div>
      )}

      {/* Buying Tools & Sibling Hubs */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <h2 className="text-base font-bold text-slate-900">{brand.nameKo} 중고차 구매 전 필수 조회·계산 도구</h2>
        <div className="flex flex-wrap gap-2.5 text-xs font-bold">
          <Link href="/lookup" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-amber-50 hover:text-amber-700">
            내 차 시세 간편 조회
          </Link>
          <Link href={`/used-cars/${brand.slug}`} className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-amber-50 hover:text-amber-700">
            {brand.nameKo} 전체 중고차 시세
          </Link>
          <Link href="/calculator/installment" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-amber-50 hover:text-amber-700">
            중고차 할부금 계산
          </Link>
          <Link href="/calculator/tax" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-amber-50 hover:text-amber-700">
            취등록세·이전비 계산
          </Link>
          <Link href="/calculator/budget" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-amber-50 hover:text-amber-700">
            예산별 추천 차종
          </Link>
          <Link href="/compare" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-amber-50 hover:text-amber-700">
            모델 시세 나란히 비교
          </Link>
          <Link href="/guide" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-amber-50 hover:text-amber-700">
            중고차 구매 가이드
          </Link>
        </div>
      </section>

      <AdBanner slot="content-bottom-slot" />
    </div>
  );
}
