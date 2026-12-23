import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const usedCarsPagePath = path.resolve(
  process.cwd(),
  "src/app/used-cars/page.tsx",
);

test("used-cars page canonicalizes filtered query variants to clean /used-cars with noindex,follow", () => {
  const source = fs.readFileSync(usedCarsPagePath, "utf8");

  assert.match(
    source,
    /export async function generateMetadata\(\{\s*searchParams\s*\}:\s*Props\):\s*Promise<Metadata>/,
    "expected used-cars page to export async generateMetadata",
  );
  assert.match(
    source,
    /const filtered = Boolean\(brand \|\| model \|\| q \|\| fuel \|\| maxPrice\);/,
    "expected filter presence check",
  );
  assert.match(
    source,
    /const canonical = filtered\s*\?\s*'https:\/\/car\.huzy\.net\/used-cars'\s*:\s*'https:\/\/car\.huzy\.net' \+ catalogPageHref\('\/used-cars', page, \{\}\);/,
    "expected filtered query pages to canonicalize to clean /used-cars while preserving clean pagination",
  );
  assert.match(
    source,
    /robots:\s*\{\s*index:\s*!filtered,\s*follow:\s*true\s*\}/,
    "expected noindex,follow for filtered query variants and index,follow for unfiltered pages",
  );
});
