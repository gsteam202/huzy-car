import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const seoJsonLdUrl = new URL("../src/lib/seo-jsonld.ts", import.meta.url).href;
const {
  buildBreadcrumbListJsonLd,
  buildCollectionPageJsonLd,
  buildDiscussionForumPostingJsonLd,
  buildItemListJsonLd,
} = await import(seoJsonLdUrl);

const crossLinksUrl = new URL("../src/components/common/contextual-cross-links.tsx", import.meta.url).href;
const { CONTEXTUAL_CROSS_LINKS, getContextualCrossLinks } = await import(crossLinksUrl);

const root = process.cwd();

function read(file: string) {
  return fs.readFileSync(path.join(root, file), "utf8");
}

describe("Guide & Community JSON-LD and contextual cross-links regression", () => {
  it("builds DiscussionForumPosting JSON-LD with Korean metadata and no duplicate types", () => {
    const url = "https://car.huzy.net/community/post-123";
    const postNode = buildDiscussionForumPostingJsonLd({
      url,
      headline: "쏘렌토 하이브리드 출고 후기",
      text: "실연비와 유지비 정리입니다.",
      authorName: "오너1",
      datePublished: "2026-12-20T01:00:00.000Z",
      dateModified: "2026-12-20T02:00:00.000Z",
      articleSection: "출고 후기",
      likeCount: 5,
      commentCount: 1,
      comments: [
        {
          text: "좋은 정보 감사합니다.",
          authorName: "독자1",
          dateCreated: "2026-12-20T03:00:00.000Z",
        },
      ],
    });

    assert.equal(postNode["@type"], "DiscussionForumPosting");
    assert.equal(postNode["@id"], `${url}#post`);
    assert.equal(postNode.url, url);
    assert.equal(postNode.inLanguage, "ko-KR");
    assert.equal(postNode.publisher["@id"], "https://car.huzy.net/#organization");
    assert.equal(postNode.isPartOf["@id"], "https://car.huzy.net/#website");
    assert.equal(postNode.interactionStatistic.length, 2);
    assert.equal(postNode.comment.length, 1);

    const graph = [
      buildBreadcrumbListJsonLd(
        [
          { name: "홈", url: "https://car.huzy.net" },
          { name: "커뮤니티", url: "https://car.huzy.net/community" },
          { name: "출고 후기", url: "https://car.huzy.net/community?board=review" },
          { name: "쏘렌토 하이브리드 출고 후기", url },
        ],
        `${url}#breadcrumb`,
      ),
      postNode,
    ];
    const types = graph.map((node: { "@type": string }) => node["@type"]);
    assert.deepEqual(types, ["BreadcrumbList", "DiscussionForumPosting"]);
    assert.equal(new Set(types).size, types.length);
  });

  it("provides all 7 high-RPM cross-links and filters out the current path", () => {
    const expectedPaths = [
      "/calculator/budget",
      "/calculator/tax",
      "/calculator/installment",
      "/compare",
      "/lookup",
      "/new-cars",
      "/used-cars",
    ];
    assert.deepEqual(
      CONTEXTUAL_CROSS_LINKS.map((l: { href: string }) => l.href),
      expectedPaths,
    );

    const forGuide = getContextualCrossLinks("/guide");
    assert.equal(forGuide.length, 7);

    const forCompare = getContextualCrossLinks("/compare?models=1,2");
    assert.equal(forCompare.some((l: { href: string }) => l.href === "/compare"), false);
    assert.equal(forCompare.length, 6);

    const forNewCarsBrand = getContextualCrossLinks("/new-cars/hyundai");
    assert.equal(forNewCarsBrand.some((l: { href: string }) => l.href === "/new-cars"), false);
    assert.equal(forNewCarsBrand.length, 6);
  });

  it("wires JSON-LD and ContextualCrossLinks across guide, community, and home pages without duplicates", () => {
    const guideIndex = read("src/app/guide/page.tsx");
    assert.ok(guideIndex.includes('"@type": "BreadcrumbList"'));
    assert.ok(guideIndex.includes('"@type": "CollectionPage"'));
    assert.ok(guideIndex.includes("buildItemListJsonLd"));
    assert.ok(guideIndex.includes('ContextualCrossLinks currentPath="/guide"'));

    const guideDetail = read("src/app/guide/[slug]/page.tsx");
    assert.ok(guideDetail.includes('"@type": "BreadcrumbList"'));
    assert.ok(guideDetail.includes('"@type": "Article"'));
    assert.ok(guideDetail.includes('publisher: { "@id": "https://car.huzy.net/#organization" }'));
    assert.ok(!guideDetail.includes('"@type": "Organization"'));
    assert.ok(guideDetail.includes("ContextualCrossLinks currentPath={`/guide/${guide.slug}`}"));

    const communityIndex = read("src/app/community/page.tsx");
    assert.ok(communityIndex.includes("buildBreadcrumbListJsonLd"));
    assert.ok(communityIndex.includes("buildCollectionPageJsonLd"));
    assert.ok(communityIndex.includes('type="application/ld+json"'));
    assert.ok(communityIndex.includes('ContextualCrossLinks currentPath="/community"'));

    const communityDetail = read("src/app/community/[id]/page.tsx");
    assert.ok(communityDetail.includes("buildBreadcrumbListJsonLd"));
    assert.ok(communityDetail.includes("buildDiscussionForumPostingJsonLd"));
    assert.ok(communityDetail.includes('type="application/ld+json"'));
    assert.ok(communityDetail.includes("ContextualCrossLinks currentPath={`/community/${post.id}`}"));

    const home = read("src/app/page.tsx");
    assert.ok(home.includes('"@type": "CollectionPage"'));
    assert.ok(home.includes('"@type": "ItemList"'));
    assert.ok(!home.includes('"@type": "Organization"'));
    assert.ok(!home.includes('"@type": "WebSite"'));

    // Also ensure CollectionPage + ItemList + BreadcrumbList compose cleanly
    const guideList = buildItemListJsonLd("가이드", [{ name: "가이드1", url: "https://car.huzy.net/guide/g1" }]);
    const guideCollection = buildCollectionPageJsonLd({
      url: "https://car.huzy.net/guide",
      name: "가이드",
      mainEntity: guideList,
    });
    assert.equal(guideCollection.mainEntity["@type"], "ItemList");

    const rootLayout = read("src/app/layout.tsx");
    assert.ok(rootLayout.includes("ADSENSE_SRC"));
    assert.ok(rootLayout.includes('data-car-adsense="ssr"'));
  });
});
