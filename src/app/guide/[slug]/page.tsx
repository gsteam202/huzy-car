import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  HelpCircle,
} from "lucide-react";
import AdBanner from "@/components/ads/ad-banner";
import { ContextualCrossLinks } from "@/components/common/contextual-cross-links";
import { CAR_GUIDES, getCarGuideBySlug, getGuideModelLinks } from "@/lib/car-guides";
import { DEFAULT_OG_IMAGE, buildNotFoundMetadata } from "@/lib/metadata";

interface Props {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return CAR_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const guide = getCarGuideBySlug(slug);
  if (!guide) {
    return buildNotFoundMetadata("가이드를 찾을 수 없습니다 | CAR HUZY");
  }

  const canonical = `https://car.huzy.net/guide/${guide.slug}`;
  return {
    title: `${guide.shortTitle} | CAR HUZY`,
    description: guide.description,
    keywords: guide.keywords,
    alternates: { canonical },
    openGraph: {
      title: guide.title,
      description: guide.description,
      url: canonical,
      type: "article",
      siteName: "CAR HUZY",
      locale: "ko_KR",
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: guide.title,
      description: guide.description,
      images: [DEFAULT_OG_IMAGE.url],
    },
  };
}

export default async function CarGuideDetailPage({ params }: Props) {
  const { slug } = await params;
  const guide = getCarGuideBySlug(slug);
  if (!guide) notFound();

  const related = CAR_GUIDES.filter((g) => g.slug !== guide.slug);
  const modelLinks = getGuideModelLinks(guide.slug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": `https://car.huzy.net/guide/${guide.slug}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "홈", item: "https://car.huzy.net" },
          { "@type": "ListItem", position: 2, name: "구매 가이드", item: "https://car.huzy.net/guide" },
          {
            "@type": "ListItem",
            position: 3,
            name: guide.shortTitle,
            item: `https://car.huzy.net/guide/${guide.slug}`,
          },
        ],
      },
      {
        "@type": "Article",
        "@id": `https://car.huzy.net/guide/${guide.slug}#article`,
        url: `https://car.huzy.net/guide/${guide.slug}`,
        headline: guide.title,
        description: guide.description,
        datePublished: guide.publishedAt,
        dateModified: guide.updatedAt,
        inLanguage: "ko-KR",
        image: "https://car.huzy.net/icon-512.png",
        isPartOf: { "@id": "https://car.huzy.net/#website" },
        publisher: { "@id": "https://car.huzy.net/#organization" },
        mainEntityOfPage: `https://car.huzy.net/guide/${guide.slug}`,
      },
      ...(guide.faqs.length > 0
        ? [
            {
              "@type": "FAQPage",
              mainEntity: guide.faqs.map((faq) => ({
                "@type": "Question",
                name: faq.question,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: faq.answer,
                },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <AdBanner slot="page-top-slot" compact />

      <div className="flex items-center justify-between text-xs text-slate-500">
        <Link
          href="/guide"
          className="inline-flex items-center gap-1.5 font-semibold hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          전체 가이드 목록
        </Link>
        <div className="flex items-center gap-3">
          <span>업데이트 {guide.updatedAt}</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {guide.readMinutes}분
          </span>
        </div>
      </div>

      <header className="space-y-4 border-b border-slate-200 pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-bold border border-blue-200">
            {guide.category}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold">
            {guide.badge}
          </span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-slate-900 leading-tight tracking-tight">
          {guide.title}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          {guide.description}
        </p>
      </header>

      {/* Key Takeaways */}
      <section className="rounded-2xl border border-blue-200 bg-blue-50/70 p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-black text-blue-900">
          <BookOpen className="w-4 h-4 text-blue-600" />
          <span>핵심 요약 (3줄 정리)</span>
        </div>
        <ul className="space-y-2">
          {guide.keyTakeaways.map((point) => (
            <li key={point} className="flex items-start gap-2 text-xs sm:text-sm text-slate-800 leading-relaxed">
              <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Main Content Sections */}
      <div className="space-y-8">
        {guide.sections.map((section, idx) => (
          <div key={section.heading} className="space-y-4">
            {idx === 1 && <AdBanner slot="content-mid-slot" />}

            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-4">
              <h2 className="text-lg sm:text-xl font-black text-slate-900">
                {section.heading}
              </h2>
              <div className="space-y-3 text-sm sm:text-base text-slate-700 leading-relaxed">
                {section.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>

              {section.table && (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table
                    className="w-full text-left border-collapse text-xs sm:text-sm"
                    style={section.table.headers.length >= 4 ? { minWidth: `${section.table.headers.length * 130}px` } : undefined}
                  >
                    <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                      <tr>
                        {section.table.headers.map((header) => (
                          <th key={header} className="px-4 py-3 whitespace-nowrap">
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {section.table.rows.map((row) => (
                        <tr key={row.join("-")} className="hover:bg-slate-50/70">
                          {row.map((cell, cIdx) => (
                            <td
                              key={`${row[0]}-${cIdx}`}
                              className={`px-4 py-3 ${cIdx === 0 ? "font-bold text-slate-900" : "text-slate-600"}`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {section.bullets && (
                <ul className="space-y-2 pt-1">
                  {section.bullets.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 leading-relaxed"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-2 shrink-0" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ))}
      </div>

      {/* Calculator & Directory CTAs */}
      <section className="rounded-3xl bg-slate-900 text-white p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold text-blue-300 uppercase tracking-wider">
          <Calculator className="w-4 h-4" />
          <span>실전 계산기 & 차량 탐색</span>
        </div>
        <h2 className="text-xl font-black">지금 바로 내 조건으로 계산해 보세요</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {guide.ctas.map((cta) => (
            <Link
              key={cta.href + cta.label}
              href={cta.href}
              className="group rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 p-4 flex flex-col justify-between gap-2 transition-colors"
            >
              <div className="flex items-center justify-between text-sm font-bold text-white">
                <span>{cta.label}</span>
                <ArrowRight className="w-4 h-4 text-blue-300 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{cta.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Contextual model pages */}
      {modelLinks.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-black text-slate-900">이 가이드와 함께 볼 인기 차종</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {modelLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group bg-white rounded-2xl border border-slate-200 p-4 hover:border-blue-400 hover:shadow-md transition-all flex flex-col justify-between gap-2"
              >
                <span className="text-sm font-bold text-slate-900 group-hover:text-blue-600">{item.label}</span>
                <span className="text-xs text-slate-500 leading-relaxed">{item.description}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FAQs */}
      {guide.faqs.length > 0 && (
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-4">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-black text-slate-900">자주 묻는 질문 (FAQ)</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {guide.faqs.map((faq) => (
              <div key={faq.question} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900">{faq.question}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Related Guides */}
      <section className="space-y-4">
        <h2 className="text-lg font-black text-slate-900">함께 보면 좋은 자동차 구매 가이드</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {related.map((item) => (
            <Link
              key={item.slug}
              href={`/guide/${item.slug}`}
              className="group bg-white rounded-2xl border border-slate-200 p-4 hover:border-blue-400 hover:shadow-md transition-all flex flex-col justify-between gap-2"
            >
              <span className="text-[11px] font-bold text-blue-600">{item.category}</span>
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 line-clamp-2">
                {item.shortTitle}
              </h3>
              <span className="text-xs text-slate-400 group-hover:text-blue-600 font-semibold">
                자세히 보기 →
              </span>
            </Link>
          ))}
        </div>
      </section>

      <ContextualCrossLinks currentPath={`/guide/${guide.slug}`} />

      <AdBanner slot="content-bottom-slot" />
    </article>
  );
}
