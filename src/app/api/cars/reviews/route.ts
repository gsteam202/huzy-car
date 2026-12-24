export const dynamic = "force-dynamic";

const GONE_BODY = JSON.stringify({
  error: "Gone",
  message:
    "NAVER 검색 API 연동이 종료되었습니다. 차량 상세 페이지의 네이버 검색 링크를 이용해 주세요.",
});

/**
 * NAVER 검색 API 연동 종료(2026-12-24 소유자 결정)에 따른 fail-closed 응답.
 * 이 핸들러는 DB 조회·저장, 외부 요청, 프록시, 캐시 읽기를 전혀 수행하지 않는다.
 * 기존 저장 데이터(검색 결과 캐시 테이블 등)는 스키마·데이터 모두 그대로 보존한다.
 */
export async function GET(): Promise<Response> {
  return new Response(GONE_BODY, {
    status: 410,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
