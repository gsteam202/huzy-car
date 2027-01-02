import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  evaluateCarFixedPushDecision,
  isDesktopBreakpointActive,
  isElementPaintedVisible,
  isFixedDesktopEnqueueReady,
} from "../src/lib/ad-enqueue-guard";

const src = fs.readFileSync(new URL("../src/components/ads/ad-banner.tsx", import.meta.url), "utf8");

function makeDomEnv(opts: {
  visibilityState?: string;
  innerWidth?: number;
  innerHeight?: number;
  hasMatchMedia?: boolean;
  styles?: Map<object, { display: string; visibility: string; contentVisibility: string; opacity: string }>;
}) {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const prevDocument = (globalThis as { document?: unknown }).document;
  const innerWidth = opts.innerWidth ?? 1366;
  const styles = opts.styles ?? new Map();
  (globalThis as { document?: unknown }).document = {
    visibilityState: opts.visibilityState ?? "visible",
  };
  (globalThis as { window?: unknown }).window = {
    innerWidth,
    innerHeight: opts.innerHeight ?? 800,
    ...(opts.hasMatchMedia === false
      ? {}
      : {
          matchMedia: (q: string) => ({
            matches: q === "(max-width:1024px)" ? innerWidth <= 1024 : false,
          }),
        }),
    getComputedStyle: (el: object) =>
      styles.get(el) ?? { display: "block", visibility: "visible", contentVisibility: "visible", opacity: "1" },
  };
  return () => {
    (globalThis as { window?: unknown }).window = prevWindow;
    (globalThis as { document?: unknown }).document = prevDocument;
  };
}

function makeEl(opts: {
  connected?: boolean;
  rect?: { width: number; height: number; top: number; bottom: number; left: number; right: number };
  parent?: object | null;
  attrs?: string[];
  classes?: string[];
}) {
  const attrs = new Set(opts.attrs ?? []);
  const classes = new Set(opts.classes ?? []);
  return {
    isConnected: opts.connected ?? true,
    parentElement: opts.parent ?? null,
    getBoundingClientRect: () =>
      opts.rect ?? { width: 728, height: 90, top: 100, bottom: 190, left: 0, right: 728 },
    hasAttribute: (name: string) => attrs.has(name),
    classList: { contains: (cls: string) => classes.has(cls) },
  } as unknown as HTMLElement;
}

