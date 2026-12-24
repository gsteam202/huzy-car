import type { Metadata } from "next";
import { DEFAULT_OG_IMAGE } from "@/lib/metadata";
import { buildCalculatorJsonLd } from "@/lib/seo-jsonld";

export const metadata: Metadata = {
  title: "내 예산 맞춤 자동차 추천 계산기 | 월 소득·보유 현금별 구매 가능 차종 - CAR HUZY",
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
    title: "내 소득 & 예산 맞춤 자동차 추천 | CAR HUZY",
    description: "보유 자금과 월 유지비 한도를 입력하면 최적의 추천 차종 리스트를 안내합니다.",
    url: "https://car.huzy.net/calculator/budget",
    siteName: "CAR HUZY",
    locale: "ko_KR",
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "내 예산 맞춤 자동차 추천 계산기 | CAR HUZY",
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
    faqs: [
      {
        question: "내 연봉으로 적정한 자동차 구매 예산은 얼마인가요?",
        answer:
          "통상 자동차 총 구매 예산은 세후 연소득의 50~70% 이내, 월 할부금과 유류비·보험료를 합한 총 유지비는 월 실수령액의 15~20% 이내로 맞추는 것이 재무적으로 안전합니다.",
      },
      {
        question: "신차와 중고차 예산 계산 시 차이는 무엇인가요?",
        answer:
          "신차는 출고가 외 취등록세(약 7%)·공채·부대비용을 합산해야 하며, 중고차는 초기 감가가 반영된 시세 기준으로 이전등록비와 정비 예비비를 함께 고려하는 것이 좋습니다.",
      },
      {
        question: "보유 현금(선수금)이 적을 때도 추천 차종을 확인할 수 있나요?",
        answer:
          "네. 가용 현금과 월 납입 가능 한도를 입력하면 선수금 비중과 할부 기간을 반영해 신차·중고차별 구매 가능한 차종 리스트를 바로 확인할 수 있습니다.",
      },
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
