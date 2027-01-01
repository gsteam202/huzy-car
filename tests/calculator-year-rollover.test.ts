import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { calculateAnnualCarTaxDetails } from "../src/lib/tax-calculator";

const ROOT = path.resolve(import.meta.dirname, "..");
const read = (rel: string) => readFileSync(path.join(ROOT, rel), "utf8");

test("annual car tax age reduction follows the current year instead of a hardcoded year", () => {
  const currentYear = new Date().getFullYear();
  const result = calculateAnnualCarTaxDetails({
    vehiclePrice: 25000000,
    vehicleType: "PASSENGER_NORMAL",
    fuelType: "GASOLINE",
    displacementCc: 1598,
    registrationYear: currentYear - 2,
    isMultiChild: false,
  });
  // 3년차 → 5% 차령 경감
  assert.equal(result.ageReductionRatePct, 5);
  assert.equal(result.discountedAnnualTax, Math.floor(result.rawAnnualTax * 0.95));
});

test("annual car tax engine does not hardcode the current year", () => {
  const src = read("src/lib/tax-calculator.ts");
  assert.doesNotMatch(src, /const currentYear = 20\d\d;/);
  assert.match(src, /const currentYear = new Date\(\)\.getFullYear\(\);/);
});

test("tax calculator does not append a duplicate 원 after formatKoreanMoney", () => {
  const src = read("src/app/calculator/tax/page.tsx");
  assert.doesNotMatch(src, /formatKoreanMoney\([^)]*\)\}원/);
});

test("calculator badges do not show a stale 2026 year", () => {
  assert.doesNotMatch(read("src/app/calculator/tax/page.tsx"), /2026 대한민국 최신 세법/);
  assert.doesNotMatch(read("src/components/calculator/integrated-car-calculator.tsx"), /2026 최신 세법/);
});
