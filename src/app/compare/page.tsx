import { prisma } from "@/lib/db";
import { formatKoreanMoney, calculateInstallment, estimateMonthlyMaintenance } from "@/lib/finance";
import Link from "next/link";
import { Layers, Plus, Check, Car, X, ArrowRight } from "lucide-react";
import AdBanner from "@/components/ads/ad-banner";
import { CarImage } from "@/components/cars/car-image";
import { DEFAULT_OG_IMAGE } from "@/lib/metadata";
import { dedupeCanonicalModels, getCanonicalModelSlug } from "@/lib/canonical-slug";
import { buildBreadcrumbListJsonLd, buildWebApplicationJsonLd } from "@/lib/seo-jsonld";

export const revalidate = 60;

export const metadata = {
  title: "신차·중고차 제원·할부·유지비 비교 | CAR HUZY",
  description: "최대 3개 차량의 신차 가격, 예상 할부금, 월 유지비, 감가율을 한눈에 비교해 보세요.",
  alternates: {
    canonical: "https://car.huzy.net/compare",
  },
  openGraph: {
    title: "신차·중고차 제원·할부·유지비 비교 | CAR HUZY",
    description: "최대 3개 차량의 신차 가격, 예상 할부금, 월 유지비, 감가율을 한눈에 비교해 보세요.",
    url: "https://car.huzy.net/compare",
    siteName: "CAR HUZY",
    locale: "ko_KR",
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "신차·중고차 제원·할부·유지비 비교 | CAR HUZY",
    description: "최대 3개 차량의 가격, 할부금, 유지비, 감가율을 한눈에 비교하세요.",
    images: [DEFAULT_OG_IMAGE.url],
  },
};

interface Props {
  searchParams: Promise<{
    car1?: string;
    car2?: string;
    car3?: string;
  }>;
}

