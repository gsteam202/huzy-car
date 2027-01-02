import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { getCanonicalModelSlug } from "@/lib/canonical-slug";
import { formatKoreanMoney } from "@/lib/finance";
import { PriceTrendChart } from "@/components/used-cars/price-trend-chart";
import AdBanner from "@/components/ads/ad-banner";
import { CarImage } from "@/components/cars/car-image";
import { DEFAULT_OG_IMAGE, carDisplayName } from "@/lib/metadata";
import { RelatedModelsSection } from "@/components/cars/related-models-section";
import { ModelFaqGuideSection } from "@/components/cars/model-faq-guide-section";
import { buildModelFaqAndGuides } from "@/lib/model-guide-faq";
import { buildBreadcrumbListJsonLd } from "@/lib/seo-jsonld";
import {
  Car,
  ChevronRight,
  TrendingDown,
  Info,
  ShieldCheck,
  ArrowRight,
  Layers,
} from "lucide-react";

export const revalidate = 60;

interface Props {
  params: Promise<{
    brand: string;
    model: string;
  }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand: brandSlug, model: modelSlug } = await params;
  const canonicalSlug = getCanonicalModelSlug(brandSlug, modelSlug);
  if (canonicalSlug !== modelSlug) {
    permanentRedirect(`/used-cars/${brandSlug}/${canonicalSlug}`);
  }
  const model = await prisma.carModel.findFirst({
    where: { slug: modelSlug, brand: { slug: brandSlug } },
    include: { brand: true },
  });

  if (!model) {
    const brand = await prisma.carBrand.findFirst({
      where: { slug: brandSlug, isActive: true },
      select: { slug: true },
    });
    if (brand) {
      permanentRedirect(`/used-cars/${brand.slug}`);
    }
    permanentRedirect("/used-cars");
  }

  const displayName = carDisplayName(model.brand.nameKo, model.nameKo);
  const title = `${displayName} 중고차 추정 시세·감가율 분석 | CAR HUZY`;
  const description = `${displayName} 연식별 중고차 추정 시세 및 감가율 통계. 등록 매물 가격을 비교하고 할부금과 이전비를 계산해 보세요.`;
  const url = `https://car.huzy.net/used-cars/${brandSlug}/${modelSlug}`;

  return {
    title,
    description,
    keywords: [
      `${displayName} 중고차 시세`,
      `${displayName} 감가율`,
      `${model.brand.nameKo} 중고차`,
      "중고차 이전비",
      "CAR HUZY",
    ],
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "CAR HUZY",
      locale: "ko_KR",
      type: "article",
      images: model.imageUrl ? [{ url: model.imageUrl, alt: displayName }] : [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: model.imageUrl ? [model.imageUrl] : [DEFAULT_OG_IMAGE.url],
    },
  };
}

