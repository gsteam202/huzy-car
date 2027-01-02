import Link from "next/link";
import type { Metadata } from "next";
import { BookOpen, Clock, ArrowRight, Calculator, ShieldCheck } from "lucide-react";
import AdBanner from "@/components/ads/ad-banner";
import { ContextualCrossLinks } from "@/components/common/contextual-cross-links";
import { CAR_GUIDES } from "@/lib/car-guides";
import { DEFAULT_OG_IMAGE } from "@/lib/metadata";
import { buildItemListJsonLd, DEFAULT_OG_IMAGE_URL } from "@/lib/seo-jsonld";

export const metadata: Metadata = {
  title: "2027 자동차 구매·세금·전기차 보조금 가이드 | CAR HUZY",
  description:
    "전기차 보조금, 2027 자동차세 연납·취등록세 감면표, 중고차 구매 체크리스트, 신차 할부 vs 장기렌트·리스 총비용 비교 가이드를 확인하세요.",
  keywords: [
    "자동차 구매 가이드",
    "전기차 보조금",
    "자동차세 연납",
    "취등록세 감면",
    "중고차 체크리스트",
    "장기렌트 리스 비교",
    "CAR HUZY",
  ],
  alternates: {
    canonical: "https://car.huzy.net/guide",
  },
  openGraph: {
    title: "2027 자동차 구매·세금·보조금 가이드 | CAR HUZY",
    description:
      "실제 차량 구매 전 꼭 알아야 할 세금, 전기차 보조금, 중고차 검증 및 할부·렌트 총비용 비교 가이드.",
    url: "https://car.huzy.net/guide",
    siteName: "CAR HUZY",
    locale: "ko_KR",
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "2027 자동차 구매·세금·전기차 보조금 가이드 | CAR HUZY",
    description:
      "전기차 보조금, 2027 자동차세 연납·취등록세 감면표, 중고차 구매 체크리스트, 신차 할부 vs 장기렌트·리스 총비용 비교 가이드를 확인하세요.",
    images: [DEFAULT_OG_IMAGE.url],
  },
};

export default function CarGuideIndexPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": "https://car.huzy.net/guide#breadcrumb",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "홈", item: "https://car.huzy.net" },
          { "@type": "ListItem", position: 2, name: "구매 가이드", item: "https://car.huzy.net/guide" },
        ],
      },
      {
        "@type": "CollectionPage",
        "@id": "https://car.huzy.net/guide#webpage",
        name: "2027 자동차 구매·세금·보조금 가이드",
        url: "https://car.huzy.net/guide",
        inLanguage: "ko-KR",
        isPartOf: { "@id": "https://car.huzy.net/#website" },
        breadcrumb: { "@id": "https://car.huzy.net/guide#breadcrumb" },
        image: DEFAULT_OG_IMAGE_URL,
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: DEFAULT_OG_IMAGE_URL,
        },
        mainEntity: buildItemListJsonLd(
          "2027 자동차 구매·세금·보조금 가이드",
          CAR_GUIDES.map((g) => ({
            name: g.title,
            url: `https://car.huzy.net/guide/${g.slug}`,
          })),
          { id: "https://car.huzy.net/guide#list" },
        ),
        hasPart: CAR_GUIDES.map((g) => ({
          "@type": "Article",
          headline: g.title,
          url: `https://car.huzy.net/guide/${g.slug}`,
          dateModified: g.updatedAt,
        })),
      },
    ],
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <AdBanner slot="page-top-slot" compact />

      <header className="space-y-3 border-b border-slate-200 pb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200">
          <BookOpen className="w-3.5 h-3.5" />
          <span>2027 자동차 구매 인텔리전스</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
          자동차 구매 · 세금 · 보조금 핵심 가이드
        </h1>
        <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
          신차와 중고차 계약 전 반드시 확인해야 할 전기차 보조금, 취등록세·자동차세 절세 기준,
          허위매물 예방 체크리스트와 할부·장기렌트 총비용 비교 정보를 한눈에 정리했습니다.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {CAR_GUIDES.map((guide) => (
          <Link
            key={guide.slug}
            href={`/guide/${guide.slug}`}
            className="group bg-white rounded-3xl border border-slate-200 p-6 hover:border-blue-400 hover:shadow-xl transition-all flex flex-col justify-between gap-5"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-bold border border-blue-100">
                  {guide.category}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                  <Clock className="w-3.5 h-3.5" />
                  약 {guide.readMinutes}분 읽기
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 group-hover:text-blue-600 transition-colors leading-snug">
                {guide.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                {guide.description}
              </p>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-blue-600">
              <span>{guide.badge}</span>
              <span className="inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                가이드 보기 <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>

      <AdBanner slot="content-mid-slot" />

      <section className="rounded-3xl bg-slate-900 text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-300">
            <ShieldCheck className="w-4 h-4" />
            <span>내 예산에 맞춘 차량 비용 시뮬레이션</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black">
            읽은 내용을 내 차량 가격으로 바로 계산해 보세요
          </h2>
          <p className="text-xs sm:text-sm text-slate-300">
            취등록세, 공채 할인, 연간 자동차세와 원리금균등 월 할부금을 10초 만에 확인할 수 있습니다.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            href="/calculator/tax"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold transition-colors"
          >
            <Calculator className="w-4 h-4" />
            취등록세·자동차세 계산
          </Link>
          <Link
            href="/calculator/installment"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-bold transition-colors"
          >
            할부 월 납입금 계산
          </Link>
        </div>
      </section>

      <ContextualCrossLinks currentPath="/guide" />

      <AdBanner slot="content-bottom-slot" />
    </div>
  );
}
