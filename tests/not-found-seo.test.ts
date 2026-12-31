import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { NOT_FOUND_METADATA, buildNotFoundMetadata } from "../src/lib/metadata";

test("NOT_FOUND_METADATA & buildNotFoundMetadata clear canonical/og:url and set noindex/nofollow", () => {
  const meta = NOT_FOUND_METADATA;
  assert.equal(meta.title, "페이지를 찾을 수 없습니다 | CAR HUZY");
  assert.equal(meta.alternates?.canonical, null);
  assert.deepEqual(meta.robots, {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  });
  assert.equal(meta.openGraph?.url, undefined);

  const custom = buildNotFoundMetadata("가이드를 찾을 수 없습니다 | CAR HUZY");
  assert.equal(custom.title, "가이드를 찾을 수 없습니다 | CAR HUZY");
  assert.equal(custom.alternates?.canonical, null);
});

test("src/app/not-found.tsx exports NOT_FOUND_METADATA, marks data-car-no-ads, and renders recovery links", () => {
  const src = fs.readFileSync(new URL("../src/app/not-found.tsx", import.meta.url), "utf8");
  assert.match(src, /export const metadata(?:\s*:\s*Metadata)?\s*=\s*NOT_FOUND_METADATA/);
  assert.match(src, /data-car-no-ads="true"/);
  assert.match(src, /<h1[\s>]/);
  assert.match(src, /href="\/new-cars"/);
  assert.match(src, /href="\/used-cars"/);
  assert.doesNotMatch(src, /AdBanner|adsbygoogle/);
});

test("dynamic generateMetadata routes and AdsenseScript enforce 404 SEO & no-ads boundaries", () => {
  for (const rel of [
    "../src/app/guide/[slug]/page.tsx",
    "../src/app/community/[id]/page.tsx",
    "../src/app/used-cars/[brand]/page.tsx",
    "../src/app/new-cars/[brand]/page.tsx",
  ]) {
    const src = fs.readFileSync(new URL(rel, import.meta.url), "utf8");
    assert.match(src, /buildNotFoundMetadata\(/, `expected buildNotFoundMetadata in ${rel}`);
  }
  const adSrc = fs.readFileSync(new URL("../src/components/ads/adsense-script.tsx", import.meta.url), "utf8");
  assert.match(adSrc, /data-car-no-ads="true"/);
  assert.match(adSrc, /getElementById\(ADSENSE_SCRIPT_ID\)\?\.remove\(\)/);
});
