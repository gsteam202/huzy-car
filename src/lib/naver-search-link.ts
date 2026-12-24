/**
 * NAVER 검색 API 연동 종료(2026-12-24 소유자 결정)에 따른 공식 네이버 검색 직접 링크 헬퍼.
 *
 * - 외부 검색 API를 호출·프록시·수집·저장하지 않는다. 이 모듈은 순수 문자열 함수만 제공한다.
 * - 링크에는 서비스가 보유한 차량명/제조사/모델명 또는 사용자가 입력한 검색어만 사용한다.
 * - 고정된 https://search.naver.com/search.naver 출처에 query 파라미터를 encodeURIComponent로
 *   인코딩해 붙이므로 javascript:/data: 같은 프로토콜이 링크 스킴으로 섞여 들어갈 수 없다.
 * - 제어문자·양방향 제어/제로폭 문자를 제거하고, 공백을 정리하고, 길이를 상한으로 자른다.
 */

export const NAVER_SEARCH_ORIGIN = "https://search.naver.com";
export const NAVER_SEARCH_PATH = "/search.naver";
export const NAVER_SEARCH_QUERY_MAX_LENGTH = 80;
// 80개 코드포인트를 encodeURIComponent로 인코딩했을 때의 최대 길이(코드포인트당 12자)를 넉넉히 수용한다.
export const NAVER_SEARCH_URL_MAX_LENGTH = 2048;

export type NaverSearchWhere = "all" | "blog" | "cafe";

const NAVER_SEARCH_WHERE_PARAMS: ReadonlyMap<string, string | null> = new Map([
  ["all", null],
  ["blog", "blog"],
  ["cafe", "cafe"],
]);

// C0/C1 제어문자, 줄/문단 구분자, 양방향 제어문자, 제로폭/형식 문자.
const UNSAFE_CHARS =
  /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028\u2029\u202A-\u202E\u2060-\u206F\uFEFF]/g;

export interface NaverSearchLinkOptions {
  where?: NaverSearchWhere;
  maxLength?: number;
}

function clampMaxLength(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) {
    return NAVER_SEARCH_QUERY_MAX_LENGTH;
  }
  const floored = Math.floor(value);
  if (floored < 1) return 1;
  return Math.min(floored, NAVER_SEARCH_QUERY_MAX_LENGTH);
}

/** 검색어에서 제어문자/형식 문자를 제거하고 공백을 정리한 뒤 코드포인트 기준 길이 상한으로 자른다. */
export function sanitizeNaverSearchQuery(
  input: unknown,
  maxLength: number = NAVER_SEARCH_QUERY_MAX_LENGTH
): string {
  if (typeof input !== "string") return "";
  const limit = clampMaxLength(maxLength);
  const cleaned = input
    .normalize("NFC")
    .replace(UNSAFE_CHARS, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";
  const chars = Array.from(cleaned);
  if (chars.length <= limit) return cleaned;
  return chars.slice(0, limit).join("").trim();
}

/** 이 헬퍼가 만든 형식(고정 https 출처 + /search.naver + 비어 있지 않은 query)의 링크인지 검증한다. */
export function isSafeNaverSearchUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > NAVER_SEARCH_URL_MAX_LENGTH) return false;
  if (/[\u0000-\u001F\u007F-\u009F]/.test(value)) return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  if (url.origin !== NAVER_SEARCH_ORIGIN) return false;
  if (url.pathname !== NAVER_SEARCH_PATH) return false;
  if (url.username || url.password || url.port) return false;
  const query = url.searchParams.get("query");
  if (typeof query !== "string" || query.length === 0) return false;
  if (Array.from(query).length > NAVER_SEARCH_QUERY_MAX_LENGTH) return false;
  const where = url.searchParams.get("where");
  if (where !== null && !["blog", "cafe"].includes(where)) return false;
  return url.searchParams.getAll("query").length === 1 && url.searchParams.getAll("where").length <= 1;
}

/**
 * 공식 네이버 검색 외부 링크를 만든다. 사용할 수 있는 검색어가 없으면 null을 반환한다.
 * 알 수 없는 `where` 값은 무시하고 통합검색 링크만 만든다.
 */
export function buildNaverSearchUrl(
  query: unknown,
  options: NaverSearchLinkOptions = {}
): string | null {
  const safeQuery = sanitizeNaverSearchQuery(query, options.maxLength);
  if (!safeQuery) return null;

  const whereParam =
    typeof options.where === "string" ? (NAVER_SEARCH_WHERE_PARAMS.get(options.where) ?? null) : null;
  const params = [`query=${encodeURIComponent(safeQuery)}`];
  if (whereParam) params.unshift(`where=${encodeURIComponent(whereParam)}`);

  const url = `${NAVER_SEARCH_ORIGIN}${NAVER_SEARCH_PATH}?${params.join("&")}`;
  return isSafeNaverSearchUrl(url) ? url : null;
}
