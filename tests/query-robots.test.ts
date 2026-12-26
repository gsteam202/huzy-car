import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NextRequest } from "next/server";
import { QUERY_NOINDEX_HEADER, shouldNoindexQueryPath } from "../src/lib/query-robots";
import { proxy } from "../src/proxy";

describe("CAR HUZY query-parameter X-Robots-Tag guard", () => {
  it("allows clean public URLs and bare question marks without noindex", () => {
    assert.equal(shouldNoindexQueryPath("/", ""), false);
    assert.equal(shouldNoindexQueryPath("/", "?"), false);
    assert.equal(shouldNoindexQueryPath("/new-cars", ""), false);
    assert.equal(shouldNoindexQueryPath("/used-cars", ""), false);
    assert.equal(shouldNoindexQueryPath("/community", ""), false);
    assert.equal(shouldNoindexQueryPath("/guide/ev-subsidy", null), false);
  });

  it("marks tracking, filter, calculator, and duplicate query URLs as noindex, follow", () => {
    const cases: Array<[string, string]> = [
      ["/", "?utm_source=naver"],
      ["/new-cars", "?utm_source=test"],
      ["/new-cars", "?brand=hyundai&fuel=HYBRID"],
      ["/new-cars", "?page=2"],
      ["/new-cars/hyundai", "?type=SUV"],
      ["/new-cars/hyundai/grandeur", "?ref=share"],
      ["/compare", "?car1=1&car2=2"],
      ["/calculator/budget", "?cash=20000000&monthly=600000"],
      ["/guide", "?tab=ev"],
      ["/used-cars", "?utm_source=test"],
      ["/used-cars", "?brand=hyundai"],
      ["/used-cars", "?page=1"],
      ["/used-cars", "?page=0"],
      ["/used-cars", "?page=02"],
      ["/used-cars", "?page=501"],
      ["/used-cars", "?page=abc"],
      ["/used-cars", "?page=2&page=3"],
      ["/used-cars", "?page=2&utm_source=fb"],
      ["/used-cars", "?page=2&brand=kia"],
      ["/community", "?board=free"],
      ["/community", "?q=sorento"],
      ["/community", "?page=1"],
      ["/community", "?page=2&board=free"],
      ["/community", "?page=2&utm_medium=cpc"],
    ];

    for (const [pathname, search] of cases) {
      assert.equal(
        shouldNoindexQueryPath(pathname, search),
        true,
        `expected noindex for ${pathname}${search}`,
      );
    }
  });

  it("preserves canonical unfiltered pagination on /used-cars and /community", () => {
    assert.equal(shouldNoindexQueryPath("/used-cars", "?page=2"), false);
    assert.equal(shouldNoindexQueryPath("/used-cars/", "?page=5"), false);
    assert.equal(shouldNoindexQueryPath("/used-cars", "?page=500"), false);
    assert.equal(shouldNoindexQueryPath("/community", "?page=2"), false);
    assert.equal(shouldNoindexQueryPath("/community/", "?page=12"), false);
  });

  it("skips non-public prefixes and static/metadata files", () => {
    assert.equal(shouldNoindexQueryPath("/api/cars/search", "?q=avante"), false);
    assert.equal(shouldNoindexQueryPath("/_next/data/build", "?v=1"), false);
    assert.equal(shouldNoindexQueryPath("/admin/cars", "?page=2"), false);
    assert.equal(shouldNoindexQueryPath("/auth/login", "?callbackUrl=/mypage"), false);
    assert.equal(shouldNoindexQueryPath("/mypage", "?tab=favorites"), false);
    assert.equal(shouldNoindexQueryPath("/community/write", "?board=free"), false);
    assert.equal(shouldNoindexQueryPath("/sitemap.xml", "?v=1"), false);
  });

  it("wires X-Robots-Tag into proxy() while preserving x-car-ads header behavior", () => {
    const cleanReq = new NextRequest("https://car.huzy.net/new-cars", {
      headers: { host: "car.huzy.net" },
    });
    const cleanRes = proxy(cleanReq);
    assert.equal(cleanRes.headers.get("X-Robots-Tag"), null);
    assert.equal(cleanRes.headers.get("x-middleware-request-x-car-ads"), "1");

    const utmReq = new NextRequest("https://car.huzy.net/new-cars?utm_source=test", {
      headers: { host: "car.huzy.net" },
    });
    const utmRes = proxy(utmReq);
    assert.equal(utmRes.headers.get("X-Robots-Tag"), QUERY_NOINDEX_HEADER);
    assert.equal(utmRes.headers.get("x-middleware-request-x-car-ads"), "1");

    const canonicalPageReq = new NextRequest("https://car.huzy.net/used-cars?page=2", {
      headers: { host: "car.huzy.net" },
    });
    const canonicalPageRes = proxy(canonicalPageReq);
    assert.equal(canonicalPageRes.headers.get("X-Robots-Tag"), null);

    const filteredPageReq = new NextRequest("https://car.huzy.net/used-cars?page=2&brand=hyundai", {
      headers: { host: "car.huzy.net" },
    });
    const filteredPageRes = proxy(filteredPageReq);
    assert.equal(filteredPageRes.headers.get("X-Robots-Tag"), QUERY_NOINDEX_HEADER);

    const adminReq = new NextRequest("https://car.huzy.net/admin/cars?page=2", {
      headers: { host: "car.huzy.net" },
    });
    const adminRes = proxy(adminReq);
    assert.equal(adminRes.headers.get("X-Robots-Tag"), null);
    assert.equal(adminRes.headers.get("x-middleware-request-x-car-ads"), "0");
  });
});
