import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import { CAR_GUIDES } from "../src/lib/car-guides";
import { siteMetadata } from "../src/lib/metadata";

describe("car CTR metadata alignment", () => {
  it("keeps home metadata Korean-keyword-first with aligned OG and Twitter titles", () => {
    const title = String(siteMetadata.title ?? "");
    assert.ok(!title.startsWith("CAR HUZY"), "home title should lead with Korean search keywords");
    assert.ok(title.includes("신차 가격표"), "home title should include 신차 가격표");
    assert.ok(title.includes("중고차 시세"), "home title should include 중고차 시세");
    assert.ok(title.endsWith("| CAR HUZY"), "home title should end with uniform brand suffix");
    assert.equal(siteMetadata.openGraph?.title, title);
    assert.equal(siteMetadata.twitter?.title, title);
  });

  it("uses full guide.title with uniform brand suffix in guide detail generateMetadata", () => {
    const src = readFileSync(resolve(process.cwd(), "src/app/guide/[slug]/page.tsx"), "utf-8");
    assert.ok(src.includes("const fullTitle = `${guide.title} | CAR HUZY`;"));
    assert.ok(src.includes("title: fullTitle,"));
    for (const guide of CAR_GUIDES) {
      assert.ok(guide.title.length >= 20, `guide ${guide.slug} title should be descriptive`);
    }
  });

  it("defines Twitter card metadata on /guide index and uniform suffixes on calculator hubs", () => {
    const guideIndex = readFileSync(resolve(process.cwd(), "src/app/guide/page.tsx"), "utf-8");
    assert.ok(guideIndex.includes('card: "summary_large_image"'));
    for (const rel of [
      "src/app/calculator/page.tsx",
      "src/app/calculator/budget/layout.tsx",
      "src/app/calculator/installment/layout.tsx",
    ]) {
      const src = readFileSync(resolve(process.cwd(), rel), "utf-8");
      assert.ok(!src.includes("- CAR HUZY"), `${rel} should use | CAR HUZY instead of - CAR HUZY`);
      assert.ok(src.includes("| CAR HUZY"), `${rel} should include | CAR HUZY`);
    }
  });
});