export default async function CarComparePage({ searchParams }: Props) {
  const { car1, car2, car3 } = await searchParams;
  const requestedKeys = [car1, car2, car3].filter((v): v is string => Boolean(v && v.trim()));

  const includeSpec = {
    brand: true,
    generations: {
      where: { isCurrent: true },
      take: 1,
      include: {
        modelYears: {
          take: 1,
          include: {
            trims: {
              take: 1,
              orderBy: { price: "asc" as const },
              omit: { standardFeaturesJson: true as const },
              include: { specs: true },
            },
          },
        },
      },
    },
    marketStats: {
      orderBy: { year: "desc" as const },
      take: 1,
    },
  };

  const candidateModels = await prisma.carModel.findMany({
    where: requestedKeys.length > 0
      ? { OR: [{ id: { in: requestedKeys } }, { slug: { in: requestedKeys } }] }
      : undefined,
    include: includeSpec,
    orderBy: { viewCount: "desc" },
    take: requestedKeys.length > 0 ? Math.max(3, requestedKeys.length * 2) : 3,
  });

  const selectedCars = (requestedKeys.length > 0
    ? requestedKeys
        .map((key) => candidateModels.find((m) => m.id === key || m.slug === key))
        .filter((m): m is typeof candidateModels[0] => Boolean(m))
    : dedupeCanonicalModels(candidateModels).slice(0, 3));

  const pageUrl = "https://car.huzy.net/compare";
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      buildBreadcrumbListJsonLd(
        [
          { name: "홈", url: "https://car.huzy.net" },
          { name: "차량 비교", url: pageUrl },
        ],
        `${pageUrl}#breadcrumb`,
      ),
      buildWebApplicationJsonLd({
        url: pageUrl,
        name: "CAR HUZY 자동차 제원·할부·유지비 비교",
        description:
          "최대 3개 차량의 신차 가격, 예상 할부금, 월 유지비, 감가율을 한눈에 비교하는 무료 도구입니다.",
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
        <Link href="/" className="hover:text-slate-900 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2">홈</Link>
        <span aria-hidden="true">›</span>
        <span className="font-bold text-slate-900">차량 비교</span>
      </nav>

      {/* Header */}
      <div className="border-b border-slate-200 pb-6 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-blue-600 uppercase tracking-wider">
          <Layers className="w-4 h-4" />
          <span>VEHICLE COMPARISON MATRIX</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          자동차 1:1 제원 & 총비용 정밀 비교
        </h1>
        <p className="text-sm text-slate-500">
          최대 3대의 차량을 선택하여 신차 가격, 감가율, 연비, 차체 크기 및 예상 월 납입금을 한눈에 비교하세요.
        </p>
      </div>

      {/* Model Selection Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-4">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
          비교 대상 차량:
        </span>
        <div className="flex flex-wrap gap-2">
          {selectedCars.map((car, idx) => (
            <div
              key={car.id}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-800 text-xs font-extrabold border border-blue-200"
            >
              <span>{car.nameKo}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Comparison Table with Mobile Horizontal Scroll */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <p className="md:hidden px-4 pt-3 pb-1 text-[11px] font-semibold text-slate-500">
          좌우로 스크롤하여 전체 비교 항목을 확인하세요.
        </p>
        <div
          className="overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
          tabIndex={0}
          role="region"
          aria-label="차량 제원 및 총비용 비교표"
        >
          <table className="w-full text-xs text-left min-w-[600px]">
            {/* Table Header: Car Names & Images */}
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th scope="col" className="sticky left-0 z-20 bg-slate-50 py-5 px-3 sm:py-6 sm:px-6 w-[132px] sm:w-1/4 font-extrabold text-slate-600 uppercase tracking-wider border-r border-slate-200/80">
                  비교 항목
                </th>
                {selectedCars.map((car) => {
                  const baseTrim = car.generations[0]?.modelYears[0]?.trims[0];
                  return (
                    <th key={car.id} scope="col" className="py-5 px-3 sm:py-6 sm:px-6 w-1/4 align-top">
                      <div className="space-y-3">
                        <div className="h-28 sm:h-32 bg-slate-100 rounded-xl overflow-hidden relative">
                          <CarImage
                            src={car.imageUrl}
                            alt={car.nameKo}
                            modelSlug={car.slug}
                            showOfficialBadge
                          />
                          <span className="absolute top-2 left-2 px-2 py-0.5 text-[10px] font-bold bg-blue-600 text-white rounded z-10">
                            {car.brand.nameKo}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-black text-sm sm:text-base text-slate-900">{car.nameKo}</h3>
                          <p className="text-[11px] text-slate-600">{car.vehicleType}</p>
                        </div>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-slate-700">
              {/* 1. Price */}
              <tr className="bg-blue-50/30">
                <th scope="row" className="sticky left-0 z-10 bg-blue-50/95 backdrop-blur-xs py-4 px-3 sm:px-6 font-bold text-slate-900 border-r border-slate-200/60">신차 판매 가격</th>
                {selectedCars.map((car) => (
                  <td key={car.id} className="py-4 px-3 sm:px-6 font-black text-sm sm:text-base text-slate-900 tabular-nums whitespace-nowrap">
                    {formatKoreanMoney(car.minPrice)} ~
                  </td>
                ))}
              </tr>

              {/* 2. Monthly Installment (48m, 20% down) */}
              <tr>
                <th scope="row" className="sticky left-0 z-10 bg-white py-4 px-3 sm:px-6 font-bold text-slate-900 border-r border-slate-200/60">
                  예상 월 납입금 (48개월)
                  <span className="block text-[10px] font-normal text-slate-600">
                    선납금 20%, 연 5.5% 기준
                  </span>
                </th>
                {selectedCars.map((car) => {
                  const finance = calculateInstallment({
                    vehiclePrice: car.minPrice,
                    downPayment: Math.round(car.minPrice * 0.2),
                    termMonths: 48,
                    annualRatePct: 5.5,
                    skipComparisons: true,
                  });
                  return (
                    <td key={car.id} className="py-4 px-3 sm:px-6 font-black text-blue-600 text-sm tabular-nums whitespace-nowrap">
                      월 {formatKoreanMoney(finance.monthlyPayment)}
                    </td>
                  );
                })}
              </tr>

              {/* 3. Fuel & Displacement */}
              <tr>
                <th scope="row" className="sticky left-0 z-10 bg-white py-4 px-3 sm:px-6 font-bold text-slate-900 border-r border-slate-200/60">연료 / 배기량</th>
                {selectedCars.map((car) => {
                  const trim = car.generations[0]?.modelYears[0]?.trims[0];
                  return (
                    <td key={car.id} className="py-4 px-3 sm:px-6 font-semibold tabular-nums">
                      {trim?.fuelType || "가솔린"} (
                      {trim?.engineDisplacement ? `${trim.engineDisplacement.toLocaleString()} cc` : "전기모터"})
                    </td>
                  );
                })}
              </tr>

              {/* 4. Combined Fuel Efficiency */}
              <tr>
                <th scope="row" className="sticky left-0 z-10 bg-white py-4 px-3 sm:px-6 font-bold text-slate-900 border-r border-slate-200/60">복합 연비</th>
                {selectedCars.map((car) => {
                  const trim = car.generations[0]?.modelYears[0]?.trims[0];
                  return (
                    <td key={car.id} className="py-4 px-3 sm:px-6 font-bold text-slate-800 tabular-nums whitespace-nowrap">
                      {trim?.fuelEfficiencyCombined
                        ? `${trim.fuelEfficiencyCombined} km/L`
                        : trim?.electricEfficiencyCombined
                        ? `${trim.electricEfficiencyCombined} km/kWh`
                        : "-"}
                    </td>
                  );
                })}
              </tr>

              {/* 5. Dimensions */}
              <tr>
                <th scope="row" className="sticky left-0 z-10 bg-white py-4 px-3 sm:px-6 font-bold text-slate-900 border-r border-slate-200/60">
                  전장 × 전폭 × 전고
                  <span className="block text-[10px] font-normal text-slate-600">mm 단위</span>
                </th>
                {selectedCars.map((car) => {
                  const spec = car.generations[0]?.modelYears[0]?.trims[0]?.specs;
                  return (
                    <td key={car.id} className="py-4 px-3 sm:px-6 tabular-nums whitespace-nowrap">
                      {spec?.lengthMm && spec?.widthMm && spec?.heightMm
                        ? `${spec.lengthMm.toLocaleString()} × ${spec.widthMm.toLocaleString()} × ${spec.heightMm.toLocaleString()} mm`
                        : "제원 정보 준비중"}
                    </td>
                  );
                })}
              </tr>

              {/* 6. Seating Capacity */}
              <tr>
                <th scope="row" className="sticky left-0 z-10 bg-white py-4 px-3 sm:px-6 font-bold text-slate-900 border-r border-slate-200/60">승차 정원</th>
                {selectedCars.map((car) => {
                  const trim = car.generations[0]?.modelYears[0]?.trims[0];
                  return (
                    <td key={car.id} className="py-4 px-3 sm:px-6 font-bold tabular-nums whitespace-nowrap">
                      {trim?.seatingCapacity || 5}인승
                    </td>
                  );
                })}
              </tr>

              {/* 7. Estimated Monthly Maintenance */}
              <tr>
                <th scope="row" className="sticky left-0 z-10 bg-white py-4 px-3 sm:px-6 font-bold text-slate-900 border-r border-slate-200/60">
                  월 예상 유지비
                  <span className="block text-[10px] font-normal text-slate-600">
                    유류비 + 자동차세 + 보험료
                  </span>
                </th>
                {selectedCars.map((car) => {
                  const trim = car.generations[0]?.modelYears[0]?.trims[0];
                  const maint = estimateMonthlyMaintenance(
                    trim?.fuelType || "GASOLINE",
                    trim?.engineDisplacement || 1999,
                    trim?.fuelEfficiencyCombined || 12.0
                  );
                  return (
                    <td key={car.id} className="py-4 px-3 sm:px-6 font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                      월 {formatKoreanMoney(maint)}
                    </td>
                  );
                })}
              </tr>

              {/* 8. 3-Year Depreciation Rate */}
              <tr>
                <th scope="row" className="sticky left-0 z-10 bg-white py-4 px-3 sm:px-6 font-bold text-slate-900 border-r border-slate-200/60">
                  중고차 평균 감가율
                  <span className="block text-[10px] font-normal text-slate-600">
                    출고 2~3년차 평균
                  </span>
                </th>
                {selectedCars.map((car) => {
                  const stat = car.marketStats[0];
                  return (
                    <td key={car.id} className="py-4 px-3 sm:px-6 font-extrabold text-amber-700 tabular-nums whitespace-nowrap">
                      {stat ? `-${stat.depreciationRate}% 감가` : "표본 수집중"}
                    </td>
                  );
                })}
              </tr>

              {/* Actions Row */}
              <tr className="bg-slate-50/50">
                <th scope="row" className="sticky left-0 z-10 bg-slate-50 py-5 px-3 sm:py-6 sm:px-6 font-bold text-slate-900 border-r border-slate-200/60">상세 확인</th>
                {selectedCars.map((car) => (
                  <td key={car.id} className="py-5 px-3 sm:py-6 sm:px-6">
                    <div className="flex flex-col gap-1.5 items-start">
                      <Link
                        href={`/new-cars/${car.brand.slug}/${getCanonicalModelSlug(car.brand.slug, car.slug)}`}
                        className="min-h-[44px] px-4 py-2.5 bg-slate-900 hover:bg-blue-600 text-white font-bold rounded-xl text-xs transition-colors inline-flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                      >
                        <span>가격표 & 트림</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                      <Link
                        href={`/new-cars/${car.brand.slug}`}
                        className="min-h-[40px] px-1 inline-flex items-center text-xs font-bold text-blue-600 hover:underline rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 whitespace-nowrap"
                      >
                        {car.brand.nameKo} 전 모델 보기 →
                      </Link>
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Internal links to hubs and calculators */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3">
        <h2 className="text-base font-bold text-slate-900">비교 전 확인하면 좋은 가격표·계산기</h2>
        <div className="flex flex-wrap gap-2 text-xs font-bold">
          <Link href="/new-cars" className="min-h-[40px] inline-flex items-center px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2">신차 가격표 전체</Link>
          <Link href="/used-cars" className="min-h-[40px] inline-flex items-center px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2">중고차 실거래 시세</Link>
          <Link href="/calculator/installment" className="min-h-[40px] inline-flex items-center px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2">할부 월 납입금 계산</Link>
          <Link href="/calculator/tax" className="min-h-[40px] inline-flex items-center px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2">취등록세·자동차세 계산</Link>
          <Link href="/calculator/budget" className="min-h-[40px] inline-flex items-center px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2">예산별 추천 차종</Link>
          <Link href="/lookup" className="min-h-[40px] inline-flex items-center px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2">내 차 시세 조회</Link>
          <Link href="/guide" className="min-h-[40px] inline-flex items-center px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2">자동차 구매 가이드</Link>
        </div>
      </section>

      {/* Bottom Ad Banner */}
      <AdBanner slot="content-bottom-slot" />
    </div>
  );
}
