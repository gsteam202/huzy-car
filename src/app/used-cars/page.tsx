import { unstable_cache } from 'next/cache';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  CATALOG_PAGE_SIZE,
  catalogPage,
  catalogPageHref,
  catalogTotalPages,
  parseUsedCarsPageParams,
} from '@/lib/catalog-pagination';
import { CatalogPagination } from '@/components/common/catalog-pagination';
import { Fragment } from "react";
import { getCanonicalModelSlug } from "@/lib/canonical-slug";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatKoreanMoney } from "@/lib/finance";
import { Compass, Car, ShieldCheck, ChevronRight, Filter } from "lucide-react";
import AdBanner from "@/components/ads/ad-banner";
import { CarImage } from "@/components/cars/car-image";
import { carDisplayName } from "@/lib/metadata";
import {
  buildBreadcrumbListJsonLd,
  buildCollectionPageJsonLd,
  buildItemListJsonLd,
} from "@/lib/seo-jsonld";

export const revalidate = 60;

interface Props {
  searchParams: Promise<{
    brand?: string | string[];
    model?: string | string[];
    q?: string | string[];
    page?: string | string[];
    fuel?: string | string[];
    maxPrice?: string | string[];
  }>;
}

const loadCatalog = unstable_cache(async (where: any, page: number) => {
  const total = await prisma.usedCarListing.count({ where });
  if (page > catalogTotalPages(total)) return { total, listings: [] };

  const listings = await prisma.usedCarListing.findMany({
    where,
    include: {
      brand: true,
      model: true,
    },
    orderBy: [{ listedAt: "desc" }, { id: "desc" }],
    take: CATALOG_PAGE_SIZE,
    skip: (page - 1) * CATALOG_PAGE_SIZE,
  });
  return { total, listings };
}, ['car-used-cars-catalog-v1'], { revalidate: 60 });

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const rawParams = await searchParams;
  const { brand, model, q, fuel, maxPrice, page: rawPage } = rawParams;
  const page = catalogPage(rawPage); if (page === null) notFound();
  const parsed = parseUsedCarsPageParams(rawParams);
  if (parsed.hasInvalidFilter && page > 1) notFound();
  const filtered = Boolean(brand || model || q || fuel || maxPrice);
  const canonical = filtered
    ? 'https://car.huzy.net/used-cars'
    : 'https://car.huzy.net' + catalogPageHref('/used-cars', page, {});
  const title = filtered
    ? `중고차 매물 검색${page > 1 ? ' · ' + page + '페이지' : ''} | CAR HUZY`
    : page > 1
      ? `중고차 실거래 시세표 · ${page}페이지 | CAR HUZY`
      : "중고차 실거래 시세표 & 감가율 분석 조회 | CAR HUZY";
  const pageSuffix = !filtered && page > 1 ? ` (${page}페이지 목록)` : "";
  const description = filtered
    ? "브랜드·모델·연료·가격 조건으로 CAR HUZY 중고차 실매물과 적정 시세를 검색해 보세요."
    : "빅데이터 기반 연식별, 주행거리별 중고차 실거래 시세 및 감가율 분석, 침수/사고 이력 확인 팁." + pageSuffix;
  const ogDescription =
    "실제 거래 데이터 기반 중고차 적정 시세와 잔존가치 감가율을 확인하세요." + pageSuffix;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description: ogDescription,
      url: canonical,
      siteName: "CAR HUZY",
      locale: "ko_KR",
      type: "website",
      images: [{ url: "https://car.huzy.net/icon-512.png", width: 512, height: 512, alt: "CAR HUZY 로고" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["https://car.huzy.net/icon-512.png"],
    },
    robots: { index: !filtered, follow: true },
  };
}

