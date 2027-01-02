import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { resolveCarDesktopFixedDisplaySlot } from "../src/lib/adsense";

test("car desktop fixed display units resolve exact 728x90 slots on canonical host", () => {
  assert.deepEqual(resolveCarDesktopFixedDisplaySlot("page-top-slot", 728, "car.huzy.net"), {
    isFixed: true,
    slot: "6550820531",
    width: 728,
    height: 90,
  });
  assert.deepEqual(resolveCarDesktopFixedDisplaySlot("car_lookup_middle_banner", 900, "car.huzy.net"), {
    isFixed: true,
    slot: "7576127593",
    width: 728,
    height: 90,
  });
  assert.deepEqual(resolveCarDesktopFixedDisplaySlot("content-bottom-slot", 728, "car.huzy.net"), {
    isFixed: true,
    slot: "4316227796",
    width: 728,
    height: 90,
  });
  assert.deepEqual(resolveCarDesktopFixedDisplaySlot("car-calc-sidebar", 300, "car.huzy.net"), {
    isFixed: true,
    slot: "1868448841",
    width: 300,
    height: 250,
  });
});

test("car desktop fixed display units fall back on narrow or non-canonical hosts", () => {
  assert.equal(resolveCarDesktopFixedDisplaySlot("page-top-slot", 727, "car.huzy.net").isFixed, false);
  assert.equal(resolveCarDesktopFixedDisplaySlot("content-mid-slot", 1000, "localhost").isFixed, false);
  assert.equal(resolveCarDesktopFixedDisplaySlot("car-calc-sidebar", 299, "car.huzy.net").isFixed, false);
  assert.equal(resolveCarDesktopFixedDisplaySlot("car-calc-sidebar", 400, "localhost").isFixed, false);
});

test("car AdBanner uses inline-block fixed ins without responsive flags and overflow visible", () => {
  const src = fs.readFileSync(new URL("../src/components/ads/ad-banner.tsx", import.meta.url), "utf8");
  assert.match(src, /display: configuration\.fixed \? "inline-block" : "block"/);
  assert.match(src, /data-ad-format=\{configuration\.fixed \|\| isHorizontalBanner \? undefined : configuration\.format\}/);
  assert.match(src, /data-full-width-responsive=\{configuration\.fixed \? undefined :/);
  assert.match(src, /overflow: "visible"/);
  assert.match(src, /"car-calc-sidebar":\s*"1868448841"/);
  assert.doesNotMatch(src, /5256804291/);
});
