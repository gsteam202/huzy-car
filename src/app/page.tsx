import { DEFAULT_OG_IMAGE_URL } from "@/lib/seo-jsonld";
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/db";
import { HeroBudgetFinder } from "@/components/home/hero-budget-finder";
import { calculateInstallment, formatKoreanMoney } from "@/lib/finance";
import AdBanner from "@/components/ads/ad-banner";
import { CarImage } from "@/components/cars/car-image";
import { CAR_GUIDES } from "@/lib/car-guides";
import { dedupeCanonicalModels, getCanonicalModelSlug } from "@/lib/canonical-slug";
import { carDisplayName } from "@/lib/metadata";
import {
  Car,
  ChevronRight,
  TrendingDown,
  Sparkles,
  Zap,
  Leaf,
  Users,
  Compass,
  FileText,
  CheckCircle2,
} from "lucide-react";

export const revalidate = 60; // ISR cache 60s for high performance & fresh data

export const metadata = {
  alternates: {
    canonical: "https://car.huzy.net",
  },
};

export default async function HomePage() {
  const [modelsResult, listingsResult, postsResult] = await Promise.allSettled([
    prisma.carModel.findMany({
      where: { isDiscontinued: false },
      take: 6,
      orderBy: [{ viewCount: "desc" }, { id: "asc" }],
      include: {
        brand: true,
        generations: {
          where: { isCurrent: true },
          take: 1,
          include: {
            modelYears: {
              take: 1,
              orderBy: { year: "desc" },
              include: {
                trims: {
                  take: 1,
                  where: { price: { gt: 0 } },
                  orderBy: { price: "asc" },
                  omit: { standardFeaturesJson: true },
                },
              },
            },
          },
        },
      },
    }),
    prisma.usedCarListing.findMany({
      where: { listingStatus: "ACTIVE" },
      take: 4,
      orderBy: { listedAt: "desc" },
      omit: { inspectionDetailsJson: true },
      include: {
        brand: true,
        model: true,
      },
    }),
    prisma.post.findMany({
      take: 4,
      orderBy: { createdAt: "desc" },
      include: {
        board: true,
        author: { select: { nickname: true } },
      },
    }),
  ]);

  const popularModels = dedupeCanonicalModels(
    modelsResult.status === "fulfilled" ? modelsResult.value : [],
  );
  const usedListings = listingsResult.status === "fulfilled" ? listingsResult.value : [];
  const recentPosts = postsResult.status === "fulfilled" ? postsResult.value : [];

  // Vehicle categories
  const categories = [
    { type: "SEDAN", name: "세단", desc: "안락한 승차감과 고연비", icon: Car },
    { type: "SUV", name: "SUV", desc: "넓은 시야와 패밀리 공간", icon: Compass },
    { type: "RV", name: "RV / 미니밴", desc: "다인승 패밀리 여행 최적화", icon: Users },
    { type: "COMPACT", name: "경차", desc: "취등록세 감면 및 도심 주차", icon: Sparkles },
  ];

  const fuelBadges = [
    { key: "HYBRID", label: "하이브리드", icon: Leaf, color: "text-emerald-700 bg-emerald-50 border-emerald-200" },
    { key: "ELECTRIC", label: "전기차 (EV)", icon: Zap, color: "text-blue-700 bg-blue-50 border-blue-200" },
  ];

  const homeLinks = [
    { name: "신차 가격표", url: "https://car.huzy.net/new-cars" },
    { name: "중고차 실거래 시세", url: "https://car.huzy.net/used-cars" },
    { name: "자동차 통합 계산기", url: "https://car.huzy.net/calculator" },
    { name: "예산 맞춤 차량 추천 계산기", url: "https://car.huzy.net/calculator/budget" },
    { name: "자동차세·취등록세 계산기", url: "https://car.huzy.net/calculator/tax" },
    { name: "자동차 할부 계산기", url: "https://car.huzy.net/calculator/installment" },
    { name: "신차·중고차 비교", url: "https://car.huzy.net/compare" },
    { name: "자동차 구매 가이드", url: "https://car.huzy.net/guide" },
    { name: "차량 간편 조회", url: "https://car.huzy.net/lookup" },
    { name: "자동차 커뮤니티", url: "https://car.huzy.net/community" },
    ...popularModels.map((m) => ({
      name: `${carDisplayName(m.brand.nameKo, m.nameKo)} 신차 가격표`,
      url: `https://car.huzy.net/new-cars/${m.brand.slug}/${getCanonicalModelSlug(m.brand.slug, m.slug)}`,
    })),
  ];

  const homeJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": "https://car.huzy.net/#webpage",
    url: "https://car.huzy.net/",
    name: "CAR HUZY - 대한민국 신차·중고차 가격 비교 및 예산 맞춤 추천",
    description:
      "내 보유 현금과 월 납입금으로 살 수 있는 자동차를 즉시 계산하고 추천해 드립니다. 현대, 기아, 제네시스, 수입차 신차 가격표 및 감가율 분석 중고차 실거래 시세 비교.",
    inLanguage: "ko-KR",
    isPartOf: { "@id": "https://car.huzy.net/#website" },
    image: DEFAULT_OG_IMAGE_URL,
    primaryImageOfPage: {
      "@type": "ImageObject",
      url: DEFAULT_OG_IMAGE_URL,
    },
    mainEntity: {
      "@type": "ItemList",
      name: "CAR HUZY 주요 자동차 서비스",
      numberOfItems: homeLinks.length,
      itemListElement: homeLinks.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        url: item.url,
      })),
    },
  };

  return (
    <div className="space-y-12 pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }}
      />
      {/* 0. Top Ad Banner immediately below header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        <AdBanner slot="page-top-slot" compact />
      </div>

      {/* 1. Hero: 내 예산으로 어떤 차를 살 수 있을까? */}
      <HeroBudgetFinder />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* 2. Popular New Cars (인기 신차) */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
            <div className="min-w-0">
              <div className="text-xs font-bold text-blue-600 uppercase tracking-wider">
                NEW CAR RANKING
              </div>
              <h2 className="break-keep text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                사이트 조회수가 높은 신차
              </h2>
            </div>
            <Link
              href="/new-cars"
              className="shrink-0 whitespace-nowrap text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 group"
            >
              <span>전체 신차 보기</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {modelsResult.status === "rejected" && <p role="status" className="col-span-full text-sm text-slate-600">신차 정보를 일시적으로 불러오지 못했습니다.</p>}
            {popularModels.map((m) => {
              const baseTrim = m.generations[0]?.modelYears[0]?.trims[0];
              const price = baseTrim?.price ?? (m.minPrice > 0 ? m.minPrice : null);
              const estMonthly = price !== null ? calculateInstallment({ vehiclePrice: price, downPayment: Math.round(price * 0.2), termMonths: 48, annualRatePct: 5.5, skipComparisons: true }).monthlyPayment : null;

              const canonicalModelSlug = getCanonicalModelSlug(m.brand.slug, m.slug);

              return (
                <Link
                  key={m.id}
                  href={`/new-cars/${m.brand.slug}/${canonicalModelSlug}`}
                  className="group bg-white rounded-2xl overflow-hidden border border-slate-200/80 hover:border-blue-400 hover:shadow-xl transition-all duration-200 flex flex-col"
                >
                  <div className="relative h-48 bg-slate-100 overflow-hidden">
                    <CarImage
                      src={m.imageUrl}
                      alt={m.nameKo}
                      modelSlug={canonicalModelSlug}
                      showOfficialBadge
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 text-xs font-bold rounded-lg bg-blue-600 text-white shadow-sm z-10">
                      신차
                    </span>
                    <span className="absolute top-3 right-3 px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-900/80 text-white backdrop-blur-sm z-10">
                      {m.brand.nameKo}
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-lg text-slate-900 group-hover:text-blue-600 transition-colors">
                        {m.nameKo}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">{m.nameEn}</p>
                    </div>

                    <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <div className="text-[11px] text-slate-600 font-medium">판매 가격</div>
                        <div className="text-base font-extrabold text-slate-900">
                          {price !== null ? `${formatKoreanMoney(price)}부터` : "가격 확인 중"}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] text-blue-600 font-medium">예상 월 납입금</div>
                        <div className="text-sm font-black text-blue-700">
                          {estMonthly !== null ? `월 약 ${formatKoreanMoney(estMonthly)}` : "산정 불가"}
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <p className="text-sm text-slate-600">월 납입금은 차량 표시 가격, 선수금 20%, 48개월 원리금균등, 연 5.5% 가정입니다. 취득세·보험료·기타 비용은 포함하지 않으며 실제 금융 견적과 다를 수 있습니다.</p>

        {/* Mid Ad Banner */}
        <AdBanner slot="content-mid-slot" />

        {/* 3. Popular Used Cars (인기 중고차) */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
            <div className="min-w-0">
              <div className="text-xs font-bold text-amber-700 uppercase tracking-wider">
                USED CAR MARKET
              </div>
              <h2 className="break-keep text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                최근 등록된 중고차
              </h2>
            </div>
            <Link
              href="/used-cars"
              className="shrink-0 whitespace-nowrap text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 group"
            >
              <span>전체 중고차 시세</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {listingsResult.status === "rejected" && <p role="status" className="col-span-full text-sm text-slate-600">중고차 정보를 일시적으로 불러오지 못했습니다.</p>}
            {usedListings.map((u) => {
              const canonicalModelSlug = getCanonicalModelSlug(u.brand.slug, u.model.slug);
              return (
              <Link
                key={u.id}
                href={`/used-cars/${u.brand.slug}/${canonicalModelSlug}`}
                className="group bg-white rounded-2xl overflow-hidden border border-slate-200/80 hover:border-amber-400 hover:shadow-xl transition-all duration-200 flex flex-col"
              >
                <div className="relative h-40 bg-slate-100 overflow-hidden">
                  <CarImage
                    src={u.imageUrl}
                    alt={u.title}
                    modelSlug={canonicalModelSlug}
                  />
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 text-xs font-bold rounded-md bg-amber-700 text-white shadow-sm z-10">
                    {u.isCertified ? "인증중고" : "등록 매물"}
                  </span>
                  <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 text-[11px] font-medium rounded bg-black/60 text-white z-10">
                    {u.region}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 group-hover:text-amber-700 transition-colors line-clamp-2">
                      {u.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-2">
                      <span>{u.year}년식</span>
                      <span>•</span>
                      <span>{u.mileageKm.toLocaleString()}km</span>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs text-slate-600">판매가</span>
                    <span className="text-base font-extrabold text-slate-900">
                      {u.price > 0 ? formatKoreanMoney(u.price) : "가격 확인 중"}
                    </span>
                  </div>
                </div>
              </Link>
              );
            })}
          </div>
        </section>

        {/* 4. Vehicle Type Explorer */}
        <section className="space-y-6">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              원하는 차종별로 한눈에 둘러보기
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              라이프스타일에 맞춘 다양한 세그먼트별 인기 모델 가격표
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat.type}
                href={`/new-cars?type=${cat.type}`}
                className="bg-white p-6 rounded-2xl border border-slate-200 hover:border-blue-500 hover:shadow-lg transition-all text-center group flex flex-col items-center gap-3"
              >
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <cat.icon className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 group-hover:text-blue-600">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">{cat.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Bottom Ad Banner */}
        <AdBanner slot="content-bottom-slot" />

        {/* 5. New vs Used Comparative Buying Guide */}
        <section className="bg-gradient-to-r from-slate-900 to-blue-950 text-white rounded-3xl p-8 sm:p-12 relative overflow-hidden">
          <div className="max-w-2xl space-y-4 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />
              <span>스마트한 자동차 구매 의사결정 가이드</span>
            </div>

            <h2 className="text-2xl sm:text-4xl font-black tracking-tight leading-snug">
              신차를 살까, 2~3년 된 중고차를 살까?
            </h2>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              신차의 무상 보증 및 잔가 가치와 중고차의 감가상각 혜택을 과학적으로 비교해보세요.
              카휴지는 실제 감가율 데이터와 월별 유지비를 종합해 총소유비용(TCO)을 분석해 드립니다.
            </p>

            <div className="pt-4 flex flex-wrap gap-3">
              <Link
                href="/compare"
                className="px-6 py-3 bg-blue-600 hover:bg-blue-500 font-bold rounded-xl text-sm transition-colors shadow-lg shadow-blue-600/30"
              >
                차량 1:1 비교하러 가기
              </Link>
              <Link
                href="/calculator/installment"
                className="px-6 py-3 bg-white/10 hover:bg-white/20 font-bold rounded-xl text-sm transition-colors border border-white/20"
              >
                할부 견적 시뮬레이터
              </Link>
              <Link
                href="/guide"
                className="px-6 py-3 bg-white/10 hover:bg-white/20 font-bold rounded-xl text-sm transition-colors border border-white/20"
              >
                세금·보조금 가이드
              </Link>
            </div>
          </div>
        </section>

        {/* 5.5 Featured Auto Guides (SEO & Session Depth) */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
            <div className="min-w-0">
              <div className="text-xs font-bold text-blue-600 uppercase tracking-wider">
                AUTO BUYING GUIDES
              </div>
              <h2 className="break-keep text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                전기차 보조금 · 세금 · 중고차 검증 가이드
              </h2>
            </div>
            <Link
              href="/guide"
              className="shrink-0 whitespace-nowrap text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 group"
            >
              <span>전체 가이드 보기</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {CAR_GUIDES.map((g) => (
              <Link
                key={g.slug}
                href={`/guide/${g.slug}`}
                className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all flex flex-col justify-between gap-3 group"
              >
                <div className="space-y-1.5">
                  <span className="inline-block px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-bold">
                    {g.category}
                  </span>
                  <h3 className="font-bold text-sm text-slate-900 group-hover:text-blue-600 line-clamp-2">
                    {g.shortTitle}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {g.description}
                  </p>
                </div>
                <span className="text-xs font-bold text-blue-600">자세히 읽기 →</span>
              </Link>
            ))}
          </div>
        </section>

        {/* 6. Recent Community Posts */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                COMMUNITY
              </div>
              <h2 className="break-keep text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                차주 및 예비 구매자 커뮤니티
              </h2>
            </div>
            <Link
              href="/community"
              className="shrink-0 whitespace-nowrap text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 group"
            >
              <span>전체 게시판</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {postsResult.status === "rejected" && <p role="status" className="col-span-full text-sm text-slate-600">커뮤니티 정보를 일시적으로 불러오지 못했습니다.</p>}
            {recentPosts.map((p) => (
              <Link
                key={p.id}
                href={`/community/${p.id}`}
                className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 text-[11px] font-bold rounded bg-slate-100 text-slate-600">
                      {p.board.name}
                    </span>
                    <span className="text-xs text-slate-600">
                      {p.author.nickname}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 hover:text-blue-600 line-clamp-1">
                    {p.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {p.content}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                  <span>조회 {p.viewCount} • 좋아요 {p.likeCount}</span>
                  <span>댓글 {p.commentCount}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
