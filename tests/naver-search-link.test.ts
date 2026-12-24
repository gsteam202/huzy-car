import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  NAVER_SEARCH_ORIGIN,
  NAVER_SEARCH_PATH,
  NAVER_SEARCH_QUERY_MAX_LENGTH,
  buildNaverSearchUrl,
  isSafeNaverSearchUrl,
  sanitizeNaverSearchQuery,
} from "../src/lib/naver-search-link";
import CarNaverSearchLinks from "../src/components/cars/CarNaverSearchLinks";

const ROOT_DIR = process.cwd();
const read = (relPath: string) => fs.readFileSync(path.join(ROOT_DIR, relPath), "utf8");

describe("Naver direct search link helper", () => {
  it("encodes a car name with encodeURIComponent under the official Naver origin", () => {
    const url = buildNaverSearchUrl("현대 아반떼");
    assert.ok(url);
    assert.equal(url.startsWith(`${NAVER_SEARCH_ORIGIN}${NAVER_SEARCH_PATH}?query=`), true);
    assert.equal(url.includes("query=%ED%98%84%EB%8C%80"), true);
    const parsed = new URL(url);
    assert.equal(parsed.protocol, "https:");
    assert.equal(parsed.origin, "https://search.naver.com");
    assert.equal(parsed.pathname, "/search.naver");
    assert.equal(parsed.searchParams.get("query"), "현대 아반떼");
    assert.equal(isSafeNaverSearchUrl(url), true);
  });

  it("encodes metacharacters so they cannot inject extra parameters, paths or fragments", () => {
    const query = "아반떼&where=news#frag?x=1/../evil <script>alert(1)</script>";
    const url = buildNaverSearchUrl(query);
    assert.ok(url);
    const parsed = new URL(url);
    assert.equal(parsed.origin, "https://search.naver.com");
    assert.equal(parsed.searchParams.get("query"), query);
    assert.equal(parsed.searchParams.has("where"), false);
    assert.equal(parsed.hash, "");
    assert.doesNotMatch(url, /<script>|<|>/);
    assert.doesNotMatch(url, /#frag/);
  });

  it("keeps javascript:, data:, and other URL schemes inside the encoded query parameter", () => {
    for (const raw of [
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "vbscript:msgbox(1)",
      "file:///etc/passwd",
      "//evil.example/path",
      "https://evil.example/phish",
    ]) {
      const url = buildNaverSearchUrl(raw);
      assert.ok(url, raw);
      const parsed = new URL(url);
      assert.equal(parsed.protocol, "https:", raw);
      assert.equal(parsed.origin, "https://search.naver.com", raw);
      assert.equal(parsed.pathname, "/search.naver", raw);
      assert.equal(parsed.username, "", raw);
      assert.equal(parsed.searchParams.get("query"), raw);
      assert.equal(url.includes("javascript:"), false, raw);
      assert.equal(url.includes("data:"), false, raw);
    }
  });

  it("removes control characters, bidi controls and zero-width characters, and collapses whitespace", () => {
    const dirty = "  현대\u0000아반\u001f떼\r\n\t\u202e시승기\u200b  \u2028\uFEFF후기  ";
    const cleaned = sanitizeNaverSearchQuery(dirty);
    assert.equal(cleaned, "현대 아반 떼 시승기 후기");
    for (const ch of ["\u0000", "\u001f", "\r", "\n", "\t", "\u202e", "\u200b", "\u2028", "\uFEFF"]) {
      assert.equal(cleaned.includes(ch), false, `must not keep ${JSON.stringify(ch)}`);
    }
    const url = buildNaverSearchUrl(dirty);
    assert.ok(url);
    assert.equal(new URL(url).searchParams.get("query"), cleaned);
    assert.equal(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028\u2029\u202a-\u202e\ufeff]/.test(url), false);
  });

  it("normalizes NFC so decomposed Hangul is recombined before encoding", () => {
    const decomposed = "\u1112\u1167\u11AB\u1103\u1162"; // 현대 NFD
    const url = buildNaverSearchUrl(decomposed);
    assert.ok(url);
    assert.equal(new URL(url).searchParams.get("query"), "현대");
    assert.equal(url.includes(encodeURIComponent("현대")), true);
  });

  it("caps query length at the configured maximum without splitting surrogate pairs", () => {
    assert.equal(NAVER_SEARCH_QUERY_MAX_LENGTH, 80);
    const long = "가".repeat(200);
    assert.equal(Array.from(sanitizeNaverSearchQuery(long)).length, 80);
    const emoji = "🚗".repeat(100);
    const truncated = sanitizeNaverSearchQuery(emoji);
    assert.equal(Array.from(truncated).length, 80);
    for (const ch of Array.from(truncated)) assert.equal(ch, "🚗");
    const url = buildNaverSearchUrl(long);
    assert.ok(url);
    assert.ok(url.length < 2048);
    assert.equal(Array.from(sanitizeNaverSearchQuery(long, 100000)).length, 80);
    assert.equal(Array.from(sanitizeNaverSearchQuery(long, 10)).length, 10);
    assert.equal(Array.from(sanitizeNaverSearchQuery(long, Number.NaN)).length, 80);
  });

  it("returns null for empty or non-string queries", () => {
    for (const raw of ["", "   ", "\u0000\r\n\t", null, undefined, 123, {}, []]) {
      assert.equal(buildNaverSearchUrl(raw), null);
    }
  });

  it("limits where to the allowlist (integrated, blog, cafe)", () => {
    const all = buildNaverSearchUrl("아반떼", { where: "all" });
    assert.ok(all);
    assert.equal(all.includes("where="), false);
    const blog = buildNaverSearchUrl("아반떼", { where: "blog" });
    assert.ok(blog);
    assert.equal(blog.startsWith("https://search.naver.com/search.naver?where=blog&query="), true);
    const cafe = buildNaverSearchUrl("아반떼", { where: "cafe" });
    assert.ok(cafe);
    assert.equal(cafe.startsWith("https://search.naver.com/search.naver?where=cafe&query="), true);
    for (const evil of ["javascript:alert(1)", "news", "../blog", "blog&query=x", ""]) {
      const url = buildNaverSearchUrl("아반떼", { where: evil as never });
      assert.ok(url);
      const parsed = new URL(url);
      assert.equal(parsed.origin, "https://search.naver.com");
      assert.equal(parsed.searchParams.has("where"), false, `where ${evil} must be dropped`);
      assert.equal(parsed.searchParams.get("query"), "아반떼");
    }
  });

  it("isSafeNaverSearchUrl rejects non-official, non-https, credentialed, malformed or duplicate-param links", () => {
    const valid = buildNaverSearchUrl("현대 아반떼", { where: "blog" });
    assert.equal(isSafeNaverSearchUrl(valid), true);
    for (const value of [
      "javascript:alert(1)",
      "data:text/html,hi",
      "http://search.naver.com/search.naver?query=a",
      "https://evil.example/search.naver?query=a",
      "https://search.naver.com.evil.example/search.naver?query=a",
      "https://user:pass@search.naver.com/search.naver?query=a",
      "https://search.naver.com:8443/search.naver?query=a",
      "https://search.naver.com/other?query=a",
      "https://search.naver.com/search.naver?query=",
      "https://search.naver.com/search.naver?query=a\nb",
      "https://search.naver.com/search.naver?where=news&query=a",
      "https://search.naver.com/search.naver?query=a&query=b",
      "https://search.naver.com/search.naver?where=blog&where=cafe&query=a",
      "",
      null,
    ]) {
      assert.equal(isSafeNaverSearchUrl(value), false, String(value));
    }
  });
});

