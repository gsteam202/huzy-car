import type { Metadata } from "next";
import { DEFAULT_OG_IMAGE } from "@/lib/metadata";
import { buildCalculatorJsonLd } from "@/lib/seo-jsonld";

export const metadata: Metadata = {
  title: "예산별 자동차 추천 계산기 · 월 소득·현금 맞춤 차종 | CAR HUZY",
  description:
    "내 월 소득과 가용 현금, 월 유지비 한도에 딱 맞는 신차 및 중고차를 맞춤 추천해 드리는 스마트 자동차 예산 플래너.",
  keywords: [
    "예산별 자동차 추천",
    "월급 자동차 추천",
    "사회초년생 첫차 추천",
    "내 소득에 맞는 차",
    "자동차 유지비 계산",
    "CAR HUZY",
  ],
  alternates: {
    canonical: "https://car.huzy.net/calculator/budget",
  },
  openGraph: {
    title: "예산별 자동차 추천 계산기 · 월 소득·현금 맞춤 차종 | CAR HUZY",
    description: "보유 자금과 월 유지비 한도를 입력하면 최적의 추천 차종 리스트를 안내합니다.",
    url: "https://car.huzy.net/calculator/budget",
    siteName: "CAR HUZY",
    locale: "ko_KR",
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "예산별 자동차 추천 계산기 · 월 소득·현금 맞춤 차종 | CAR HUZY",
    description: "보유 자금과 월 유지비 한도를 입력하면 최적의 추천 차종 리스트를 안내합니다.",
    images: [DEFAULT_OG_IMAGE.url],
  },
};

export default function BudgetLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = buildCalculatorJsonLd({
    url: "https://car.huzy.net/calculator/budget",
    name: "CAR HUZY 내 예산 맞춤 자동차 추천 계산기",
    description:
      "내 월 소득과 가용 현금, 월 유지비 한도에 딱 맞는 신차 및 중고차를 맞춤 추천해 드리는 스마트 자동차 예산 플래너",
    breadcrumbs: [
      { name: "홈", url: "https://car.huzy.net" },
      { name: "자동차 계산기", url: "https://car.huzy.net/calculator" },
      { name: "내 예산 맞춤 추천 계산기", url: "https://car.huzy.net/calculator/budget" },
    ],
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {children}
    </>
  );
}
