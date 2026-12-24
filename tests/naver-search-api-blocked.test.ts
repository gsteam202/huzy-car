import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import {
  NAVER_SEARCH_API_ENABLED,
  NaverSearchApiDisabledError,
  searchNaverCarContent,
} from "../src/lib/naver-search";

const SRC_DIR = fileURLToPath(new URL("../src", import.meta.url));
const ROOT_DIR = fileURLToPath(new URL("../", import.meta.url));
const read = (relPath: string) => fs.readFileSync(path.join(ROOT_DIR, relPath), "utf8");
const relFromRoot = (file: string) => path.relative(ROOT_DIR, file).replaceAll(path.sep, "/");

function walkFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

// DataLab(검색어 트렌드)은 별개 상품으로 유지하므로 이 파일에서만 NAVER_SEARCH_CLIENT_* / naverapihub 사용을 허용한다.
const DATALAB_TRENDS_ROUTE = "src/app/api/cars/trends/route.ts";

describe("NAVER Search API retirement in huzy-car", () => {
  it("src contains no Naver Search API endpoint, labels or legacy cache access outside DataLab trends", () => {
    const forbidden = [
      { name: "naverapihub host", re: /naverapihub/i },
      { name: "search/v1 path", re: /search\/v1\// },
      { name: "openapi.naver search", re: /openapi\.naver\.com\/v1\/search/i },
      { name: "NAVER_SEARCH_CLIENT_ID", re: /NAVER_SEARCH_CLIENT_ID/ },
      { name: "NAVER_SEARCH_CLIENT_SECRET", re: /NAVER_SEARCH_CLIENT_SECRET/ },
      { name: "legacy cache table", re: /car_naver_caches/i },
      { name: "mixed-sort blog label", re: /\[블로그\]/ },
      { name: "mixed-sort cafe label", re: /\[카페\]/ },
    ];
    const files = walkFiles(SRC_DIR).filter((file) => /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(file));
    assert.ok(files.length > 100);
    for (const file of files) {
      const rel = relFromRoot(file);
      if (rel === DATALAB_TRENDS_ROUTE) continue;
      const text = fs.readFileSync(file, "utf8");
      for (const { name, re } of forbidden) {
        assert.doesNotMatch(text, re, `${name} must not appear in ${rel}`);
      }
    }
  });

  it("NAVER_SEARCH_CLIENT_* survives only in the DataLab search-trend route", () => {
    const files = walkFiles(SRC_DIR).filter((file) => /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(file));
    const users = files.filter((file) => /NAVER_SEARCH_CLIENT_/.test(fs.readFileSync(file, "utf8")));
    assert.deepEqual(users.map(relFromRoot), [DATALAB_TRENDS_ROUTE]);

    const trends = read(DATALAB_TRENDS_ROUTE);
    assert.match(trends, /https:\/\/naverapihub\.apigw\.ntruss\.com\/search-trend\/v1\/search/);
    assert.doesNotMatch(trends, /search\/v1\/(blog|news|cafearticle)/);
    assert.match(trends, /car_trend_caches/);
    assert.match(trends, /startDate/);
    assert.match(trends, /endDate/);
    assert.match(trends, /timeUnit: 'week'/);
    assert.match(trends, /keywordGroups/);
  });

  it("searchNaverCarContent fails closed without any network, cache or DB access", async () => {
    assert.equal(NAVER_SEARCH_API_ENABLED, false);
    const source = read("src/lib/naver-search.ts");
    assert.doesNotMatch(source, /fetch\(|https?:\/\/|\$queryRaw|\$executeRaw|process\.env|Map<|setTimeout/);

    const originalFetch = globalThis.fetch;
    let fetchCalls = 0;
    globalThis.fetch = (async () => {
      fetchCalls += 1;
      throw new Error("unexpected fetch");
    }) as typeof fetch;
    try {
      await assert.rejects(
        () => searchNaverCarContent("blog", "아반떼 시승기 후기", 2),
        (err: unknown) =>
          err instanceof NaverSearchApiDisabledError && err.code === "NAVER_SEARCH_API_DISABLED",
      );
      await assert.rejects(
        () => searchNaverCarContent("cafearticle", "아반떼 오너 후기", 2),
        (err: unknown) => err instanceof NaverSearchApiDisabledError,
      );
      await assert.rejects(
        () => searchNaverCarContent("news", "아반떼", 3),
        (err: unknown) => err instanceof NaverSearchApiDisabledError,
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
    assert.equal(fetchCalls, 0);
  });

  it("/api/cars/reviews returns 410 Gone for cached, uncached and query-string requests with no DB or network access", async () => {
    const rel = "src/app/api/cars/reviews/route.ts";
    const source = read(rel);
    assert.doesNotMatch(source, /@\/lib\/db|prisma|\$queryRaw|\$executeRaw|fetch\(|process\.env|naver-search|car_naver/i);
    assert.match(source, /status:\s*410/);
    assert.match(source, /Cache-Control/);
    assert.match(source, /no-store/);

    const result = await build({
      entryPoints: [path.join(ROOT_DIR, rel)],
      bundle: true,
      format: "esm",
      platform: "node",
      write: false,
    });
    const dataUrl =
      "data:text/javascript;base64," + Buffer.from(result.outputFiles[0].text).toString("base64");
    const route = (await import(dataUrl)) as {
      GET: (req?: unknown) => Promise<Response>;
      dynamic?: string;
    };

    const originalFetch = globalThis.fetch;
    let fetchCalls = 0;
    const originalConsoleError = console.error;
    let consoleErrors = 0;
    globalThis.fetch = (async () => {
      fetchCalls += 1;
      throw new Error("unexpected fetch");
    }) as typeof fetch;
    console.error = () => {
      consoleErrors += 1;
    };
    try {
      assert.equal(typeof route.GET, "function");
      assert.equal(route.dynamic, "force-dynamic");
      // 이전 탭이 캐시 여부와 무관하게 호출해도 동일한 retired 응답만 반환하고, 아무것도 읽거나 쓰지 않는다.
      const scenarios = [
        { label: "cached", url: "http://car.huzy.net/api/cars/reviews?q=%EC%95%84%EB%B0%98%EB%96%BC&cached=1" },
        { label: "uncached", url: "http://car.huzy.net/api/cars/reviews?q=%EC%95%84%EB%B0%98%EB%96%BC" },
        { label: "no-query", url: "http://car.huzy.net/api/cars/reviews" },
        { label: "legacy-query-string", url: "http://car.huzy.net/api/cars/reviews?q=legacy&query=LEGACY_SENTINEL&source=cache" },
      ];
      const bodies: string[] = [];
      for (const scenario of scenarios) {
        const req = { url: scenario.url, nextUrl: new URL(scenario.url), headers: new Headers() };
        const res = await route.GET(req);
        assert.equal(res.status, 410, scenario.label);
        assert.equal(res.headers.get("content-type"), "application/json; charset=utf-8", scenario.label);
        assert.match(res.headers.get("cache-control") ?? "", /no-store/, scenario.label);
        const body = (await res.json()) as Record<string, unknown>;
        assert.equal(body.error, "Gone", scenario.label);
        assert.match(String(body.message), /네이버 검색/, scenario.label);
        for (const key of ["blogs", "cafes", "news", "items", "query", "source", "reviews"]) {
          assert.equal(key in body, false, `${scenario.label}: ${key} must not be returned`);
        }
        assert.doesNotMatch(JSON.stringify(body), /blog\.naver\.com|bloggername|postdate|LEGACY_/i, scenario.label);
        bodies.push(JSON.stringify(body));
      }
      assert.equal(new Set(bodies).size, 1, "all responses must be identical");
    } finally {
      globalThis.fetch = originalFetch;
      console.error = originalConsoleError;
    }
    assert.equal(fetchCalls, 0);
    assert.equal(consoleErrors, 0);
  });

  it("keeps AdSense ads, official/public data routes, calculators and detail features intact", () => {
    const detailPage = read("src/app/new-cars/[brand]/[model]/page.tsx");
    assert.match(detailPage, /import AdBanner from "@\/components\/ads\/ad-banner"/);
    assert.match(detailPage, /<AdBanner slot="page-top-slot" compact \/>/);
    assert.match(detailPage, /<AdBanner slot="content-mid-slot" \/>/);
    assert.match(detailPage, /<AdBanner slot="content-bottom-slot" \/>/);
    assert.match(detailPage, /import \{ RelatedModelsSection \}/);
    assert.match(detailPage, /buildBreadcrumbListJsonLd/);
    assert.match(detailPage, /export const revalidate = 60/);

    for (const required of [
      "src/components/ads/ad-banner.tsx",
      "src/app/api/cars/search/route.ts",
      "src/app/api/cars/[id]/route.ts",
      "src/app/api/cars/models/route.ts",
      "src/app/api/cars/brands/route.ts",
      "src/app/api/cars/official-image/route.ts",
      "src/app/api/used-cars/search/route.ts",
      "src/app/api/used-cars/market-stats/route.ts",
      "src/app/api/cars/trends/route.ts",
      "src/lib/providers/molit-provider.ts",
      "src/lib/providers/encar-provider.ts",
      "src/lib/official-car-images.ts",
    ]) {
      assert.equal(fs.existsSync(path.join(ROOT_DIR, required)), true, `${required} must exist`);
    }
    assert.match(read("src/components/ads/ad-banner.tsx"), /ADSENSE_CLIENT_ID/);
    assert.match(read("src/app/api/cars/trends/route.ts"), /search-trend\/v1\/search/);
  });

  it("no source file calls the retired reviews or Naver search API anymore", () => {
    const files = walkFiles(SRC_DIR).filter((file) => /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(file));
    for (const file of files) {
      const text = fs.readFileSync(file, "utf8");
      assert.doesNotMatch(text, /\/api\/cars\/reviews/, `${relFromRoot(file)} must not call retired reviews API`);
      assert.doesNotMatch(text, /CarNaverReviews/, `${relFromRoot(file)} must not reference legacy review widget`);
    }
  });
});
