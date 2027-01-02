import type { Metadata } from "next";
import Link from "next/link";
import AdBanner from "@/components/ads/ad-banner";
import { CalculatorModelLinks } from "@/components/calculator/calculator-model-links";
import { IntegratedCarCalculator } from "@/components/calculator/integrated-car-calculator";
import { DEFAULT_OG_IMAGE } from "@/lib/metadata";
import { buildCalculatorJsonLd } from "@/lib/seo-jsonld";

export const metadata: Metadata = {
  title: "2027 자동차 통합 계산기 | 취등록세·자동차세·할부 원스톱 시뮬레이터 - CAR HUZY",
  description:
    "신차 및 중고차 구입 시 발생하는 취등록세(7%, 경차/친환경차 감면), 연간 자동차세(배기량별 cc당 세액 및 1월 연납 할인), 월 할부 상환액(원리금 균등)과 총소유비용(TCO)을 한 번에 계산하는 올인원 자동차 금융 계산기입니다.",
  keywords: [
    "자동차 계산기",
    "취등록세 계산기",
    "자동차세 계산기",
    "자동차 할부 계산기",
    "신차 견적 계산기",
    "자동차 세금 연납 할인",
    "친환경차 세금 감면",
    "CAR HUZY",
  ],
  alternates: {
    canonical: "https://car.huzy.net/calculator",
  },
  openGraph: {
    title: "자동차 통합 금융 계산기 (취등록세·자동차세·할부) | CAR HUZY",
    description:
      "차량 가격만 넣으면 취등록세, 공채할인, 연간 자동차세, 월 할부금까지 출고와 유지에 드는 모든 비용을 한눈에 시뮬레이션합니다.",
    url: "https://car.huzy.net/calculator",
    type: "website",
    siteName: "CAR HUZY",
    locale: "ko_KR",
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "2027 자동차 통합 계산기 | 취등록세·자동차세·할부 원스톱 시뮬레이터",
    description:
      "취등록세, 연간 자동차세, 월 할부금과 총소유비용을 한 번에 계산하는 올인원 자동차 금융 계산기입니다.",
    images: [DEFAULT_OG_IMAGE.url],
  },
};

export default function CalculatorHubPage() {
  const jsonLd = buildCalculatorJsonLd({
    url: "https://car.huzy.net/calculator",
    name: "CAR HUZY 자동차 통합 세금 및 할부 계산기",
    description:
      "2027년 기준 승용차/경차/전기차 취등록세, 연간 자동차세, 월 할부 원리금 통합 시뮬레이터",
    breadcrumbs: [
      { name: "홈", url: "https://car.huzy.net" },
      { name: "자동차 계산기", url: "https://car.huzy.net/calculator" },
    ],
    faqs: [
      {
        question: "승용차 취등록세 세율과 감면 혜택은 어떻게 되나요?",
        answer:
          "일반 승용차의 취등록세는 차량 공급가액의 7%입니다. 경차는 최대 75만원까지 감면(세율 4%), 하이브리드 차량은 40만원, 전기차 및 수소차는 최대 140만원의 취득세 감면 혜택이 적용됩니다.",
      },
      {
        question: "자동차세 연납 제도는 무엇이며 할인은 얼마나 되나요?",
        answer:
          "자동차세는 매년 6월과 12월 2회에 걸쳐 부과되지만, 1월에 1년 치 세금을 미리 일시납부하면 2~12월분 세액의 약 5% 수준(연간 약 4.57%)을 공제받을 수 있습니다.",
      },
      {
        question: "신차 출고 시 차량 가격 외에 추가로 준비해야 할 현금은 얼마인가요?",
        answer:
          "취등록세(차량가의 약 7%), 지자체 공채 매입/할인 비용(차량가의 1~3%), 증지/인지대 및 번호판 대행 수수료(약 7~10만원), 그리고 의무 가입인 자동차 책임보험료가 추가로 소요됩니다.",
      },
    ],
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="min-h-screen bg-slate-50/50 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <AdBanner slot="page-top-slot" compact />
          <IntegratedCarCalculator />
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              세부 계산기 · 자동차 구매 핵심 가이드
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <Link href="/calculator/budget" className="rounded-2xl border border-slate-200 p-4 hover:border-blue-400 transition-colors">
                <div className="font-bold text-slate-900">예산 맞춤 차량 추천</div>
                <p className="text-slate-500 mt-1">보유 현금·월 납입 한도별 구매 가능 차종</p>
              </Link>
              <Link href="/calculator/tax" className="rounded-2xl border border-slate-200 p-4 hover:border-blue-400 transition-colors">
                <div className="font-bold text-slate-900">2027 자동차세·취등록세</div>
                <p className="text-slate-500 mt-1">연납 할인·다자녀·경차·전기차 감면</p>
              </Link>
              <Link href="/calculator/installment" className="rounded-2xl border border-slate-200 p-4 hover:border-blue-400 transition-colors">
                <div className="font-bold text-slate-900">자동차 할부·잔존가치</div>
                <p className="text-slate-500 mt-1">선수금·거치·금리별 월 납입액 비교</p>
              </Link>
              <Link href="/guide/ev-subsidy" className="rounded-2xl border border-slate-200 p-4 hover:border-emerald-400 transition-colors">
                <div className="font-bold text-slate-900">전기차 국비·지자체 보조금</div>
                <p className="text-slate-500 mt-1">2026 구간별 보조금 및 취득세 감면</p>
              </Link>
              <Link href="/guide/installment-vs-lease" className="rounded-2xl border border-slate-200 p-4 hover:border-amber-400 transition-colors">
                <div className="font-bold text-slate-900">할부 vs 장기렌트 vs 리스</div>
                <p className="text-slate-500 mt-1">개인·사업자 총소유비용(TCO) 비교</p>
              </Link>
            </div>
          </section>
          <CalculatorModelLinks pageKey="hub" />
          <AdBanner slot="content-bottom-slot" />
        </div>
      </div>
    </>
  );
}
