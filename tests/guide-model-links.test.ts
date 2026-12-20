import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CAR_GUIDES, getGuideModelLinks } from "../src/lib/car-guides";

test("every guide has six unique contextual model links", () => {
  for (const guide of CAR_GUIDES) {
    const links = getGuideModelLinks(guide.slug);
    assert.equal(links.length, 6, guide.slug);
    assert.equal(new Set(links.map((l) => l.href)).size, 6, guide.slug);
    for (const link of links) {
      assert.match(link.href, /^\/(new-cars|used-cars)\/[a-z0-9-]+\/[a-z0-9-]+$/);
      assert.ok(link.label.length > 0);
      assert.ok(link.description.length > 0);
    }
  }
});

test("unknown guide slug returns no model links", () => {
  assert.deepEqual(getGuideModelLinks("no-such-guide"), []);
});

test("calculator pages link to their matching guides", () => {
  const tax = readFileSync("src/app/calculator/tax/page.tsx", "utf8");
  const installment = readFileSync("src/app/calculator/installment/page.tsx", "utf8");
  const budget = readFileSync("src/app/calculator/budget/page.tsx", "utf8");
  assert.ok(tax.includes('href="/guide/car-tax-table"'));
  assert.ok(installment.includes('href="/guide/installment-vs-lease"'));
  assert.ok(budget.includes('href="/guide/installment-vs-lease"'));
  assert.ok(budget.includes('href="/guide/car-tax-table"'));
});