export default async function UsedCarModelTrendsPage({ params }: Props) {
  const { brand: brandSlug, model: modelSlug } = await params;
  const canonicalSlug = getCanonicalModelSlug(brandSlug, modelSlug);
  if (canonicalSlug !== modelSlug) {
    permanentRedirect(`/used-cars/${brandSlug}/${canonicalSlug}`);
  }

  const model = await prisma.carModel.findFirst({
    where: {
      slug: modelSlug,
      brand: { slug: brandSlug },
    },
    include: {
      brand: true,
      marketStats: {
        orderBy: { year: "desc" },
      },
      usedCars: {
        where: { listingStatus: "ACTIVE" },
        orderBy: { listedAt: "desc" },
        take: 12,
      },
    },
  });

  if (!model) {
    const brand = await prisma.carBrand.findFirst({
      where: { slug: brandSlug, isActive: true },
      select: { slug: true },
    });
    if (brand) {
      permanentRedirect(`/used-cars/${brand.slug}`);
    }
    permanentRedirect("/used-cars");
  }

  const chartData = model.marketStats.map((s) => ({
    year: `${s.year}년`,
    avgPrice: Math.round(s.avgPrice / 10000),
    minPrice: Math.round(s.minPrice / 10000),
    maxPrice: Math.round(s.maxPrice / 10000),
    depreciationRate: s.depreciationRate,
  }));

  const latestStat = model.marketStats[0];
  const listingPrices = model.usedCars.map((car) => car.price).filter((price) => price > 0);
  const listingPrice = listingPrices[0];
  const usedCarOffers =
    listingPrices.length > 0
      ? {
          "@type": "AggregateOffer",
          priceCurrency: "KRW",
          lowPrice: Math.min(...listingPrices),
          highPrice: Math.max(...listingPrices),
          offerCount: listingPrices.length,
          itemCondition: "https://schema.org/UsedCondition",
          availability: "https://schema.org/InStock",
          url: `https://car.huzy.net/used-cars/${model.brand.slug}/${model.slug}`,
        }
      : undefined;

  const pageUrl = `https://car.huzy.net/used-cars/${model.brand.slug}/${model.slug}`;
  const displayName = carDisplayName(model.brand.nameKo, model.nameKo);
  const fuelTypes = Array.from(new Set(model.usedCars.map((u) => u.fuelType).filter(Boolean)));
  const { faqs, guides, faqJsonLd } = buildModelFaqAndGuides({
    kind: "used",
    displayName,
    modelName: model.nameKo,
    minPrice: model.minPrice,
    maxPrice: model.maxPrice,
    fuelTypes,
    latestUsedYear: latestStat?.year,
    latestUsedAvgPrice: latestStat?.avgPrice,
    latestDepreciationRate: latestStat?.depreciationRate,
    pageUrl,
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      buildBreadcrumbListJsonLd(
        [
          { name: "홈", url: "https://car.huzy.net" },
          { name: "중고차", url: "https://car.huzy.net/used-cars" },
          { name: model.brand.nameKo, url: `https://car.huzy.net/used-cars/${model.brand.slug}` },
          { name: `${model.nameKo} 시세`, url: pageUrl },
        ],
        `${pageUrl}#breadcrumb`,
      ),
      {
        "@type": "Product",
        "@id": `${pageUrl}#product`,
        name: `${displayName} 중고차`,
        url: pageUrl,
        image: model.imageUrl || "https://car.huzy.net/icon-512.png",
        brand: { "@type": "Brand", name: model.brand.nameKo },
        model: model.nameKo,
        description: `${model.nameKo} 연식별 중고차 추정 시세 및 감가율 통계`,
        mainEntityOfPage: pageUrl,
        ...(usedCarOffers ? { offers: usedCarOffers } : {}),
      },
      faqJsonLd,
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

      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
        <Link href="/" className="hover:text-blue-600">
          홈
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/used-cars" className="hover:text-blue-600">
          중고차
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href={`/used-cars/${model.brand.slug}`} className="hover:text-blue-600">
          {model.brand.nameKo}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-bold text-slate-800">{model.nameKo} 시세 분석</span>
      </nav>

      {/* Header Info */}
      <div className="bg-white p-5 sm:p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4 sm:gap-5 min-w-0">
          <div className="w-20 h-20 aspect-square bg-slate-100 rounded-2xl overflow-hidden shrink-0">
            <CarImage
              src={model.imageUrl}
              alt={model.nameKo}
              modelSlug={model.slug}
              priority
              width={160}
              height={160}
            />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-amber-700">{model.brand.nameKo}</div>
            <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight break-keep">
              {model.nameKo} 중고차 시세 & 감가율 분석
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              신차 기본 출고가 {formatKoreanMoney(model.minPrice)} 기준 연식별 시세
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <Link
            href={`/new-cars/${model.brand.slug}/${model.slug}`}
            className="inline-flex min-h-[44px] items-center justify-center px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            신차 가격표 보기
          </Link>
          <Link
            href={`/calculator/budget?brand=${model.brand.slug}&carType=USED`}
            className="inline-flex min-h-[44px] items-center justify-center px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            내 예산으로 조회
          </Link>
        </div>
      </div>

      {/* Price Trend Chart & Stats Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Chart (8 cols) */}
        <div className="lg:col-span-8 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-blue-600" />
                <span>연식별 중고차 시세 변동 추이</span>
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {chartData.length ? "등록 매물과 시세 통계로 추정한 연식별 가격입니다." : "아직 집계된 연식별 시세가 없습니다."}
              </p>
            </div>
            <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
              신뢰도: 높음
            </span>
          </div>

          <div className="min-h-[288px]">
            {chartData.length > 0 && <PriceTrendChart data={chartData} />}
          </div>

          <div className="p-3 bg-slate-50 rounded-xl text-[11px] text-slate-500 flex items-center gap-1.5 border border-slate-100">
            <Info className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            <span>매물 기반 추정 시세로서 실제 차량 사고 유무 및 옵션 상태에 따라 가격 차이가 발생할 수 있습니다.</span>
          </div>
        </div>

        {/* Right Depreciation Breakdown (4 cols) */}
        <div className="lg:col-span-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-base font-extrabold text-slate-900">연식별 감가율 요약</h3>

          <div className="space-y-3">
            {model.marketStats.map((s) => (
              <div
                key={s.id}
                className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-xs text-slate-800">{s.year}년식</div>
                  <div className="text-xs text-slate-600">표본 {s.sampleCount}대 분석</div>
                </div>
                <div className="text-right">
                  <div className="font-black text-slate-900 text-sm">
                    {formatKoreanMoney(s.avgPrice)}
                  </div>
                  <div className="text-[11px] font-bold text-amber-700">
                    출고가 대비 -{s.depreciationRate}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Mid Content Ad Banner */}
      <AdBanner slot="content-mid-slot" />

      {/* Active Listings for this model */}
      <div className="space-y-4">
        <h2 className="text-xl font-black text-slate-900 tracking-tight">
          {model.nameKo} 등록 매물
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {!model.usedCars.length && <p className="text-sm text-slate-500">현재 등록된 매물이 없습니다.</p>}
          {model.usedCars.map((u) => (
            <div
              key={u.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:border-amber-400 hover:shadow-lg transition-all p-4 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800">
                    {u.accidentHistory === "NONE" ? "무사고" : "단순수리"}
                  </span>
                  <span className="text-[11px] text-slate-600">{u.region}</span>
                </div>
                <h3 className="font-extrabold text-sm text-slate-900 line-clamp-2">
                  {u.title}
                </h3>
                <div className="text-xs text-slate-500">
                  {u.year}년식 • {u.mileageKm.toLocaleString()}km
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-600">판매가격</span>
                  <div className="font-black text-slate-900 text-base">
                    {formatKoreanMoney(u.price)}
                  </div>
                </div>
                <Link
                  href={`/calculator/installment?price=${u.price}`}
                  className="inline-flex min-h-[44px] items-center justify-center px-3.5 py-2 bg-slate-100 hover:bg-blue-50 hover:text-blue-600 text-slate-700 text-xs font-bold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  견적계산
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Next-Step Finance & Competitor Recirculation */}
      <section
        id="next-step-recirculation"
        aria-label={`${model.nameKo} 다음 단계 금융 계산 및 경쟁 모델 비교`}
        className="bg-white p-5 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-black text-slate-900">
              {model.nameKo} 다음 단계: 예산·할부·경쟁 모델 비교
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              중고차 구매 예산 점검부터 할부·이전비 계산, 동급 모델 비교까지 바로 이어가세요.
            </p>
          </div>
          <Link
            href="/calculator"
            className="inline-flex min-h-[44px] items-center px-3 text-xs font-bold text-blue-600 hover:underline rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            통합 계산기 →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { href: `/calculator/budget?brand=${model.brand.slug}&carType=USED`, title: "내 예산으로 중고차 진단", desc: "보유 현금·월 납입 한도 기준 추천" },
            { href: listingPrice ? `/calculator/installment?price=${listingPrice}` : "/calculator/installment", title: "중고차 할부 월납 계산", desc: "금리·기간별 총 이자 비교" },
            { href: listingPrice ? `/calculator/tax?price=${listingPrice}` : "/calculator/tax", title: "중고차 취등록세·이전비", desc: "7% 취득세·공채 비용 확인" },
            { href: `/compare?car1=${encodeURIComponent(model.slug)}`, title: `${model.nameKo} 경쟁 모델 비교`, desc: "동급 차종 감가율·유지비 비교" },
            { href: `/new-cars/${model.brand.slug}`, title: `${model.brand.nameKo} 신차 가격표`, desc: "브랜드 전 모델 신차 라인업" },
            { href: `/used-cars/${model.brand.slug}`, title: `${model.brand.nameKo} 중고차 시세 전체`, desc: "브랜드 모델별 감가율·매물" },
          ].map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="min-w-0 min-h-[44px] p-4 rounded-2xl border border-slate-200 bg-slate-50/70 hover:border-amber-400 hover:bg-white transition-all flex flex-col justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <div className="font-bold text-sm text-slate-900">{tool.title}</div>
              <div className="text-xs text-slate-500 mt-1">{tool.desc}</div>
            </Link>
          ))}
        </div>
      </section>

      <ModelFaqGuideSection
        modelName={model.nameKo}
        faqs={faqs}
        guides={guides}
        accent="amber"
      />

      <RelatedModelsSection
        current={{
          id: model.id,
          slug: model.slug,
          brandId: model.brandId,
          brandSlug: model.brand.slug,
          vehicleType: model.vehicleType,
          minPrice: model.minPrice,
          nameKo: model.nameKo,
        }}
        kind="used-cars"
      />

      {/* Bottom Ad Banner */}
      <AdBanner slot="content-bottom-slot" />
    </div>
  );
}
