import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const TARGET_FILES = [
  "src/app/guide/page.tsx",
  "src/app/new-cars/layout.tsx",
  "src/app/new-cars/page.tsx",
  "src/app/used-cars/layout.tsx",
  "src/app/used-cars/page.tsx",
];

describe("car public hub social metadata parity", () => {
  for (const relPath of TARGET_FILES) {
    it(`${relPath} defines page-specific openGraph and twitter summary_large_image cards`, () => {
      const src = readFileSync(path.resolve(process.cwd(), relPath), "utf8");
      assert.match(src, /openGraph\s*:\s*\{/, `${relPath} missing openGraph block`);
      assert.match(
        src,
        /images\s*:\s*\[(?:DEFAULT_OG_IMAGE|\{\s*url:\s*["']https:\/\/car\.huzy\.net\/icon-512\.png["'])/,
        `${relPath} missing openGraph image`,
      );
      assert.match(src, /twitter\s*:\s*\{/, `${relPath} missing twitter block`);
      assert.match(src, /card\s*:\s*["']summary_large_image["']/, `${relPath} missing summary_large_image card`);
      assert.match(
        src,
        /images\s*:\s*\[(?:DEFAULT_OG_IMAGE\.url|["']https:\/\/car\.huzy\.net\/icon-512\.png["'])\]/,
        `${relPath} missing twitter image`,
      );
    });
  }
});
