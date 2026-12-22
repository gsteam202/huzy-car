import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("tax calculator links to installment calculator with vehiclePrice and mobile-safe grid", () => {
  const tax = readFileSync("src/app/calculator/tax/page.tsx", "utf8");
  assert.ok(
    tax.includes("href={`/calculator/installment?price=${vehiclePrice}`}"),
    "tax calculator should pass vehiclePrice to installment calculator",
  );
  assert.ok(
    tax.includes('className="grid grid-cols-1 sm:grid-cols-3 gap-3"'),
    "tax calculator next-step links should stack cleanly on mobile",
  );
  assert.ok(
    tax.includes("min-h-[44px]") && tax.includes("focus-visible:ring-2"),
    "tax calculator next-step links should enforce 44px touch targets and focus ring",
  );
});

test("installment calculator links back to tax calculator with vehiclePrice and 44px targets", () => {
  const installment = readFileSync("src/app/calculator/installment/page.tsx", "utf8");
  assert.ok(
    installment.includes("href={`/calculator/tax?price=${vehiclePrice}`}"),
    "installment calculator should pass vehiclePrice to tax calculator",
  );
  assert.ok(
    installment.includes('href="/guide/installment-vs-lease"'),
    "installment calculator should preserve guide link",
  );
  assert.ok(
    installment.includes('href="/calculator/budget"'),
    "installment calculator should preserve budget calculator link",
  );
  assert.ok(
    installment.includes("min-h-[44px]") && installment.includes("focus-visible:ring-2"),
    "installment calculator next-step links should enforce 44px touch targets and focus ring",
  );
});
