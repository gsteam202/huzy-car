/**
 * NAVER 검색 API(blog/cafearticle/news 등) 연동은 2026-12-24 소유자 결정으로 종료되었다.
 * 이 모듈은 어떤 외부 요청·프록시·수집·저장·렌더링·AI 입력도 수행하지 않고 항상 실패한다(fail-closed).
 * DataLab 검색어 트렌드(search-trend)는 별개 상품이며 src/app/api/cars/trends/route.ts 에서 그대로 유지한다.
 */

export const NAVER_SEARCH_API_ENABLED = false as const;

export class NaverSearchApiDisabledError extends Error {
  readonly code = "NAVER_SEARCH_API_DISABLED";

  constructor() {
    super("NAVER_SEARCH_API_DISABLED");
    this.name = "NaverSearchApiDisabledError";
  }
}

/** 이전 호출부가 남아 있어도 네트워크·캐시·DB 접근 없이 즉시 실패한다. */
export async function searchNaverCarContent(
  _endpoint?: "blog" | "news" | "cafearticle",
  _query?: string,
  _display?: number
): Promise<never> {
  throw new NaverSearchApiDisabledError();
}
