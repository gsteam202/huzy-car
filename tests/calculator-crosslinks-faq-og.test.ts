import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (p: string) => fs.readFileSync(p, "utf8");

describe("calculator cross-links, visible-only FAQ policy, and OG image parity", () => {
  it("wires ContextualCrossLinks on budget, installment, and tax calculator pages", () => {
    for (const [file, path] of [
      ["src/app/calculator/budget/page.tsx", "/calculator/budget"],
      ["src/app/calculator/installment/page.tsx", "/calculator/installment"],
      ["src/app/calculator/tax/page.tsx", "/calculator/tax"],
    ]) {
      const src = read(file);
      assert.match(src, /ContextualCrossLinks/);
      assert.ok(src.includes(`currentPath="${path}"`), `missing ${path} in ${file}`);
    }
  });

  it("enforces >=44px touch target on ContextualCrossLinks anchors", () => {
    assert.match(read("src/components/common/contextual-cross-links.tsx"), /min-h-\[44px\]/);
  });

  it("avoids invisible FAQPage entries in budget/layout.tsx and uses DEFAULT_OG_IMAGE on installment and tax layouts", () => {
    assert.doesNotMatch(read("src/app/calculator/budget/layout.tsx"), /faqs:\s*\[/);
    for (const file of ["src/app/calculator/installment/layout.tsx", "src/app/calculator/tax/layout.tsx"]) {
      const src = read(file);
      assert.match(src, /DEFAULT_OG_IMAGE/);
      assert.doesNotMatch(src, /icon-512\.png/);
    }
  });
});
