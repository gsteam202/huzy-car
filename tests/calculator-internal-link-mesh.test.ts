import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  CALCULATOR_MODEL_LINKS,
  getCalculatorModelLinks,
  type CalculatorPageKey,
} from "../src/lib/calculator-model-links";
import { isLegacyAliasModelSlug } from "../src/lib/canonical-slug";

const read = (p: string) => fs.readFileSync(p, "utf8");

describe("calculator SSR internal link mesh", () => {
  it("provides six unique canonical car model links for every calculator page without legacy aliases", () => {
    const keys: CalculatorPageKey[] = ["hub", "budget", "tax", "installment"];
    assert.deepEqual(Object.keys(CALCULATOR_MODEL_LINKS).sort(), [...keys].sort());

    for (const key of keys) {
      const links = getCalculatorModelLinks(key);
      assert.equal(links.length, 6, `${key} should expose 6 model links`);
      assert.equal(
        new Set(links.map((item) => item.href)).size,
        6,
        `${key} model links must be unique`,
      );

      for (const item of links) {
        const match = item.href.match(
          /^\/(new-cars|used-cars)\/([a-z0-9-]+)\/([a-z0-9-]+)$/,
        );
        assert.ok(match, `${key} href must match canonical detail path: ${item.href}`);
        const [, , brandSlug, modelSlug] = match;
        assert.equal(
          isLegacyAliasModelSlug(brandSlug, modelSlug),
          false,
          `${key} must not emit legacy alias slug: ${item.href}`,
        );
        assert.ok(item.label.trim().length > 0);
        assert.ok(item.badge.trim().length > 0);
        assert.ok(item.description.trim().length > 0);
      }
    }
  });

  it("includes both new-car and used-car model links on the budget calculator", () => {
    const budgetLinks = getCalculatorModelLinks("budget");
    assert.ok(budgetLinks.some((item) => item.href.startsWith("/new-cars/")));
    assert.ok(budgetLinks.some((item) => item.href.startsWith("/used-cars/")));
  });

  it("exposes /calculator in global Footer SSR links and connects hub to all 3 sub-calculators", () => {
    const footer = read("src/components/layout/footer.tsx");
    assert.ok(footer.includes('href="/calculator"'));

    const hubPage = read("src/app/calculator/page.tsx");
    assert.ok(hubPage.includes('href="/calculator/budget"'));
    assert.ok(hubPage.includes('href="/calculator/tax"'));
    assert.ok(hubPage.includes('href="/calculator/installment"'));
    assert.ok(hubPage.includes('<CalculatorModelLinks pageKey="hub" />'));
  });

  it("wires CalculatorModelLinks on budget, tax, and installment pages with >=44px touch targets and parent hub backlink", () => {
    const component = read("src/components/calculator/calculator-model-links.tsx");
    assert.ok(component.includes('href="/calculator"'));
    assert.match(component, /min-h-\[44px\]/);

    for (const [file, key] of [
      ["src/app/calculator/budget/page.tsx", "budget"],
      ["src/app/calculator/tax/page.tsx", "tax"],
      ["src/app/calculator/installment/page.tsx", "installment"],
    ] as const) {
      const src = read(file);
      assert.ok(
        src.includes(`<CalculatorModelLinks pageKey="${key}" />`),
        `missing CalculatorModelLinks(${key}) in ${file}`,
      );
    }
  });
});