export default async function UsedCarsPage({ searchParams }: Props) {
  const rawParams = await searchParams;
  const page = catalogPage(rawParams.page); if (page === null) notFound();
  const parsed = parseUsedCarsPageParams(rawParams);
  if (parsed.hasInvalidFilter && page > 1) notFound();
  const { brand, model, q, fuel, maxPrice } = parsed;

  const brands = await prisma.carBrand.findMany({
    where: { isActive: true },
    orderBy: { orderIndex: "asc" },
  });

  let total = 0;
  let listings: any[] = [];
  if (!parsed.hasInvalidFilter) {
    const where: any = { listingStatus: "ACTIVE" };
    if (brand) where.brand = { slug: brand };
    if (model) where.model = { slug: model };
    if (fuel) where.fuelType = fuel;
    if (maxPrice !== undefined) where.price = { lte: maxPrice };
    if (q) {
      where.OR = [
        { title: { contains: q } },
        { model: { nameKo: { contains: q } } },
        { brand: { nameKo: { contains: q } } },
      ];
    }

    const catalog = await loadCatalog(where, page);
    total = catalog.total;
    listings = catalog.listings;
    if (page > catalogTotalPages(total)) notFound();
  }

  const pageUrl = `https://car.huzy.net/used-cars${page > 1 ? `?page=${page}` : ""}`;
  const seenModels = new Set<string>();
  const modelItems: { name: string; url: string }[] = [];
  for (const listing of listings as Array<{
    brand: { slug: string; nameKo: string };
    model: { slug: string; nameKo: string };
  }>) {
    const canonicalModelSlug = getCanonicalModelSlug(listing.brand.slug, listing.model.slug);
    const key = `${listing.brand.slug}/${canonicalModelSlug}`;
    if (seenModels.has(key)) continue;
    seenModels.add(key);
    modelItems.push({
      name: `${carDisplayName(listing.brand.nameKo, listing.model.nameKo)} 중고차 시세`,
      url: `https://car.huzy.net/used-cars/${key}`,
    });
    if (modelItems.length >= 20) break;
  }
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      buildBreadcrumbListJsonLd(
        [
          { name: "홈", url: "https://car.huzy.net" },
          { name: "중고차 시세", url: pageUrl },
        ],
        `${pageUrl}#breadcrumb`,
      ),
      buildCollectionPageJsonLd({
        url: pageUrl,
        name: "중고차 실거래 시세표 & 감가율 분석 조회",
        ...(modelItems.length > 0
          ? { mainEntity: buildItemListJsonLd("중고차 모델별 시세", modelItems) }
          : {}),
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
        <span className="font-bold text-slate-900">중고차 시세</span>
      </nav>

      {/* Header */}
      <div className="border-b border-slate-200 pb-6 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-amber-700 uppercase tracking-wider">
          <Compass className="w-4 h-4" />
          <span>USED CAR MARKET INTELLIGENCE</span>
        </div>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">
          대한민국 중고차 시세 & 실매물 검증
        </h1>
        <p className="text-sm text-slate-500">
          허위 매물 필터링 및 사고 유무, 주행거리, 연식별 감가율을 분석한 매물 호가 및 추정 시세입니다.
        </p>
      </div>

      {/* Brand Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <Link
          href="/used-cars"
          className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
            !brand
              ? "bg-slate-900 text-white shadow-sm"
              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          전체
        </Link>
        {brands.map((b) => (
          <Link
            key={b.slug}
            href={`/used-cars/${b.slug}`}
            className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
              brand === b.slug
                ? "bg-amber-700 text-white shadow-sm shadow-amber-500/20"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {b.nameKo}
          </Link>
        ))}
      </div>

      {/* Listings Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {listings.map((u, idx) => {
          const canonicalModelSlug = getCanonicalModelSlug(u.brand.slug, u.model.slug);
          return (
          <Fragment key={u.id}>
            {(idx === 5 || (idx > 5 && (idx - 5) % 12 === 0)) && listings.length - idx > 3 && (
              <div className="col-span-1 sm:col-span-2 lg:col-span-3 xl:col-span-4 py-2">
                <AdBanner slot="content-mid-slot" />
              </div>
            )}
            <Link
              href={`/used-cars/${u.brand.slug}/${canonicalModelSlug}`}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:border-amber-400 hover:shadow-xl transition-all duration-200 flex flex-col justify-between group"
            >
            <div>
              <div className="relative h-44 bg-slate-100 overflow-hidden">
                <CarImage
                  src={u.imageUrl}
                  alt={u.title}
                  modelSlug={canonicalModelSlug}
                />
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 text-xs font-bold rounded-md bg-amber-700 text-white shadow-sm z-10">
                  {u.accidentHistory === "NONE" ? "무사고" : "단순수리"}
                </span>
                <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 text-[11px] font-medium rounded bg-black/60 text-white z-10">
                  {u.region}
                </span>
              </div>

              <div className="p-4 space-y-2">
                <div className="text-[11px] text-slate-600 font-semibold">
                  {u.brand.nameKo} • {u.fuelType}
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

      {/* Internal links to calculators and sibling hubs */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <h2 className="text-base font-bold text-slate-900">중고차 구매 전 꼭 확인하는 계산기·조회 도구</h2>
        <div className="flex flex-wrap gap-2.5 text-xs font-bold">
          <Link href="/new-cars" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-amber-50 hover:text-amber-700">신차 가격표</Link>
          <Link href="/lookup" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-amber-50 hover:text-amber-700">내 차 시세 간편 조회</Link>
          <Link href="/calculator/installment" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-amber-50 hover:text-amber-700">중고차 할부금 계산</Link>
          <Link href="/calculator/tax" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-amber-50 hover:text-amber-700">취등록세·이전비 계산</Link>
          <Link href="/calculator/budget" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-amber-50 hover:text-amber-700">예산별 추천 차종</Link>
          <Link href="/compare" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-amber-50 hover:text-amber-700">모델 시세 비교</Link>
          <Link href="/guide" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-amber-50 hover:text-amber-700">중고차 구매 가이드</Link>
        </div>
      </section>

      {/* Bottom Ad Banner */}
      <AdBanner slot="content-bottom-slot" />
      <CatalogPagination path="/used-cars" page={page} total={total} filters={parsed.paginationFilters} />
    </div>
  );
}
