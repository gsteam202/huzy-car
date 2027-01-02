import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  dedupeCanonicalModels,
  getCanonicalModelSlug,
  isLegacyAliasModelSlug,
} from "../src/lib/canonical-slug";
import { buildCarRssXml } from "../src/lib/rss";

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

  for (const file of [
    "src/app/page.tsx",
    "src/app/used-cars/page.tsx",
    "src/app/used-cars/[brand]/page.tsx",
    "src/app/compare/page.tsx",
    "src/lib/recommendation.ts",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.match(src, /getCanonicalModelSlug/, file);
  }
});

test("buildCarRssXml canonicalizes legacy ioniq-5 slug and deduplicates duplicate rows", () => {
  const xmlLegacyOnly = buildCarRssXml({
    models: [
      {
        slug: "ioniq-5",
        nameKo: "아이오닉 5",
        updatedAt: "2026-11-10T01:01:03.000Z",
        brand: { slug: "hyundai", nameKo: "현대" },
      },
    ],
    posts: [],
  });
  assert.doesNotMatch(xmlLegacyOnly, /\/new-cars\/hyundai\/ioniq-5\b/);
  assert.match(xmlLegacyOnly, /\/new-cars\/hyundai\/ioniq5\b/);

  const xmlBoth = buildCarRssXml({
    models: [
      {
        slug: "ioniq-5",
        nameKo: "아이오닉 5",
        updatedAt: "2026-11-10T01:01:03.000Z",
        brand: { slug: "hyundai", nameKo: "현대" },
      },
      {
        slug: "ioniq5",
        nameKo: "아이오닉 5",
        updatedAt: "2026-11-09T01:01:03.000Z",
        brand: { slug: "hyundai", nameKo: "현대" },
      },
    ],
    posts: [],
  });
  const matches = xmlBoth.match(/<link>https:\/\/car\.huzy\.net\/new-cars\/hyundai\/ioniq5<\/link>/g) ?? [];
  assert.equal(matches.length, 1);
});
