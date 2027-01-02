import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const budgetPage = fs.readFileSync(
  path.join(process.cwd(), "src/app/calculator/budget/page.tsx"),
  "utf8",
);
const comparePage = fs.readFileSync(
  path.join(process.cwd(), "src/app/compare/page.tsx"),
  "utf8",
);
const recommendationLib = fs.readFileSync(
  path.join(process.cwd(), "src/lib/recommendation.ts"),
  "utf8",
);

describe("budget recommendation -> compare / model detail flow", () => {
  it("passes car.modelSlug (not trim/listing-prefixed car.id) to /compare?car1=", () => {
    assert.match(
      budgetPage,
      /href=\{`\/compare\?car1=\$\{encodeURIComponent\(car\.modelSlug\)\}`\}/,
    );
    assert.doesNotMatch(
      budgetPage,
      /href=\{`\/compare\?car1=\$\{encodeURIComponent\(car\.id\)\}`\}/,
    );
    assert.match(budgetPage, /href=\{car\.detailUrl\}/);
  });

  it("resolves requested car slugs on /compare and links to model detail pages", () => {
    assert.match(comparePage, /slug:\s*\{\s*in:\s*requestedKeys\s*\}/);
    assert.match(
      comparePage,
      /href=\{`\/new-cars\/\$\{car\.brand\.slug\}\/\$\{(?:car\.slug|getCanonicalModelSlug\(car\.brand\.slug,\s*car\.slug\))\}`\}/,
    );
  });

  it("populates modelSlug and detailUrl for both NEW and USED recommendations", () => {
    assert.match(recommendationLib, /modelSlug:\s*(?:model\.slug|canonicalModelSlug)/);
    assert.match(
      recommendationLib,
      /detailUrl:\s*`\/new-cars\/\$\{brand\.slug\}\/\$\{(?:model\.slug|canonicalModelSlug)\}`/,
    );
    assert.match(recommendationLib, /modelSlug:\s*(?:u\.model\.slug|canonicalModelSlug)/);
    assert.match(
      recommendationLib,
      /detailUrl:\s*`\/used-cars\/\$\{u\.brand\.slug\}\/\$\{(?:u\.model\.slug|canonicalModelSlug)\}`/,
    );
  });
});
