import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const budgetPage = fs.readFileSync(
  path.join(process.cwd(), "src/app/calculator/budget/page.tsx"),
  "utf8",
);

const emptyStateMatch = budgetPage.match(
  /sortedItems\.length === 0 \? \(([\s\S]*?)\) : \(/,
);

describe("budget calculator empty-state recovery and next-step links", () => {
  it("renders next-step navigation links in the empty state", () => {
    assert.ok(emptyStateMatch, "expected empty-state branch in budget calculator page");
    const emptyStateBlock = emptyStateMatch[1];

    assert.match(emptyStateBlock, /href="\/new-cars"/);
    assert.match(emptyStateBlock, /href="\/used-cars"/);
    assert.match(emptyStateBlock, /href="\/calculator\/installment"/);
  });

  it("provides a filter reset action when filters are active", () => {
    assert.ok(emptyStateMatch, "expected empty-state branch in budget calculator page");
    const emptyStateBlock = emptyStateMatch[1];

    assert.match(
      budgetPage,
      /const hasActiveFilters =[\s\S]*carType !== "ALL"[\s\S]*preferredBrands\.length > 0[\s\S]*fuelTypes\.length > 0[\s\S]*vehicleTypes\.length > 0/,
    );
    assert.match(
      budgetPage,
      /const handleResetFilters = \(\) => \{[\s\S]*setCarType\("ALL"\);[\s\S]*setPreferredBrands\(\[\]\);[\s\S]*setFuelTypes\(\[\]\);[\s\S]*setVehicleTypes\(\[\]\);[\s\S]*\};/,
    );
    assert.match(emptyStateBlock, /hasActiveFilters &&/);
    assert.match(emptyStateBlock, /onClick=\{handleResetFilters\}/);
  });

  it("uses >=44px touch targets on all empty-state actions", () => {
    assert.ok(emptyStateMatch, "expected empty-state branch in budget calculator page");
    const emptyStateBlock = emptyStateMatch[1];

    const touchTargets = emptyStateBlock.match(/min-h-\[44px\]/g) ?? [];
    assert.equal(touchTargets.length, 4);
  });
});