test("car ad-banner delegates fixed enqueue guard and claim-latch to production helper", () => {
  assert.match(src, /from "@\/lib\/ad-enqueue-guard"/);
  assert.match(src, /export \{ isFixedDesktopEnqueueReady \}/);
  assert.match(src, /evaluateCarFixedPushDecision\(/);
  assert.match(src, /if \(decision\.action === "claim-latch"\) \{ pushed\.current = true; return; \}/);
  assert.match(src, /if \(isFixed && node\.parentElement\) resizeObserver\.observe\(node\.parentElement\);/);
  assert.match(src, /display: configuration\.fixed \? "inline-block" : "block"/);
});

test("breakpoint 1366->1000 and missing matchMedia / unknown width fail closed", () => {
  // Desktop 1366 passes
  let restore = makeDomEnv({ innerWidth: 1366 });
  try {
    assert.equal(isDesktopBreakpointActive(), true);
    const parent = makeEl({ rect: { width: 760, height: 90, top: 100, bottom: 190, left: 0, right: 760 } });
    const ins = makeEl({ parent, rect: { width: 728, height: 90, top: 100, bottom: 190, left: 0, right: 728 } });
    assert.equal(isFixedDesktopEnqueueReady({ ins, parent, expectedWidth: 728, expectedHeight: 90 }), true);
  } finally {
    restore();
  }

  // Shrunk to 1000 with parent still >=728 MUST reject desktop fixed enqueue
  restore = makeDomEnv({ innerWidth: 1000 });
  try {
    assert.equal(isDesktopBreakpointActive(), false);
    const parent = makeEl({ rect: { width: 760, height: 90, top: 100, bottom: 190, left: 0, right: 760 } });
    const ins = makeEl({ parent, rect: { width: 728, height: 90, top: 100, bottom: 190, left: 0, right: 728 } });
    assert.equal(isFixedDesktopEnqueueReady({ ins, parent, expectedWidth: 728, expectedHeight: 90 }), false);
  } finally {
    restore();
  }

  // Missing matchMedia or unknown width fails closed
  restore = makeDomEnv({ innerWidth: 1366, hasMatchMedia: false });
  try {
    assert.equal(isDesktopBreakpointActive(), false);
  } finally {
    restore();
  }
  restore = makeDomEnv({ innerWidth: 0 });
  try {
    assert.equal(isDesktopBreakpointActive(), false);
  } finally {
    restore();
  }
});

test("ins geometry requires exact fixed size, parent allows >=, >16 ancestor cap & hidden fail closed", () => {
  const styles = new Map<object, { display: string; visibility: string; contentVisibility: string; opacity: string }>();
  const restore = makeDomEnv({ innerWidth: 1366, styles });
  try {
    const parent = makeEl({ rect: { width: 800, height: 100, top: 100, bottom: 200, left: 0, right: 800 } });
    // Oversized or transformed ins rect MUST reject
    const wideIns = makeEl({ parent, rect: { width: 730, height: 90, top: 100, bottom: 190, left: 0, right: 730 } });
    const tallIns = makeEl({ parent, rect: { width: 728, height: 95, top: 100, bottom: 195, left: 0, right: 728 } });
    const exactIns = makeEl({ parent, rect: { width: 728, height: 90, top: 100, bottom: 190, left: 0, right: 728 } });
    assert.equal(isFixedDesktopEnqueueReady({ ins: wideIns, parent, expectedWidth: 728, expectedHeight: 90 }), false);
    assert.equal(isFixedDesktopEnqueueReady({ ins: tallIns, parent, expectedWidth: 728, expectedHeight: 90 }), false);
    assert.equal(isFixedDesktopEnqueueReady({ ins: exactIns, parent, expectedWidth: 728, expectedHeight: 90 }), true);

    const hiddenAncestor = makeEl({});
    styles.set(hiddenAncestor, { display: "none", visibility: "visible", contentVisibility: "visible", opacity: "1" });
    assert.equal(isElementPaintedVisible(makeEl({ parent: hiddenAncestor })), false);

    let chain: HTMLElement | null = makeEl({});
    for (let i = 0; i < 16; i += 1) chain = makeEl({ parent: chain });
    assert.equal(isElementPaintedVisible(chain), false);
  } finally {
    restore();
  }
});

test("evaluateCarFixedPushDecision latches claimed/ablated ins and enforces single attempt", () => {
  const restore = makeDomEnv({ innerWidth: 1000 });
  try {
    const parent = makeEl({ rect: { width: 728, height: 90, top: 100, bottom: 190, left: 0, right: 728 } });
    const claimedIns = makeEl({ parent, attrs: ["data-adsbygoogle-status"] });
    const ablatedIns = makeEl({ parent, classes: ["adsbygoogle-ablated-ad-slot"] });

    // Even at mobile width, claimed DOM latches instead of falling through.
    assert.deepEqual(
      evaluateCarFixedPushDecision({ pushed: false, ins: claimedIns, parent, expectedWidth: 728, expectedHeight: 90 }),
      { action: "claim-latch" }
    );
    assert.deepEqual(
      evaluateCarFixedPushDecision({ pushed: false, ins: ablatedIns, parent, expectedWidth: 728, expectedHeight: 90 }),
      { action: "claim-latch" }
    );
  } finally {
    restore();
  }

  const restoreDesk = makeDomEnv({ innerWidth: 1366 });
  try {
    const parent = makeEl({ rect: { width: 728, height: 90, top: 100, bottom: 190, left: 0, right: 728 } });
    const ins = makeEl({ parent, rect: { width: 728, height: 90, top: 100, bottom: 190, left: 0, right: 728 } });
    assert.deepEqual(
      evaluateCarFixedPushDecision({ pushed: false, ins, parent, expectedWidth: 728, expectedHeight: 90 }),
      { action: "enqueue" }
    );
    assert.deepEqual(
      evaluateCarFixedPushDecision({ pushed: true, ins, parent, expectedWidth: 728, expectedHeight: 90 }),
      { action: "noop" }
    );
  } finally {
    restoreDesk();
  }
});
