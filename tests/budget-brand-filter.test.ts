import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const budgetPage = fs.readFileSync(
  path.join(process.cwd(), "src/app/calculator/budget/page.tsx"),
  "utf8",
);
const newModelPage = fs.readFileSync(
  path.join(process.cwd(), "src/app/new-cars/[brand]/[model]/page.tsx"),
  "utf8",
);
const usedModelPage = fs.readFileSync(
  path.join(process.cwd(), "src/app/used-cars/[brand]/[model]/page.tsx"),
  "utf8",
);
const recommendRoute = fs.readFileSync(
  path.join(process.cwd(), "src/app/api/budget/recommend/route.ts"),
  "utf8",
);
const recommendationLib = fs.readFileSync(
  path.join(process.cwd(), "src/lib/recommendation.ts"),
  "utf8",
);

describe("model detail -> budget calculator brand filter handoff", () => {
  it("links from new-car model detail page with brand and NEW carType query parameters", () => {
    assert.match(
      newModelPage,
      /href:\s*`\/calculator\/budget\?brand=\$\{encodeURIComponent\(model\.brand\.slug\)\}&carType=NEW`/,
    );
  });

  it("links from used-car model detail page with brand query parameter", () => {
    assert.match(
      usedModelPage,
      /href=\{`\/calculator\/budget\?brand=\$\{model\.brand\.slug\}&carType=USED`\}/,
    );
  });

  it("reads brand search param and forwards preferredBrands to /api/budget/recommend", () => {
    assert.match(budgetPage, /searchParams\.get\("brand"\)/);
    assert.match(
      budgetPage,
      /preferredBrands:\s*preferredBrands\.length > 0 \? preferredBrands : undefined/,
    );
    assert.match(budgetPage, /onClick=\{\(\) => setPreferredBrands\(\[\]\)\}/);
    assert.match(budgetPage, /aria-label=\{`브랜드 필터\(\$\{preferredBrands\.join\(", "\)\}\) 해제`\}/);
  });

  it("accepts and filters by preferredBrands in the recommendation API and engine", () => {
    assert.match(recommendRoute, /preferredBrands:\s*z\.array\(z\.string\(\)\)\.optional\(\)/);
    assert.match(recommendationLib, /criteria\.preferredBrands && criteria\.preferredBrands\.length > 0/);
  });
});
