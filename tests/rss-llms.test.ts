import test from "node:test";
import assert from "node:assert/strict";
import { buildCarRssXml, DEFAULT_RSS_LAST_BUILD_DATE, stripFeedText } from "../src/lib/rss";
import { dynamic as llmsDynamic, GET as getLlms } from "../src/app/llms.txt/route";

test("buildCarRssXml uses deterministic newest-item lastBuildDate and sorts models/posts newest-first", () => {
  const older = new Date("2026-11-10T01:01:03.000Z");
  const newer = new Date("2026-12-20T09:30:00.000Z");

  const first = buildCarRssXml({
    models: [
      {
        slug: "avante",
        nameKo: "아반떼 & N",
        updatedAt: older,
        brand: { slug: "hyundai", nameKo: "현대" },
      },
    ],
    posts: [
      {
        id: "post-1",
        title: "신차 <출고> 후기",
        content: "## **출고** [후기](https://example.com)   정리 <script>alert(1)</script>",
        createdAt: newer,
        board: { name: "자유 & 후기" },
      },
    ],
  });

  const second = buildCarRssXml({
    models: [
      {
        slug: "avante",
        nameKo: "아반떼 & N",
        updatedAt: older,
        brand: { slug: "hyundai", nameKo: "현대" },
      },
    ],
    posts: [
      {
        id: "post-1",
        title: "신차 <출고> 후기",
        content: "## **출고** [후기](https://example.com)   정리 <script>alert(1)</script>",
        createdAt: newer,
        board: { name: "자유 & 후기" },
      },
    ],
  });

  assert.equal(first, second);
  assert.ok(first.includes(`<lastBuildDate>${newer.toUTCString()}</lastBuildDate>`));
  assert.ok(first.includes('rel="self" type="application/rss+xml"'));
  assert.ok(first.includes("아반떼 &amp; N"));
  assert.ok(first.includes("신차 &lt;출고&gt; 후기"));
  assert.ok(!first.includes("&amp;amp;"));
  assert.ok(first.indexOf("/community/post-1") < first.indexOf("/new-cars/hyundai/avante"));
  assert.equal(stripFeedText("## **출고** [후기](https://example.com)   정리"), "출고 후기 정리");
});

test("buildCarRssXml uses deterministic fallback date when feed has no entries", () => {
  const xml = buildCarRssXml({ models: [], posts: [] });
  assert.ok(xml.includes(`<lastBuildDate>${DEFAULT_RSS_LAST_BUILD_DATE.toUTCString()}</lastBuildDate>`));
});

test("llms.txt is force-static and exposes verified discovery endpoints", async () => {
  assert.equal(llmsDynamic, "force-static");
  const res = getLlms();
  assert.equal(res.status, 200);
  const text = await res.text();
  for (const url of [
    "https://car.huzy.net/rss.xml",
    "https://car.huzy.net/feed.xml",
    "https://car.huzy.net/sitemap.xml",
    "https://car.huzy.net/manifest.webmanifest",
  ]) {
    assert.ok(text.includes(url), `llms.txt missing ${url}`);
  }
});
