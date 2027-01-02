import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

// UI 23차: 라이트 배경의 slate-400(2.63:1)·emerald/amber-600·bg-amber-500 흰 글자(2.13:1)를
// WCAG AA(4.5:1) 이상 토큰으로 보정한 회귀 방지. 다크 카드 위 slate-400 은 의도적으로 유지.
test("UI 23차 contrast tokens on light surfaces", () => {
  const home = read("src/app/page.tsx");
  assert.match(home, /text-xs text-slate-600 mt-0\.5/);
  assert.match(home, /bg-amber-700 text-white/);
  assert.doesNotMatch(home, /bg-amber-500 text-white/);

  const footer = read("src/components/layout/footer.tsx");
  assert.match(footer, /text-\[11px\] text-slate-400/);
  assert.match(footer, /text-xs text-slate-400 gap-4/);
  assert.doesNotMatch(footer, /text-slate-500/);

  const tax = read("src/app/calculator/tax/page.tsx");
  assert.match(tax, /text-\[10px\] text-slate-600 mt-0\.5">취등록비용 \+ 3개년/);

  const lookup = read("src/app/lookup/page.tsx");
  assert.match(lookup, /bg-slate-100 border border-slate-200 text-\[11px\] text-slate-600/);

  const calc = read("src/components/calculator/integrated-car-calculator.tsx");
  assert.match(calc, /bg-emerald-700 text-white border-emerald-700/);
  assert.doesNotMatch(calc, /text-emerald-600/);

  // 다크 카드 내부 slate-400 은 유지 (대비 ~6.7:1)
  const budget = read("src/app/calculator/budget/page.tsx");
  assert.match(budget, /<span className="text-slate-400">차량 가용 현금<\/span>/);
  const installment = read("src/app/calculator/installment/page.tsx");
  assert.match(installment, /<span className="text-slate-400">총 할부 원금<\/span>/);

  const brand = read("src/app/used-cars/[brand]/page.tsx");
  assert.match(brand, /bg-emerald-700 text-white z-10/);
  assert.doesNotMatch(brand, /bg-emerald-600 text-white/);

  const usedModel = read("src/app/used-cars/[brand]/[model]/page.tsx");
  assert.match(usedModel, /font-semibold text-slate-600 bg-slate-100 px-2\.5 py-1 rounded-full/);

  const chart = read("src/components/used-cars/price-trend-chart.tsx");
  assert.match(chart, /stroke="#b45309"/);
  assert.match(chart, /stroke="#475569"/);
});
