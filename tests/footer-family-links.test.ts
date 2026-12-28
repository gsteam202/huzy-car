import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const footerSource = fs.readFileSync(
  path.join(process.cwd(), "src/components/layout/footer.tsx"),
  "utf-8",
);

describe("HUZY Family footer canonical URLs and referral attribution", () => {
  it("uses canonical ko.wow.huzy.net without redirecting legacy Huzy hosts", () => {
    assert.ok(footerSource.includes('href="https://ko.wow.huzy.net"'));
    assert.ok(!footerSource.includes("wowndde.huzy.net"));
    assert.ok(!footerSource.includes("petmap.huzy.net"));
    assert.ok(!footerSource.includes("abook.huzy.net"));
  });

  it("preserves cross-domain referral attribution on all 17 HUZY Family links", () => {
    const navMatch = footerSource.match(/<nav aria-label="HUZY Family Sites"[\s\S]*?<\/nav>/);
    assert.ok(navMatch, "HUZY Family Sites nav block must exist");
    const anchors = [...navMatch[0].matchAll(/<a\b[^>]*>/g)].map((m) => m[0]);
    assert.equal(anchors.length, 17);
    for (const anchor of anchors) {
      assert.ok(anchor.includes('rel="noopener"'), anchor);
      assert.ok(!anchor.includes("noreferrer"), anchor);
    }
  });
});
