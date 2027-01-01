import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  DEFAULT_OG_IMAGE_URL,
  buildWebApplicationJsonLd,
  buildCollectionPageJsonLd,
  buildCalculatorJsonLd,
  buildDiscussionForumPostingJsonLd,
} from "../src/lib/seo-jsonld";

describe("seo-jsonld image enrichment", () => {
  it("exports absolute default OG image URL", () => {
    assert.equal(DEFAULT_OG_IMAGE_URL, "https://car.huzy.net/icon-512.png");
  });

  it("includes image on WebApplication, CollectionPage, Calculator, and ForumPosting builders", () => {
    const webApp = buildWebApplicationJsonLd({
      url: "https://car.huzy.net/lookup",
      name: "차량번호 조회",
      description: "테스트",
    });
    assert.equal(webApp.image, DEFAULT_OG_IMAGE_URL);

    const collection = buildCollectionPageJsonLd({
      url: "https://car.huzy.net/new-cars",
      name: "신차 가격표",
    });
    assert.equal(collection.image, DEFAULT_OG_IMAGE_URL);
    assert.equal(collection.primaryImageOfPage.url, DEFAULT_OG_IMAGE_URL);

    const calc = buildCalculatorJsonLd({
      url: "https://car.huzy.net/calculator/tax",
      name: "자동차세 계산기",
      description: "테스트",
      breadcrumbs: [{ name: "홈", url: "https://car.huzy.net" }],
    });
    const calcWebApp = calc["@graph"].find((node) => node["@type"] === "WebApplication");
    assert.ok(calcWebApp);
    assert.equal(calcWebApp.image, DEFAULT_OG_IMAGE_URL);

    const post = buildDiscussionForumPostingJsonLd({
      url: "https://car.huzy.net/community/1",
      headline: "테스트",
      text: "본문",
      authorName: "작성자",
      datePublished: "2027-01-01T00:00:00.000Z",
    });
    assert.equal(post.image, DEFAULT_OG_IMAGE_URL);
  });

  it("includes image on home and guide hub CollectionPage JSON-LD", () => {
    const home = readFileSync("src/app/page.tsx", "utf8");
    const guide = readFileSync("src/app/guide/page.tsx", "utf8");
    assert.match(home, /image:\s*DEFAULT_OG_IMAGE_URL/);
    assert.match(guide, /image:\s*DEFAULT_OG_IMAGE_URL/);
  });
});
