import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const sitemapPath = path.resolve(process.cwd(), "src/app/sitemap.ts");

test("sitemap static/hub entries use deterministic lastModified instead of request-time new Date()", () => {
  const source = fs.readFileSync(sitemapPath, "utf8");

  assert.doesNotMatch(
    source,
    /new Date\(\s*\)/,
    "sitemap.ts must not call request-time new Date()",
  );
  assert.doesNotMatch(
    source,
    /Date\.now\(\s*\)/,
    "sitemap.ts must not call Date.now()",
  );
  assert.match(
    source,
    /export const STATIC_SITEMAP_LAST_MODIFIED = new Date\("[^"]+"\);/,
    "expected a fixed ISO constant for static sitemap lastModified",
  );
  assert.match(
    source,
    /lastModified:\s*latestGuideDate/,
    "expected /guide hub to derive lastModified from guide updatedAt data",
  );
  assert.match(
    source,
    /lastModified:\s*dates\?\.catalog \?\? STATIC_SITEMAP_LAST_MODIFIED/,
    "expected catalog hubs to derive lastModified from catalog data with stable fallback",
  );
  assert.match(
    source,
    /lastModified:\s*dates\?\.community \?\? STATIC_SITEMAP_LAST_MODIFIED/,
    "expected /community hub to derive lastModified from post data with stable fallback",
  );
  assert.match(
    source,
    /lastModified:\s*dates\?\.home \?\? STATIC_SITEMAP_LAST_MODIFIED/,
    "expected home route to derive lastModified from max content date with stable fallback",
  );
});
