import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("new-cars, used-cars, and guide routes declare explicit Twitter cards and scoped keywords", () => {
  const newCars = readFileSync("src/app/new-cars/page.tsx", "utf8");
  assert.match(newCars, /twitter:\s*\{[\s\S]*card:\s*"summary_large_image"/);

  const usedCars = readFileSync("src/app/used-cars/page.tsx", "utf8");
  assert.match(usedCars, /twitter:\s*\{[\s\S]*card:\s*"summary_large_image"/);
  assert.match(usedCars, /pageSuffix\s*=\s*!filtered\s*&&\s*page\s*>\s*1\s*\?\s*`\s*\(\$\{page\}페이지 목록\)`/);

  const guide = readFileSync("src/app/guide/page.tsx", "utf8");
  assert.match(guide, /keywords:\s*\[[\s\S]*전기차 보조금/);
  assert.match(guide, /twitter:\s*\{[\s\S]*card:\s*"summary_large_image"/);

  const newModel = readFileSync("src/app/new-cars/[brand]/[model]/page.tsx", "utf8");
  assert.match(newModel, /keywords:\s*\[[\s\S]*\$\{displayName\} 신차 가격표/);

  const usedModel = readFileSync("src/app/used-cars/[brand]/[model]/page.tsx", "utf8");
  assert.match(usedModel, /keywords:\s*\[[\s\S]*\$\{displayName\} 중고차 시세/);
});
