import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const read = (rel: string) => fs.readFileSync(path.join(process.cwd(), rel), "utf8");

const carImage = read("src/components/cars/car-image.tsx");
const homePage = read("src/app/page.tsx");
const taxPage = read("src/app/calculator/tax/page.tsx");
const installmentPage = read("src/app/calculator/installment/page.tsx");
const lookupPage = read("src/app/lookup/page.tsx");
const guidePage = read("src/app/guide/[slug]/page.tsx");
const newCarModelPage = read("src/app/new-cars/[brand]/[model]/page.tsx");

describe("390px mobile layout regressions (UI round 9)", () => {
  it("CarImage falls back when the image already failed before hydration", () => {
    assert.match(carImage, /if \(img && img\.complete && img\.naturalWidth === 0\) handleError\(\);/);
    assert.match(carImage, /ref=\{imgRef\}/);
  });

  it("new car trim table keeps readable columns and scrolls horizontally", () => {
    assert.match(newCarModelPage, /<table className="w-full min-w-\[760px\] text-xs text-left break-keep">/);
    assert.match(newCarModelPage, /<div className="overflow-x-auto min-h-\[160px\]">/);
    assert.match(newCarModelPage, /py-3 px-4 font-extrabold text-slate-900 text-sm whitespace-nowrap/);
    assert.match(newCarModelPage, /py-3 px-4 font-black text-blue-600 text-sm whitespace-nowrap/);
  });

  it("installment comparison and schedule tables keep min widths inside scroll containers", () => {
    assert.match(installmentPage, /<table className="w-full min-w-\[440px\] text-xs text-left">/);
    assert.match(installmentPage, /<table className="w-full min-w-\[480px\] text-xs text-left">/);
    assert.match(installmentPage, /max-h-80 overflow-y-auto overflow-x-auto border border-slate-100 rounded-2xl/);
  });

  it("guide tables with 4+ columns get a minimum width inside the horizontal scroller", () => {
    assert.match(guidePage, /section\.table\.headers\.length >= 4 \? \{ minWidth: `\$\{section\.table\.headers\.length \* 130\}px` \} : undefined/);
  });

  it("plate lookup submit button never wraps its label vertically", () => {
    assert.match(lookupPage, /flex flex-wrap sm:flex-nowrap items-center bg-white/);
    assert.match(lookupPage, /mt-2 w-full shrink-0 justify-center whitespace-nowrap px-5 py-2\.5/);
    assert.match(lookupPage, /sm:mt-0 sm:ml-3 sm:w-auto/);
    assert.match(lookupPage, /w-full min-w-0 flex-1 text-center text-xl/);
  });

  it("car tax result amounts stay on one line and Korean labels break at word boundaries", () => {
    assert.match(taxPage, /whitespace-nowrap text-2xl font-black text-slate-900/);
    assert.match(taxPage, /whitespace-nowrap text-\[11px\] text-slate-500">연간 총 납부액/);
    assert.match(taxPage, /whitespace-nowrap text-slate-900">\{formatKoreanMoney\(result\.annualTax\.halfYearInstallment1\)\}/);
    assert.match(taxPage, /break-keep transition-all/);
  });

  it("home section headers wrap links instead of breaking Korean headings mid-word", () => {
    assert.equal(homePage.match(/flex flex-wrap items-end justify-between gap-x-3 gap-y-1/g)?.length, 4);
    assert.equal(homePage.match(/shrink-0 whitespace-nowrap text-sm font-semibold text-blue-600/g)?.length, 4);
    assert.equal(homePage.match(/break-keep text-2xl sm:text-3xl font-black/g)?.length, 4);
  });
});
