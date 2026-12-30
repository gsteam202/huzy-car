import type { Metadata } from "next";
import Link from "next/link";
import { SITE_URL } from "@/lib/metadata";

export const metadata: Metadata = {
  title: "페이지를 찾을 수 없습니다 | CAR HUZY",
  description:
    "요청하신 페이지가 삭제되었거나 주소가 변경되었습니다. CAR HUZY에서 신차 가격표, 중고차 시세, 예산 맞춤 추천과 자동차 계산기를 이용해보세요.",
  alternates: {
    canonical: null,
  },
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
  openGraph: {
    title: "페이지를 찾을 수 없습니다 | CAR HUZY",
    description:
      "요청하신 페이지를 찾을 수 없습니다. CAR HUZY에서 신차·중고차 가격 비교와 예산 맞춤 추천을 확인해보세요.",
    url: SITE_URL,
    siteName: "CAR HUZY",
    locale: "ko_KR",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "페이지를 찾을 수 없습니다 | CAR HUZY",
    description:
      "요청하신 페이지를 찾을 수 없습니다. CAR HUZY에서 신차·중고차 가격 비교와 예산 맞춤 추천을 확인해보세요.",
  },
};

export const NOT_FOUND_RECOVERY_LINKS = [
  { href: "/new-cars", title: "신차 가격표", description: "제조사별 최신 신차 가격과 옵션·연비 비교" },
  { href: "/used-cars", title: "중고차 시세", description: "실거래 중고차 시세와 연식별 감가율 분석" },
  { href: "/lookup", title: "차량번호 조회", description: "차량번호로 배기량·연료·연비 제원 바로 확인" },
  { href: "/calculator/tax", title: "취등록세·자동차세 계산기", description: "차량 가격·배기량 기준 구매 세금 즉시 계산" },
  { href: "/calculator/installment", title: "자동차 할부 계산기", description: "선납금·금리·기간별 월 납입금 시뮬레이션" },
  { href: "/guide", title: "자동차 구매 가이드", description: "전기차 보조금·세금·구매 절차 핵심 정리" },
] as const;

export default function NotFound() {
  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs p-6 sm:p-10 text-center">
        <p className="inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold tracking-wider bg-blue-50 text-blue-700 border border-blue-100">
          404 NOT FOUND
        </p>
        <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          요청하신 페이지를 찾을 수 없습니다
        </h1>
        <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
          주소가 잘못 입력되었거나 페이지가 이동·삭제되었을 수 있습니다.
          <br className="hidden sm:inline" /> 아래 주요 메뉴에서 원하시는 차량 정보와 계산기를 바로 확인해보세요.
        </p>
        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href="/" className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-xs">
            홈으로 돌아가기
          </Link>
          <Link href="/calculator/budget" className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/80 transition-colors">
            내 예산 맞춤 추천
          </Link>
        </div>
        <nav aria-label="주요 서비스 바로가기" className="mt-10 pt-8 border-t border-slate-100 text-left">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">주요 서비스 바로가기</h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {NOT_FOUND_RECOVERY_LINKS.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="block h-full p-4 rounded-xl border border-slate-200/80 bg-slate-50/60 hover:bg-blue-50/50 hover:border-blue-300 transition-colors">
                  <p className="text-sm font-bold text-slate-900">{item.title}</p>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{item.description}</p>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}
