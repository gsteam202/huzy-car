import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

function readSource(relPath: string): string {
  return readFileSync(path.join(ROOT, relPath), "utf8");
}

describe("2027 SEO/CTR metadata freshness on hub and calculator routes", () => {
  const updatedRoutes = [
    "src/app/new-cars/layout.tsx",
    "src/app/new-cars/page.tsx",
    "src/app/calculator/tax/layout.tsx",
    "src/app/guide/page.tsx",
  ];

  for (const relPath of updatedRoutes) {
    it(`${relPath} uses 2027 metadata without stale 2026 strings`, () => {
      const src = readSource(relPath);
      assert.match(src, /2027/);
      assert.doesNotMatch(src, /2026/);
    });
  }

  it("calculator hub uses 2027 metadata while keeping 2026 EV subsidy reference factual", () => {
    const src = readSource("src/app/calculator/page.tsx");
    assert.match(src, /title:\s*"2027 자동차 통합 계산기/);
    assert.match(src, /2027 자동차세·취등록세/);
    assert.doesNotMatch(src, /2026 자동차 통합 계산기/);
    assert.doesNotMatch(src, /2026년 최신 세법/);
  });

  it("footer copyright year reflects 2027", () => {
    const src = readSource("src/components/layout/footer.tsx");
    assert.match(src, /const currentYear = 2027;/);
  });
});
