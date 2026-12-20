import { Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import type { Prisma, VehicleType } from "@prisma/client";
import { calculateAcquisitionTax, formatKoreanMoney } from "@/lib/finance";
import AdBanner from "@/components/ads/ad-banner";
import { CarImage } from "@/components/cars/car-image";
import { DEFAULT_OG_IMAGE, carDisplayName } from "@/lib/metadata";
import { ChevronRight } from "lucide-react";

export const revalidate = 300;

interface Props {
  params: Promise<{ brand: string }>;
  searchParams: Promise<{ type?: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand: brandSlug } = await params;
  const brand = await prisma.carBrand.findFirst({
    where: { slug: brandSlug, isActive: true },
    select: { slug: true, nameKo: true, nameEn: true },
  });
  if (!brand) notFound();

  const url = `https://car.huzy.net/new-cars/${brand.slug}`;
  return {
    title: `${brand.nameKo} 신차 가격표 · 전 모델 트림·취등록세 비교 | CAR HUZY`,
    description: `${brand.nameKo}(${brand.nameEn}) 전 모델 신차 출고가, 연료·트림 구성, 예상 취등록세와 월 할부금 계산까지 한눈에 비교하세요.`,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      title: `${brand.nameKo} 신차 가격표 및 트림 비교 | CAR HUZY`,
      description: `${brand.nameKo} 라인업별 최저·최고 가격표와 취등록세·할부 견적을 확인하세요.`,
      url,
      siteName: "CAR HUZY",
      locale: "ko_KR",
      type: "website",
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: `${brand.nameKo} 신차 가격표 · 전 모델 트림·취등록세 비교 | CAR HUZY`,
      description: `${brand.nameKo} 전 모델 신차 출고가와 예상 취등록세·할부금을 비교하세요.`,
      images: [DEFAULT_OG_IMAGE.url],
    },
  };
}

