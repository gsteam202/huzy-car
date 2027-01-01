import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { getCanonicalModelSlug } from "@/lib/canonical-slug";
import { formatKoreanMoney, calculateAcquisitionTax, calculateInstallment } from "@/lib/finance";
import AdBanner from "@/components/ads/ad-banner";
import CarNaverSearchLinks from "@/components/cars/CarNaverSearchLinks";
import { CarImage } from "@/components/cars/car-image";
import { getOfficialAttribution } from "@/lib/official-car-images";
import { DEFAULT_OG_IMAGE, carDisplayName } from "@/lib/metadata";
import { RelatedModelsSection } from "@/components/cars/related-models-section";
import { ModelFaqGuideSection } from "@/components/cars/model-faq-guide-section";
import { buildModelFaqAndGuides } from "@/lib/model-guide-faq";
import { buildBreadcrumbListJsonLd } from "@/lib/seo-jsonld";
import {
  Car,
  Fuel,
  Zap,
  Gauge,
  ShieldCheck,
  Calendar,
  Layers,
  ArrowRight,
  Bookmark,
  ChevronRight,
  TrendingDown,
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
    permanentRedirect(`/new-cars/${brandSlug}/${canonicalSlug}`);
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
      permanentRedirect(`/new-cars/${brand.slug}`);
    }
    permanentRedirect("/new-cars");
  }

  const displayName = carDisplayName(model.brand.nameKo, model.nameKo);
  const title = `${displayName} 신차 가격표·제원·할부 견적 | CAR HUZY`;
  const description = `${displayName} 신차 출고가 ${formatKoreanMoney(model.minPrice)} ~ ${formatKoreanMoney(model.maxPrice)}. 연비, 트림별 가격표, 세금 및 월 납입금 실시간 시뮬레이션.`;
  const url = `https://car.huzy.net/new-cars/${brandSlug}/${modelSlug}`;

  return {
    title,
    description,
    keywords: [
      `${displayName} 신차 가격표`,
      `${displayName} 제원`,
      `${displayName} 할부 견적`,
      `${model.brand.nameKo} 신차`,
      "CAR HUZY",
    ],
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "CAR HUZY",
      locale: "ko_KR",
      type: "website",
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

export default async function CarDetailPage({ params }: Props) {
  const { brand: brandSlug, model: modelSlug } = await params;
  const canonicalSlug = getCanonicalModelSlug(brandSlug, modelSlug);
  if (canonicalSlug !== modelSlug) {
    permanentRedirect(`/new-cars/${brandSlug}/${canonicalSlug}`);
  }

  const model = await prisma.carModel.findFirst({
    where: {
      slug: modelSlug,
      brand: { slug: brandSlug },
    },
    include: {
      brand: true,
      generations: {
        where: { isCurrent: true },
        include: {
          modelYears: {
            orderBy: { year: "desc" },
            take: 1,
            include: {
              trims: {
                include: {
                  specs: true,
                  newCarPrices: true,
                  trimOptions: { include: { option: true } },
                },
              },
            },
          },
        },
      },
      usedCars: {
        where: { listingStatus: "ACTIVE" },
        take: 4,
        orderBy: { year: "desc" },
      },
      marketStats: {
        orderBy: { year: "desc" },
        take: 4,
      },
    },
  });

  if (!model) {
    const brand = await prisma.carBrand.findFirst({
      where: { slug: brandSlug, isActive: true },
      select: { slug: true },
    });
    if (brand) {
      permanentRedirect(`/new-cars/${brand.slug}`);
    }
    permanentRedirect("/new-cars");
  }

  const currentYear = model.generations[0]?.modelYears[0];
  const trims = currentYear?.trims || [];
  const baseTrim = trims[0];

  const pageUrl = `https://car.huzy.net/new-cars/${model.brand.slug}/${model.slug}`;
  const brandUrl = `https://car.huzy.net/new-cars/${model.brand.slug}`;
  const displayName = carDisplayName(model.brand.nameKo, model.nameKo);
  const fuelTypes = Array.from(new Set(trims.map((t) => t.fuelType).filter(Boolean)));
  const latestUsedStat = model.marketStats[0];
  const { faqs, guides, faqJsonLd } = buildModelFaqAndGuides({
    kind: "new",
    displayName,
    modelName: model.nameKo,
    minPrice: model.minPrice,
    maxPrice: model.maxPrice,
    fuelTypes,
    latestUsedYear: latestUsedStat?.year,
    latestUsedAvgPrice: latestUsedStat?.avgPrice,
    latestDepreciationRate: latestUsedStat?.depreciationRate,
    pageUrl,
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      buildBreadcrumbListJsonLd(
        [
          { name: "홈", url: "https://car.huzy.net" },
          { name: "신차", url: "https://car.huzy.net/new-cars" },
          { name: model.brand.nameKo, url: brandUrl },
          { name: model.nameKo, url: pageUrl },
        ],
        `${pageUrl}#breadcrumb`,
      ),
      {
        "@type": "Car",
        "@id": `${pageUrl}#car`,
        name: displayName,
        url: pageUrl,
        image: model.imageUrl || "https://car.huzy.net/icon-512.png",
        brand: { "@type": "Brand", name: model.brand.nameKo },
        model: model.nameKo,
        itemCondition: "https://schema.org/NewCondition",
        mainEntityOfPage: pageUrl,
        offers: {
          "@type": "AggregateOffer",
          priceCurrency: "KRW",
          lowPrice: model.minPrice,
          highPrice: model.maxPrice,
          offerCount: trims.length,
          availability: "https://schema.org/InStock",
          url: pageUrl,
        },
      },
      faqJsonLd,
    ],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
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
        <Link href="/new-cars" className="hover:text-blue-600">
          신차
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href={`/new-cars/${model.brand.slug}`} className="hover:text-blue-600">
          {model.brand.nameKo}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-bold text-slate-800">{model.nameKo}</span>
      </nav>

      {/* Main Showcase Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white p-6 sm:p-10 rounded-3xl border border-slate-200 shadow-sm">
        {/* Left Image (7 cols) */}
        <div className="lg:col-span-7 relative w-full aspect-[16/9] min-h-[200px] sm:aspect-auto sm:h-96 bg-slate-100 rounded-2xl overflow-hidden">
          <CarImage
            src={model.imageUrl}
            alt={model.nameKo}
            modelSlug={model.slug}
            showOfficialBadge
            priority
            width={1200}
            height={675}
          />
          <span className="absolute top-4 left-4 px-3 py-1 bg-blue-600 text-white text-xs font-bold rounded-lg shadow-sm z-10">
            {model.brand.nameKo}
          </span>
          <span className="absolute top-4 right-4 px-3 py-1 bg-slate-900/80 text-white text-xs font-semibold rounded-lg backdrop-blur-sm z-10">
            {currentYear?.year}년형
          </span>
          <span className="absolute bottom-3 right-3 text-[11px] text-slate-500 bg-white/80 px-2 py-0.5 rounded backdrop-blur-xs z-10">
            출처: {getOfficialAttribution(model.slug)}
          </span>
        </div>

        {/* Right Info (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <div className="text-xs font-bold text-blue-600 uppercase tracking-wider">
              {model.vehicleType}
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mt-1">
              {model.nameKo}
            </h1>
            <p className="text-sm text-slate-400 mt-1">{model.nameEn}</p>
          </div>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
            <span className="text-xs text-slate-500 font-medium">신차 기본 출고 가격</span>
            <div className="text-2xl sm:text-3xl font-black text-slate-900">
              {formatKoreanMoney(model.minPrice)} ~ {formatKoreanMoney(model.maxPrice)}
            </div>
          </div>

          {baseTrim && (
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block">복합연비</span>
                <span className="font-extrabold text-slate-800 text-sm mt-0.5 block">
                  {baseTrim.fuelEfficiencyCombined
                    ? `${baseTrim.fuelEfficiencyCombined}km/L`
                    : baseTrim.electricEfficiencyCombined
                    ? `${baseTrim.electricEfficiencyCombined}km/kWh`
                    : "정보없음"}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block">배기량/출력</span>
                <span className="font-extrabold text-slate-800 text-sm mt-0.5 block">
                  {baseTrim.engineDisplacement
                    ? `${baseTrim.engineDisplacement}cc`
                    : `${baseTrim.maxPower || 0}ps`}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block">승차인원</span>
                <span className="font-extrabold text-slate-800 text-sm mt-0.5 block">
                  {baseTrim.seatingCapacity}인승
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href={`/calculator/installment?price=${model.minPrice}`}
              className="flex-1 min-h-[44px] py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-center text-sm shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <span>할부 견적 계산</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href={`/compare?car1=${encodeURIComponent(model.slug)}`}
              className="min-h-[44px] px-4 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-sm transition-colors flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <Layers className="w-4 h-4" />
              <span>비교하기</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Trims & Prices Table */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">
            트림별 판매 가격표 및 사양
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            취득세(7%)와 등록비용이 포함된 실구매 총비용을 확인할 수 있습니다.
          </p>
        </div>

        <div className="overflow-x-auto min-h-[160px]">
          <table className="w-full min-w-[760px] text-xs text-left break-keep">
            <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">트림명</th>
                <th className="py-3 px-4">연료</th>
                <th className="py-3 px-4">변속기 / 구동</th>
                <th className="py-3 px-4">복합 연비</th>
                <th className="py-3 px-4">차량 가격</th>
                <th className="py-3 px-4">예상 취득비용</th>
                <th className="py-3 px-4">월 납입금 (48m)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {trims.map((t) => {
                const tax = calculateAcquisitionTax(
                  t.price,
                  model.vehicleType === "COMPACT" ? 0.04 : 0.07,
                  t.fuelType === "ELECTRIC" ? 1400000 : 0
                );
                const finance = calculateInstallment({
                  vehiclePrice: t.price,
                  downPayment: Math.round(t.price * 0.2),
                  termMonths: 48,
                  annualRatePct: 5.5,
                  skipComparisons: true,
                });

                return (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">{t.nameKo}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold text-slate-700">
                        {t.fuelType}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {t.transmission || "자동"} / {t.drivetrain || "2WD"}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-700">
                      {t.fuelEfficiencyCombined
                        ? `${t.fuelEfficiencyCombined}km/L`
                        : t.electricEfficiencyCombined
                        ? `${t.electricEfficiencyCombined}km/kWh`
                        : "-"}
                    </td>
                    <td className="py-3 px-4 font-extrabold text-slate-900 text-sm whitespace-nowrap">
                      {formatKoreanMoney(t.price)}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      약 {formatKoreanMoney(tax + 350000)}
                    </td>
                    <td className="py-3 px-4 font-black text-blue-600 text-sm whitespace-nowrap">
                      월 {formatKoreanMoney(finance.monthlyPayment)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mid Content Ad Banner */}
      <AdBanner slot="content-mid-slot" />

      {/* Used Car Market Comparison for this Model */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <TrendingDown className="w-5 h-5 text-amber-500" />
              <span>동일 차종 연식별 중고차 시세 & 감가율</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              신차 출고가 대비 연식별 중고차 실거래 평균 시세입니다.
            </p>
          </div>
          <Link
            href={`/used-cars/${model.brand.slug}/${model.slug}`}
            className="text-xs font-bold text-blue-600 hover:text-blue-800"
          >
            중고차 시세 상세 차트 보기 →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 min-h-[112px]">
          {model.marketStats.map((stat) => (
            <div
              key={stat.id}
              className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-2 text-center"
            >
              <div className="text-xs font-bold text-slate-500">{stat.year}년식</div>
              <div className="text-lg font-black text-slate-900">
                {formatKoreanMoney(stat.avgPrice)}
              </div>
              <div className="text-xs text-amber-600 font-bold">
                출고가 대비 -{stat.depreciationRate}% 감가
              </div>
            </div>
          ))}
        </div>
      </div>

      <CarNaverSearchLinks brandName={model.brand.nameKo} modelName={model.nameKo} />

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
              실구매 예산 점검부터 할부·세금 계산, 동급 모델 비교까지 한 번에 이어가세요.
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
            { href: `/calculator/budget?brand=${encodeURIComponent(model.brand.slug)}&carType=NEW`, title: "연봉·현금별 구매 예산 진단", desc: "내 소득 대비 적정 차량 가격 확인" },
            { href: `/calculator/installment?price=${model.minPrice}`, title: "월 할부 납입금 계산", desc: "선수금·금리·기간별 월납액 시뮬레이션" },
            { href: `/calculator/tax?price=${model.minPrice}`, title: "취등록세·자동차세 계산", desc: "감면·공채 포함 실구매 총비용 점검" },
            { href: `/compare?car1=${encodeURIComponent(model.slug)}`, title: `${model.nameKo} 경쟁 모델 비교`, desc: "동급 모델 가격·연비·유지비 나란히 보기" },
            { href: `/new-cars/${model.brand.slug}`, title: `${model.brand.nameKo} 전 모델 라인업`, desc: "같은 브랜드 신차 가격표 모아보기" },
            { href: `/used-cars/${model.brand.slug}`, title: `${model.brand.nameKo} 중고차 시세`, desc: "브랜드별 감가율·실매물 시세 비교" },
          ].map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="min-w-0 min-h-[44px] p-4 rounded-2xl border border-slate-200 bg-slate-50/70 hover:border-blue-400 hover:bg-white transition-all flex flex-col justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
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
        accent="blue"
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
        kind="new-cars"
      />

      {/* Bottom Ad Banner */}
      <AdBanner slot="content-bottom-slot" />
    </div>
  );
}
