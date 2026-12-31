import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("car ad-banner uses 100px 0px rootMargin", () => {
  const src = readFileSync("src/components/ads/ad-banner.tsx", "utf8");
  assert.match(src, /rootMargin:\s*"100px 0px"/);
  assert.doesNotMatch(src, /rootMargin:\s*"300px 0px"/);
});
