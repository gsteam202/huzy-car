import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const comparePage = fs.readFileSync(
  path.join(process.cwd(), "src/app/compare/page.tsx"),
  "utf8",
);
const budgetPage = fs.readFileSync(
  path.join(process.cwd(), "src/app/calculator/budget/page.tsx"),
  "utf8",
);
const heroBudgetFinder = fs.readFileSync(
  path.join(process.cwd(), "src/components/home/hero-budget-finder.tsx"),
  "utf8",
);

describe("compare page accessibility & mobile layout", () => {
  it("provides a keyboard-scrollable comparison region with scoped headers", () => {
    assert.match(comparePage, /tabIndex=\{0\}/);
    assert.match(comparePage, /role="region"/);
    assert.match(comparePage, /aria-label="차량 제원 및 총비용 비교표"/);
    assert.match(comparePage, /scope="col"/);
    assert.match(comparePage, /scope="row"/);
    assert.match(comparePage, /sticky left-0/);
  });

  it("uses tabular-nums for numeric metrics and >=40px focus-visible CTA targets", () => {
    const tabularMatches = comparePage.match(/tabular-nums/g) ?? [];
    assert.ok(tabularMatches.length >= 6);
    assert.match(comparePage, /min-h-\[44px\]/);
    assert.match(comparePage, /min-h-\[40px\]/);
    assert.match(comparePage, /focus-visible:ring-2/);
  });
});

describe("budget calculator accessibility & mobile touch targets", () => {
  it("associates range inputs with explicit htmlFor/id labels", () => {
    for (const id of [
      "budget-cash-input",
      "budget-reserve-input",
      "budget-monthly-input",
    ]) {
      assert.match(budgetPage, new RegExp(`htmlFor="${id}"`));
      assert.match(budgetPage, new RegExp(`id="${id}"`));
    }
  });

  it("exposes pressed state, accessible icon-only compare CTA, and >=40px touch targets", () => {
    const pressedMatches = budgetPage.match(/aria-pressed=/g) ?? [];
    assert.ok(pressedMatches.length >= 4);
    assert.match(budgetPage, /aria-label=\{`\$\{car\.modelNameKo\} 차량 비교하기`\}/);
    assert.match(budgetPage, /min-h-\[44px\] min-w-\[44px\]/);
    assert.match(budgetPage, /min-h-\[40px\]/);
    assert.match(budgetPage, /focus-visible:ring-2/);
    assert.match(budgetPage, /tabular-nums/);
  });
});

describe("hero budget finder accessibility & mobile layout", () => {
  it("associates budget sliders with htmlFor/id and labels toggle groups", () => {
    for (const id of ["hero-budget-cash", "hero-budget-monthly"]) {
      assert.match(heroBudgetFinder, new RegExp(`htmlFor="${id}"`));
      assert.match(heroBudgetFinder, new RegExp(`id="${id}"`));
    }
    assert.match(heroBudgetFinder, /role="group" aria-label="할부 기간 선택"/);
    assert.match(heroBudgetFinder, /role="group" aria-label="차량 구분 선택"/);
    assert.match(heroBudgetFinder, /aria-pressed=\{termMonths === t\}/);
    assert.match(heroBudgetFinder, /aria-pressed=\{carType === c\.key\}/);
  });

  it("uses >=40px touch targets, focus-visible rings, and 320px-safe value badge stacking", () => {
    assert.match(heroBudgetFinder, /min-h-\[40px\]/);
    assert.match(heroBudgetFinder, /min-h-\[48px\]/);
    assert.match(heroBudgetFinder, /focus-visible:ring-2/);
    assert.match(heroBudgetFinder, /grid-cols-1 sm:grid-cols-3/);
    assert.match(heroBudgetFinder, /tabular-nums/);
  });
});