describe("CarNaverSearchLinks component", () => {
  it("renders three escaped official links with target=_blank and rel=noopener noreferrer", () => {
    const brandName = '현대 "베스트" <모터스> & 카';
    const modelName = "아반떼";
    const html = renderToStaticMarkup(React.createElement(CarNaverSearchLinks, { brandName, modelName }));

    const anchors = [...html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>/g)];
    assert.equal(anchors.length, 3);
    for (const [, href] of anchors) {
      const decoded = href.replace(/&amp;/g, "&");
      assert.equal(isSafeNaverSearchUrl(decoded), true);
      const parsed = new URL(decoded);
      assert.equal(parsed.origin, "https://search.naver.com");
      assert.equal(parsed.searchParams.get("query"), `${brandName} ${modelName}`);
    }
    assert.equal((html.match(/target="_blank"/g) ?? []).length, 3);
    assert.equal((html.match(/rel="noopener noreferrer"/g) ?? []).length, 3);
    assert.equal(anchors.some(([, href]) => href.includes("where=blog&amp;query=")), true);
    assert.equal(anchors.some(([, href]) => href.includes("where=cafe&amp;query=")), true);
    assert.equal(html.includes("<모터스>"), false, "car name must be HTML-escaped");
    assert.equal(html.includes("&lt;모터스&gt;"), true);
    assert.equal(html.includes("네이버 통합검색"), true);
    assert.equal(html.includes("네이버 블로그"), true);
    assert.equal(html.includes("네이버 카페"), true);
  });

  it("returns null for an empty brand and model name", () => {
    const html = renderToStaticMarkup(
      React.createElement(CarNaverSearchLinks, { brandName: "   ", modelName: "" }),
    );
    assert.equal(html, "");
  });

  it("is a server component with no client hooks, fetch calls or review API usage", () => {
    const source = read("src/components/cars/CarNaverSearchLinks.tsx");
    assert.doesNotMatch(source, /use client|useEffect|useState|fetch\(|\/api\/cars\/reviews|CarNaverReviews/);
    assert.match(source, /import \{ buildNaverSearchUrl \} from "@\/lib\/naver-search-link"/);
  });

  it("detail page renders the direct links component instead of the legacy review widget", () => {
    const page = read("src/app/new-cars/[brand]/[model]/page.tsx");
    assert.match(page, /import CarNaverSearchLinks from "@\/components\/cars\/CarNaverSearchLinks"/);
    assert.match(
      page,
      /<CarNaverSearchLinks brandName=\{model\.brand\.nameKo\} modelName=\{model\.nameKo\} \/>/,
    );
    assert.doesNotMatch(page, /CarNaverReviews/);
    assert.equal(fs.existsSync(path.join(ROOT_DIR, "src/components/cars/CarNaverReviews.tsx")), false);
  });
});
