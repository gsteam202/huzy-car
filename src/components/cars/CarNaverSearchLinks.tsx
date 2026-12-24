import { ExternalLink, Search } from "lucide-react";
import { buildNaverSearchUrl } from "@/lib/naver-search-link";

/**
 * NAVER 검색 API 연동 종료(2026-12-24 소유자 결정)에 따라 검색 결과 카드 대신
 * 제조사/모델명만으로 만든 공식 네이버 검색 외부 링크를 보여준다.
 * 서버 컴포넌트이며 어떤 외부 요청이나 API 호출도 하지 않는다.
 */
export default function CarNaverSearchLinks({
  brandName,
  modelName,
}: {
  brandName: string;
  modelName: string;
}) {
  const displayName = [brandName, modelName]
    .filter((part): part is string => typeof part === "string" && part.trim().length > 0)
    .join(" ")
    .trim();
  const allSearchUrl = buildNaverSearchUrl(displayName, { where: "all" });
  if (!allSearchUrl) return null;
  const blogSearchUrl = buildNaverSearchUrl(displayName, { where: "blog" });
  const cafeSearchUrl = buildNaverSearchUrl(displayName, { where: "cafe" });

  return (
    <section className="bg-white p-5 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4">
      <div className="space-y-1.5">
        <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#03c75a] text-white text-xs font-black">
            N
          </span>
          <span>네이버에서 {displayName} 검색</span>
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          검색 결과를 앱으로 가져오지 않습니다. 아래 링크를 누르면 네이버 공식 검색 페이지가 새 창에서 열립니다.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <a
          href={allSearchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-11 items-center justify-between gap-2 p-3.5 rounded-2xl bg-slate-50 hover:bg-emerald-50/60 border border-slate-200/70 transition-colors"
        >
          <span className="flex items-center gap-2 text-sm font-bold text-slate-900 min-w-0">
            <Search className="w-4 h-4 shrink-0 text-[#03c75a]" />
            <span className="truncate">네이버 통합검색에서 {displayName} 찾기</span>
          </span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400" />
        </a>
        {blogSearchUrl && (
          <a
            href={blogSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center justify-between gap-2 p-3.5 rounded-2xl bg-slate-50 hover:bg-emerald-50/60 border border-slate-200/70 transition-colors"
          >
            <span className="flex items-center gap-2 text-sm font-bold text-slate-900 min-w-0">
              <span className="inline-flex items-center justify-center w-4 h-4 shrink-0 rounded bg-[#03c75a] text-white text-[10px] font-black">
                B
              </span>
              <span className="truncate">네이버 블로그에서 {displayName} 시승기·후기 찾기</span>
            </span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400" />
          </a>
        )}
        {cafeSearchUrl && (
          <a
            href={cafeSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center justify-between gap-2 p-3.5 rounded-2xl bg-slate-50 hover:bg-emerald-50/60 border border-slate-200/70 transition-colors"
          >
            <span className="flex items-center gap-2 text-sm font-bold text-slate-900 min-w-0">
              <span className="inline-flex items-center justify-center w-4 h-4 shrink-0 rounded bg-[#03c75a] text-white text-[10px] font-black">
                C
              </span>
              <span className="truncate">네이버 카페에서 {displayName} 오너 후기 찾기</span>
            </span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400" />
          </a>
        )}
      </div>
      <p className="text-[11px] text-slate-500">
        새 창에서 외부 사이트(naver.com)로 이동합니다. 외부 검색 결과의 내용은 네이버가 제공합니다.
      </p>
    </section>
  );
}
