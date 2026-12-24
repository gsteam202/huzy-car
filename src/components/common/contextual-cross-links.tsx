import Link from "next/link";

export interface ContextualCrossLink {
  href: string;
  label: string;
}

export const CONTEXTUAL_CROSS_LINKS: readonly ContextualCrossLink[] = [
  { href: "/calculator/budget", label: "예산 맞춤 추천 계산기" },
  { href: "/calculator/tax", label: "취등록세·자동차세 계산" },
  { href: "/calculator/installment", label: "자동차 할부 계산기" },
  { href: "/compare", label: "신차·중고차 비교" },
  { href: "/lookup", label: "차량번호 간편 조회" },
  { href: "/new-cars", label: "신차 가격표" },
  { href: "/used-cars", label: "중고차 실거래 시세" },
];

/**
 * Returns contextual cross-links excluding the current path (and any matching prefix).
 */
export function getContextualCrossLinks(currentPath?: string): ContextualCrossLink[] {
  if (!currentPath) return [...CONTEXTUAL_CROSS_LINKS];
  const normalized = currentPath.split("?")[0];
  return CONTEXTUAL_CROSS_LINKS.filter(
    (item) => item.href !== normalized && !normalized.startsWith(`${item.href}/`),
  );
}

interface ContextualCrossLinksProps {
  currentPath: string;
  title?: string;
}

export function ContextualCrossLinks({
  currentPath,
  title = "함께 활용하는 자동차 계산기 · 시세 · 비교 도구",
}: ContextualCrossLinksProps) {
  const links = getContextualCrossLinks(currentPath);
  if (links.length === 0) return null;

  return (
    <section
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3"
      aria-label="관련 자동차 계산기 및 시세 바로가기"
    >
      <h2 className="text-base font-bold text-slate-900">{title}</h2>
      <div className="flex flex-wrap gap-2.5 text-xs font-bold">
        {links.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="inline-flex min-h-[44px] items-center px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 hover:bg-blue-50 hover:text-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </section>
  );
}
