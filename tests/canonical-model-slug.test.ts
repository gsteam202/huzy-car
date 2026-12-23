import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  dedupeCanonicalModels,
  getCanonicalModelSlug,
  isLegacyAliasModelSlug,
} from "../src/lib/canonical-slug";

test("maps legacy duplicate model slugs to canonical slugs", () => {
  assert.equal(getCanonicalModelSlug("hyundai", "ioniq-5"), "ioniq5");
  assert.equal(getCanonicalModelSlug("hyundai", "ioniq5"), "ioniq5");
  assert.equal(getCanonicalModelSlug("hyundai", "ioniq6"), "ioniq6");
  assert.equal(isLegacyAliasModelSlug("hyundai", "ioniq-5"), true);
  assert.equal(isLegacyAliasModelSlug("hyundai", "ioniq5"), false);
});

test("dedupeCanonicalModels filters out legacy alias rows while keeping canonical siblings", () => {
  const rows = [
    { slug: "ioniq5", brand: { slug: "hyundai" } },
    { slug: "ioniq-5", brand: { slug: "hyundai" } },
    { slug: "ioniq6", brand: { slug: "hyundai" } },
  ];
  assert.deepEqual(
    dedupeCanonicalModels(rows).map((r) => r.slug),
    ["ioniq5", "ioniq6"],
  );
  assert.deepEqual(
    dedupeCanonicalModels([{ slug: "ioniq5" }, { slug: "ioniq-5" }], "hyundai").map((r) => r.slug),
    ["ioniq5"],
  );
});

test("sitemap, hubs, detail routes, and guides wire canonical slug deduplication", () => {
  for (const file of [
    "src/app/sitemap.ts",
    "src/app/new-cars/page.tsx",
    "src/app/new-cars/[brand]/page.tsx",
    "src/app/used-cars/[brand]/page.tsx",
    "src/components/cars/related-models-section.tsx",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.match(src, /dedupeCanonicalModels/, file);
  }

  for (const file of [
    "src/app/new-cars/[brand]/[model]/page.tsx",
    "src/app/used-cars/[brand]/[model]/page.tsx",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.match(src, /getCanonicalModelSlug/, file);
    assert.match(src, /permanentRedirect/, file);
  }

  const guides = readFileSync("src/lib/car-guides.ts", "utf8");
  assert.doesNotMatch(guides, /\/new-cars\/hyundai\/ioniq-5\b/);
  assert.match(guides, /\/new-cars\/hyundai\/ioniq5\b/);
});
