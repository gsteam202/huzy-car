import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const newCarsPagePath = path.resolve(
  process.cwd(),
  "src/app/new-cars/page.tsx",
);

test("new-cars page uses generateMetadata with noindex,follow for query-param variants", () => {
  const source = fs.readFileSync(newCarsPagePath, "utf8");

  assert.match(
    source,
    /export async function generateMetadata\(\{\s*searchParams\s*\}:\s*Props\):\s*Promise<Metadata>/,
    "expected new-cars page to export async generateMetadata",
  );
  assert.doesNotMatch(
    source,
    /export const metadata:\s*Metadata\s*=/,
    "expected static metadata export to be removed from new-cars page",
  );
  assert.match(
    source,
    /const hasQueryParams = Object\.keys\(params \?\? \{\}\)\.length > 0;/,
    "expected query param presence check",
  );
  assert.match(
    source,
    /robots:\s*hasQueryParams\s*\?\s*\{\s*index:\s*false,\s*follow:\s*true\s*\}\s*:\s*\{\s*index:\s*true,\s*follow:\s*true\s*\}/,
    "expected noindex,follow for query variants and index,follow for clean base",
  );
  assert.match(
    source,
    /canonical:\s*"https:\/\/car\.huzy\.net\/new-cars"/,
    "expected base canonical URL to be preserved",
  );
});