export default async function BrandNewCarsPage({ params, searchParams }: Props) {
  const { brand: brandSlug } = await params;
  const { type } = await searchParams;

  const [brand, brands] = await Promise.all([
    prisma.carBrand.findFirst({
      where: { slug: brandSlug, isActive: true },
      select: { id: true, slug: true, nameKo: true, nameEn: true, country: true },
    }),
    prisma.carBrand.findMany({
      where: { isActive: true },
      orderBy: { orderIndex: "asc" },
      select: { slug: true, nameKo: true },
    }),
  ]);

  if (!brand) notFound();

  const validTypes = new Set<string>(["SEDAN", "SUV", "RV", "COMPACT", "HATCHBACK", "WAGON", "COUPE", "CONVERTIBLE", "TRUCK", "VAN"]);
  const where: Prisma.CarModelWhereInput = { brandId: brand.id };
  if (type && validTypes.has(type)) where.vehicleType = type as VehicleType;

  const models = await prisma.carModel.findMany({
    where,
    include: {
      brand: true,
      generations: {
        where: { isCurrent: true },
        orderBy: { startYear: "desc" },
        take: 1,
        include: {
          modelYears: {
            orderBy: { year: "desc" },
            take: 1,
            include: {
              trims: {
                orderBy: { price: "asc" },
                take: 3,
              },
            },
          },
        },
      },
    },
    orderBy: { viewCount: "desc" },
  });

  const validMinPrices = models.map((m) => m.minPrice).filter((p) => p > 0);
  const validMaxPrices = models.map((m) => m.maxPrice).filter((p) => p > 0);
  const lowestPrice = validMinPrices.length > 0 ? Math.min(...validMinPrices) : 0;
  const highestPrice = validMaxPrices.length > 0 ? Math.max(...validMaxPrices) : 0;
  const estTax = lowestPrice > 0 ? calculateAcquisitionTax(lowestPrice) : 0;

  const pageUrl = `https://car.huzy.net/new-cars/${brand.slug}`;
  const listModels = models.slice(0, 36);
  const faqLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "홈", item: "https://car.huzy.net" },
          { "@type": "ListItem", position: 2, name: "신차 가격표", item: "https://car.huzy.net/new-cars" },
          { "@type": "ListItem", position: 3, name: brand.nameKo, item: pageUrl },
        ],
      },
      {
        "@type": "CollectionPage",
        "@id": `${pageUrl}#webpage`,
        name: `${brand.nameKo} 신차 가격표 및 전 모델 비교`,
        url: pageUrl,
        inLanguage: "ko-KR",
        isPartOf: { "@id": "https://car.huzy.net/#website" },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: "https://car.huzy.net/icon-512.png",
        },
        mainEntity: {
          "@type": "ItemList",
          name: `${brand.nameKo} 신차 모델 라인업`,
          numberOfItems: models.length,
          itemListElement: listModels.map((m, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: carDisplayName(brand.nameKo, m.nameKo),
            url: `https://car.huzy.net/new-cars/${brand.slug}/${m.slug}`,
          })),
        },
      },
      {
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `${brand.nameKo} 신차 시작 가격은 얼마부터인가요?`,
        acceptedAnswer: {
          "@type": "Answer",
          text:
            lowestPrice > 0
              ? `현재 등록된 ${brand.nameKo} 신차 ${models.length}개 모델 기준 시작 출고가는 약 ${formatKoreanMoney(lowestPrice)}부터 최고 ${formatKoreanMoney(highestPrice)} 범위입니다.`
              : `${brand.nameKo}의 세부 트림별 공식 출고가와 취득비용을 모델 상세 페이지에서 확인할 수 있습니다.`,
        },
      },
      {
        "@type": "Question",
        name: `${brand.nameKo} 신차 구매 시 취등록세는 얼마나 나오나요?`,
        acceptedAnswer: {
          "@type": "Answer",
          text:
            estTax > 0
              ? `승용차 기준 차량가액(공급가액)의 7% 취득세가 적용되며, 시작가 ${formatKoreanMoney(lowestPrice)} 차량 기준 예상 취득세는 약 ${formatKoreanMoney(estTax)} 수준입니다(경차·하이브리드·전기차 감면 별도).`
              : "비영업용 승용차는 차량 가격의 7%가 기본 취득세로 부과되며 친환경차는 법정 한도 내 감면이 적용됩니다.",
        },
      },
    ],
      },
    ],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />

      <AdBanner slot="page-top-slot" compact />

      <nav className="flex items-center gap-1.5 text-xs text-slate-500" aria-label="이동 경로">
        <Link href="/" className="hover:text-slate-900">홈</Link>
        <span>›</span>
        <Link href="/new-cars" className="hover:text-slate-900">신차 가격표</Link>
        <span>›</span>
        <span className="font-bold text-slate-900">{brand.nameKo}</span>
      </nav>

      <div className="border-b border-slate-200 pb-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
              {brand.nameEn} LINEUP & PRICE
            </span>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight mt-1">
              {brand.nameKo} 신차 가격표 및 전 모델 비교
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/used-cars/${brand.slug}`}
              className="px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-xs font-bold text-amber-800 hover:bg-amber-100 transition-colors"
            >
              {brand.nameKo} 중고차 시세 보기 →
            </Link>
            <Link
              href="/calculator/tax"
              className="px-3.5 py-2 rounded-xl bg-blue-600 text-xs font-bold text-white hover:bg-blue-700 transition-colors"
            >
              취등록세 계산기
            </Link>
          </div>
        </div>
        <p className="text-sm text-slate-500">
          {brand.nameKo} 현재 판매 중인 <strong>{models.length}개</strong> 모델의 공식 출고가, 트림별 연료 라인업, 취등록세 및 할부 견적을 비교하세요.
          {lowestPrice > 0 && (
            <> 가격대 <strong>{formatKoreanMoney(lowestPrice)} ~ {formatKoreanMoney(highestPrice)}</strong></>
          )}
        </p>
      </div>

      {/* Brand Tabs linking to indexable /new-cars/[brand] */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <Link
          href="/new-cars"
          className="px-4 py-2 rounded-xl text-xs font-bold shrink-0 bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 transition-all"
        >
          전체 브랜드
        </Link>
        {brands.map((b) => (
          <Link
            key={b.slug}
            href={`/new-cars/${b.slug}`}
            className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
              b.slug === brand.slug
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
            href={t.key ? `/new-cars/${brand.slug}?type=${t.key}` : `/new-cars/${brand.slug}`}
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

      {models.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          선택한 조건에 해당하는 {brand.nameKo} 신차 모델이 없습니다.{" "}
          <Link href={`/new-cars/${brand.slug}`} className="text-blue-600 font-bold underline">
            전체 차종 보기
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {models.map((m, idx) => {
            const trims = m.generations[0]?.modelYears[0]?.trims || [];
            return (
              <Fragment key={m.id}>
                {(idx === 5 || (idx > 5 && (idx - 5) % 12 === 0)) && models.length - idx > 3 && (
                  <div className="col-span-1 sm:col-span-2 lg:col-span-3 py-2">
                    <AdBanner slot="content-mid-slot" />
                  </div>
                )}
                <Link
                  href={`/new-cars/${brand.slug}/${m.slug}`}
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
                        {brand.nameKo}
                      </span>
                      <span className="absolute top-3 right-3 px-2 py-0.5 text-xs font-semibold rounded-md bg-slate-900/80 text-white z-10">
                        {m.vehicleType}
                      </span>
                    </div>
                    <div className="p-5 space-y-3">
                      <div>
                        <h2 className="font-extrabold text-lg text-slate-900 group-hover:text-blue-600 transition-colors">
                          {m.nameKo}
                        </h2>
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
      )}

      {/* Buying Guide Links */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <h2 className="text-base font-bold text-slate-900">{brand.nameKo} 신차 구매 전 필수 계산 도구</h2>
        <div className="flex flex-wrap gap-2.5 text-xs font-bold">
          <Link href="/calculator/tax" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700">
            취등록세·자동차세 계산
          </Link>
          <Link href="/calculator/installment" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700">
            월 할부금 시뮬레이션
          </Link>
          <Link href="/calculator/budget" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700">
            예산별 추천 차종 찾기
          </Link>
          <Link href="/compare" className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700">
            모델 제원·가격 비교
          </Link>
        </div>
      </div>

      <AdBanner slot="content-bottom-slot" />
    </div>
  );
}
