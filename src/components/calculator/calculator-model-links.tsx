import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  getCalculatorModelLinks,
  type CalculatorPageKey,
} from "@/lib/calculator-model-links";

interface CalculatorModelLinksProps {
  pageKey: CalculatorPageKey;
  title?: string;
  description?: string;
}

const DEFAULT_HEADINGS: Record<
  CalculatorPageKey,
  { title: string; description: string }
> = {
  hub: {
    title: "통합 계산기와 함께 보는 대표 차종 가격표",
    description:
      "인기 신차 트림별 공식 가격을 확인한 뒤 취등록세·자동차세·할부금을 바로 대입해 보세요.",
  },
  budget: {
    title: "예산대별 대표 신차·중고차 바로가기",
    description:
      "1천만원대 경차부터 4천만원대 패밀리 SUV까지 예산 구간별 대표 차종 가격과 시세를 바로 비교할 수 있습니다.",
  },
  tax: {
    title: "세제 구간별 대표 차종 가격·제원 확인",
    description:
      "경차·하이브리드·전기차 감면과 배기량 구간별 자동차세가 적용되는 대표 모델 상세 페이지로 이동합니다.",
  },
  installment: {
    title: "할부 조건 비교 인기 차종 가격표",
    description:
      "차량 가격대별 대표 모델의 트림·옵션 가격을 확인하고 원리금균등 월 납입금을 계산해 보세요.",
  },
};

export function CalculatorModelLinks({
  pageKey,
  title,
  description,
}: CalculatorModelLinksProps) {
  const links = getCalculatorModelLinks(pageKey);
  if (links.length === 0) return null;

  const heading = DEFAULT_HEADINGS[pageKey];

  return (
    <section
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4"
      aria-label={title ?? heading.title}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
            {title ?? heading.title}
          </h2>
          <p className="text-xs text-slate-500">
            {description ?? heading.description}
          </p>
        </div>
        {pageKey !== "hub" && (
          <Link
            href="/calculator"
            className="inline-flex min-h-[44px] items-center gap-1.5 self-start sm:self-auto px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-xs font-bold text-slate-800 hover:text-blue-700 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <span>통합 계산기 허브</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {links.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group min-h-[44px] rounded-2xl border border-slate-200 bg-slate-50/50 p-4 hover:border-blue-400 hover:bg-blue-50/40 transition-colors flex flex-col justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <div className="space-y-1">
              <span className="inline-block px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-bold">
                {item.badge}
              </span>
              <div className="text-sm font-bold text-slate-900 group-hover:text-blue-700 flex items-center justify-between gap-2">
                <span>{item.label}</span>
                <ArrowRight
                  className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:text-blue-600 transition-colors"
                  aria-hidden="true"
                />
              </div>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              {item.description}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
