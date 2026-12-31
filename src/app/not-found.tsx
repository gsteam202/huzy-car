import type { Metadata } from "next";
import Link from "next/link";
import { NOT_FOUND_METADATA } from "@/lib/metadata";

export const metadata: Metadata = NOT_FOUND_METADATA;

export default function NotFoundPage() {
  return (
    <section data-car-no-ads="true" className="max-w-2xl mx-auto px-4 py-20 text-center space-y-6">
      <p className="text-sm font-semibold tracking-widest uppercase text-blue-600">HTTP 404</p>
      <h1 className="text-3xl font-extrabold text-slate-900">페이지를 찾을 수 없습니다</h1>
      <p className="text-slate-600 leading-relaxed">
        요청하신 차량 정보나 페이지가 삭제되었거나 주소가 변경되었습니다.
        아래 메뉴에서 신차 가격표, 중고차 시세, 예산별 맞춤 추천을 확인해 보세요.
      </p>
      <nav aria-label="404 복구 링크" className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link href="/" className="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors">CAR HUZY 홈으로</Link>
        <Link href="/new-cars" className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 font-medium hover:bg-slate-100 transition-colors">신차 가격표</Link>
        <Link href="/used-cars" className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 font-medium hover:bg-slate-100 transition-colors">중고차 시세</Link>
        <Link href="/calculator/budget" className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 font-medium hover:bg-slate-100 transition-colors">예산별 차량 추천</Link>
      </nav>
    </section>
  );
}
