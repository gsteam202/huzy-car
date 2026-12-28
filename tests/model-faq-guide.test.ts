import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  buildModelFaqAndGuides,
  buildModelFaqJsonLd,
  buildModelFaqs,
  selectModelGuides,
} from "../src/lib/model-guide-faq";

test("selectModelGuides prioritizes ev-subsidy for electric new cars", () => {
  const guides = selectModelGuides("new", ["ELECTRIC"]);
  assert.equal(guides.length, 3);
  assert.deepEqual(
    guides.map((g) => g.slug),
    ["ev-subsidy", "car-tax-table", "installment-vs-lease"],
  );
  assert.ok(guides.every((g) => g.href.startsWith("/guide/")));
});

test("selectModelGuides selects tax, installment, and checklist for ICE new cars", () => {
  const guides = selectModelGuides("new", ["GASOLINE", "HYBRID"]);
  assert.equal(guides.length, 3);
  assert.deepEqual(
    guides.map((g) => g.slug),
    ["car-tax-table", "installment-vs-lease", "used-car-checklist"],
  );
});

test("selectModelGuides prioritizes used-car-checklist for used cars", () => {
  const iceUsed = selectModelGuides("used", ["DIESEL"]);
  assert.deepEqual(
    iceUsed.map((g) => g.slug),
    ["used-car-checklist", "car-tax-table", "installment-vs-lease"],
  );

  const evUsed = selectModelGuides("used", ["ELECTRIC"]);
  assert.deepEqual(
    evUsed.map((g) => g.slug),
    ["used-car-checklist", "ev-subsidy", "installment-vs-lease"],
  );
});

test("buildModelFaqs generates factual Q&As and FAQPage JSON-LD for new cars", () => {
  const result = buildModelFaqAndGuides({
    kind: "new",
    displayName: "현대 아반떼",
    modelName: "아반떼",
    minPrice: 20_000_000,
    maxPrice: 28_000_000,
    fuelTypes: ["GASOLINE"],
    latestUsedYear: 2023,
    latestUsedAvgPrice: 16_500_000,
    latestDepreciationRate: 17.5,
    pageUrl: "https://car.huzy.net/new-cars/hyundai/avante",
  });

  assert.equal(result.faqs.length, 3);
  assert.ok(result.faqs[0].answer.includes("2,000만"));
  assert.ok(result.faqs[1].answer.includes("140만"));
  assert.ok(result.faqs[2].answer.includes("-17.5%"));
  assert.ok(result.faqs.every((f) => !f.answer.includes("NaN") && !f.answer.includes("undefined")));

  assert.equal(result.faqJsonLd["@type"], "FAQPage");
  assert.equal(result.faqJsonLd["@id"], "https://car.huzy.net/new-cars/hyundai/avante#faq");
  assert.equal(result.faqJsonLd.mainEntity.length, 3);
});

test("buildModelFaqs includes EV subsidy guidance for electric new cars", () => {
  const faqs = buildModelFaqs({
    kind: "new",
    displayName: "기아 EV3",
    modelName: "EV3",
    minPrice: 42_080_000,
    maxPrice: 51_000_000,
    fuelTypes: ["ELECTRIC"],
    pageUrl: "https://car.huzy.net/new-cars/kia/ev3",
  });

  assert.equal(faqs.length, 3);
  assert.ok(faqs[2].question.includes("전기차 보조금"));
  assert.ok(faqs[2].answer.includes("5,300만 원 미만"));
});

test("buildModelFaqs handles used cars with and without marketStats safely", () => {
  const withStats = buildModelFaqs({
    kind: "used",
    displayName: "현대 그랜저",
    modelName: "그랜저",
    minPrice: 37_000_000,
    maxPrice: 52_000_000,
    fuelTypes: ["HYBRID"],
    latestUsedYear: 2023,
    latestUsedAvgPrice: 31_000_000,
    latestDepreciationRate: 16.2,
    pageUrl: "https://car.huzy.net/used-cars/hyundai/grandeur",
  });

  assert.equal(withStats.length, 3);
  assert.ok(withStats[0].answer.includes("3,100만"));
  assert.ok(withStats[0].answer.includes("-16.2%"));
  assert.ok(withStats[2].answer.includes("카히스토리"));

  const withoutStats = buildModelFaqs({
    kind: "used",
    displayName: "테스트 차량",
    modelName: "테스트 차량",
    minPrice: 35_000_000,
    maxPrice: 45_000_000,
    pageUrl: "https://car.huzy.net/used-cars/test/car",
  });
  assert.equal(withoutStats.length, 3);
  assert.ok(withoutStats.every((f) => !f.answer.includes("NaN") && !f.answer.includes("undefined")));
  assert.ok(!withoutStats[0].answer.includes("실거래 시세"));
  assert.ok(!withoutStats[1].answer.includes("3,500만"));
  assert.ok(withoutStats[1].answer.includes("시세 통계가 없어"));

  assert.ok(withStats[0].answer.includes("추정 평균 시세"));
  assert.ok(!withStats[0].answer.includes("평균 실거래 시세"));
  assert.ok(withStats[1].answer.includes("추정 평균 시세"));

  const jsonLd = buildModelFaqJsonLd("https://car.huzy.net/used-cars/test/car", withoutStats);
  assert.equal(jsonLd.mainEntity.length, 3);
});

test("HYDROGEN models do not receive EV subsidy FAQ or ev-subsidy guide", () => {
  const newGuides = selectModelGuides("new", ["HYDROGEN"]);
  assert.deepEqual(
    newGuides.map((g) => g.slug),
    ["car-tax-table", "installment-vs-lease", "used-car-checklist"],
  );

  const usedGuides = selectModelGuides("used", ["HYDROGEN"]);
  assert.deepEqual(
    usedGuides.map((g) => g.slug),
    ["used-car-checklist", "car-tax-table", "installment-vs-lease"],
  );

  const newFaqs = buildModelFaqs({
    kind: "new",
    displayName: "현대 넥쏘",
    modelName: "넥쏘",
    minPrice: 69_500_000,
    maxPrice: 73_200_000,
    fuelTypes: ["HYDROGEN"],
    pageUrl: "https://car.huzy.net/new-cars/hyundai/nexo",
  });
  assert.equal(newFaqs.length, 3);
  assert.ok(newFaqs.every((f) => !f.question.includes("전기차 보조금")));
  assert.ok(newFaqs.every((f) => !f.answer.includes("5,300만 원 미만")));
});

test("new-cars and used-cars model detail pages wire ModelFaqGuideSection and faqJsonLd", () => {
  const root = path.resolve(import.meta.dirname, "..");
  for (const relPath of [
    "src/app/new-cars/[brand]/[model]/page.tsx",
    "src/app/used-cars/[brand]/[model]/page.tsx",
  ]) {
    const src = readFileSync(path.join(root, relPath), "utf8");
    assert.ok(src.includes("buildModelFaqAndGuides"), `${relPath} must call buildModelFaqAndGuides`);
    assert.ok(src.includes("ModelFaqGuideSection"), `${relPath} must render ModelFaqGuideSection`);
    assert.ok(src.includes("faqJsonLd"), `${relPath} must include faqJsonLd in @graph`);
  }
});
