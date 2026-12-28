import Link from "next/link";
import { BookOpen, HelpCircle, ArrowRight } from "lucide-react";
import type { ModelGuideLinkItem } from "@/lib/model-guide-faq";
import type { FaqItemInput } from "@/lib/seo-jsonld";

interface ModelFaqGuideSectionProps {
  modelName: string;
  faqs: FaqItemInput[];
  guides: ModelGuideLinkItem[];
  accent?: "blue" | "amber";
}

export function ModelFaqGuideSection({
  modelName,
  faqs,
  guides,
  accent = "blue",
}: ModelFaqGuideSectionProps) {
  if (faqs.length === 0 && guides.length === 0) return null;

  const hoverBorder =
    accent === "amber" ? "hover:border-amber-400" : "hover:border-blue-400";
  const badgeColor =
    accent === "amber"
      ? "bg-amber-50 text-amber-700"
      : "bg-blue-50 text-blue-700";

  return (
    <section
      id="model-faq-guides"
      aria-label={`${modelName} 자주 묻는 질문 및 구매 가이드`}
      className="bg-white p-5 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6"
    >
      {faqs.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <HelpCircle
              className={`w-5 h-5 ${accent === "amber" ? "text-amber-600" : "text-blue-600"}`}
              aria-hidden="true"
            />
            <h2 className="text-lg font-black text-slate-900">
              {modelName} 구매 전 자주 묻는 질문
            </h2>
          </div>
          <dl className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {faqs.map((faq) => (
              <div
                key={faq.question}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2"
              >
                <dt className="text-sm font-bold text-slate-900 leading-snug">
                  {faq.question}
                </dt>
                <dd className="text-xs text-slate-600 leading-relaxed">
                  {faq.answer}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {guides.length > 0 && (
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen
                className={`w-4 h-4 ${accent === "amber" ? "text-amber-600" : "text-blue-600"}`}
                aria-hidden="true"
              />
              <h3 className="text-base font-bold text-slate-900">
                {modelName} 관련 자동차 구매 가이드
              </h3>
            </div>
            <Link
              href="/guide"
              className="inline-flex min-h-[44px] items-center px-2 text-xs font-bold text-blue-600 hover:underline rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              전체 가이드 보기 →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {guides.map((guide) => (
              <Link
                key={guide.slug}
                href={guide.href}
                className={`min-w-0 min-h-[44px] p-4 rounded-2xl border border-slate-200 bg-slate-50/70 ${hoverBorder} hover:bg-white transition-all flex flex-col justify-between gap-2 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${badgeColor}`}>
                      {guide.category}
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium">
                      {guide.badge}
                    </span>
                  </div>
                  <div className="font-bold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                    {guide.shortTitle}
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2">
                    {guide.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-600">
                  가이드 읽기 <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
