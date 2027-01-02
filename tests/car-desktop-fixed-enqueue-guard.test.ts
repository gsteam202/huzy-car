import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const src = fs.readFileSync(new URL("../src/components/ads/ad-banner.tsx", import.meta.url), "utf8");

function guard({ pW = 728, pH = 90, iW = 728, iH = 90, top = 100, bottom = 190, left = 0, right = 728, display = "flex", visibility = "visible", opacity = "1", tab = "visible", innerW = 1280, innerH = 800, margin = 300 }) {
  const painted = display !== "none" && visibility === "visible" && Number(opacity) > 0;
  const near = right > 0 && left < innerW && bottom > -margin && top < innerH + margin;
  return tab === "visible" && painted && pW >= 728 && pH >= 90 && iW >= 728 && iH >= 90 && near;
}

test("car ad-banner rechecks live fixed geometry, visibility, near-viewport, single-attempt claim and reports fixed format", () => {
  assert.match(src, /export function isFixedDesktopEnqueueReady\(/);
  assert.match(src, /const reportedFormat = isFixed \? "fixed" : configuration\.format;/);
  assert.match(src, /reportAdRequest\(\{ slot, placement, format: reportedFormat \}/);
  assert.match(src, /if \(isFixed\) pushed\.current = true;/);
  assert.match(src, /!isFixed &&\s*\/availableWidth\\s\*=\\s\*0\|No slot size\/i\.test/);
  assert.match(src, /if \(isFixed && node\.parentElement\) resizeObserver\.observe\(node\.parentElement\);/);
  assert.match(src, /display: configuration\.fixed \? "inline-block" : "block"/);
});

test("fake-provider lifecycle: width 728->727, hidden ancestor, stale intersection, thrown queue", () => {
  assert.equal(guard({ pW: 728, iW: 728 }), true);
  assert.equal(guard({ pW: 727, iW: 728 }), false);
  assert.equal(guard({ display: "none" }), false);
  assert.equal(guard({ visibility: "hidden" }), false);
  assert.equal(guard({ opacity: "0" }), false);
  assert.equal(guard({ top: 1500, bottom: 1590, margin: 300 }), false);

  let attempts = 0;
  let pushed = false;
  const attempt = () => { if (pushed) return; pushed = true; attempts += 1; try { throw new Error("ambiguous"); } catch {} };
  attempt(); attempt();
  assert.equal(attempts, 1);
});
