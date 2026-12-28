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

test("selectModelGuides separates HYDROGEN and HYBRID from EV", () => {
  const hydrogenNew = selectModelGuides("new", ["HYDROGEN"]);
  assert.deepEqual(
    hydrogenNew.map((g) => g.slug),
    ["car-tax-table", "installment-vs-lease", "used-car-checklist"],
  );
  assert.ok(!hydrogenNew.some((g) => g.slug === "ev-subsidy"));

  const hydrogenUsed = selectModelGuides("used", ["HYDROGEN"]);
  assert.deepEqual(
    hydrogenUsed.map((g) => g.slug),
    ["used-car-checklist", "car-tax-table", "installment-vs-lease"],
  );
  assert.ok(!hydrogenUsed.some((g) => g.slug === "ev-subsidy"));

  const hybridNew = selectModelGuides("new", ["HYBRID"]);
  assert.deepEqual(
    hybridNew.map((g) => g.slug),
    ["car-tax-table", "installment-vs-lease", "used-car-checklist"],
  );
});

test("buildModelFaqs separates hydrogen, EV, hybrid, and ICE wording", () => {
  const hydrogenFaqs = buildModelFaqs({
    kind: "new",
    displayName: "현대 넥쏘",
    modelName: "넥쏘",
    minPrice: 69_500_000,
    maxPrice: 73_200_000,
    fuelTypes: ["HYDROGEN"],
    pageUrl: "https://car.huzy.net/new-cars/hyundai/nexo",
  });
  assert.equal(hydrogenFaqs.length, 3);
  assert.ok(hydrogenFaqs[1].answer.includes("수소전기차"));
  assert.ok(hydrogenFaqs[2].question.includes("수소차 보조금"));
  assert.ok(!hydrogenFaqs[2].question.includes("전기차 보조금"));
  assert.ok(!hydrogenFaqs[2].answer.includes("5,300만 원 미만"));

  const hybridFaqs = buildModelFaqs({
    kind: "new",
    displayName: "현대 쏘나타 하이브리드",
    modelName: "쏘나타",
    minPrice: 32_000_000,
    maxPrice: 39_000_000,
    fuelTypes: ["HYBRID"],
    latestUsedYear: 2023,
    latestUsedAvgPrice: 27_500_000,
    latestDepreciationRate: 14.1,
    pageUrl: "https://car.huzy.net/new-cars/hyundai/sonata-hybrid",
  });
  assert.ok(hybridFaqs[2].question.includes("하이브리드"));
  assert.ok(hybridFaqs[2].answer.includes("추정 평균 시세"));
  assert.ok(hybridFaqs[2].answer.includes("등록 매물·시세 통계 기반"));
  assert.ok(!hybridFaqs[2].answer.includes("실거래 시세"));

  const iceFaqs = buildModelFaqs({
    kind: "new",
    displayName: "현대 아반떼",
    modelName: "아반떼",
    minPrice: 20_000_000,
    maxPrice: 28_000_000,
    fuelTypes: ["GASOLINE"],
    pageUrl: "https://car.huzy.net/new-cars/hyundai/avante",
  });
  assert.ok(iceFaqs[2].answer.includes("내연기관"));
});

test("buildModelFaqs labels used-car prices as estimates and never falls back to new-car minPrice when stats missing", () => {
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
  assert.ok(withStats[0].question.includes("추정 시세"));
  assert.ok(withStats[0].answer.includes("3,100만"));
  assert.ok(withStats[0].answer.includes("등록 매물·시세 통계 기반 추정 평균 시세"));
  assert.ok(withStats[0].answer.includes("실거래 확정치가 아니며"));
  assert.ok(!withStats[0].answer.includes("평균 실거래 시세"));
  assert.ok(withStats[0].answer.includes("-16.2%"));
  assert.ok(withStats[1].answer.includes("추정 평균 시세"));
  assert.ok(withStats[2].answer.includes("카히스토리"));

  const withoutStatsButWithNewMinPrice = buildModelFaqs({
    kind: "used",
    displayName: "테스트 차량",
    modelName: "테스트 차량",
    minPrice: 45_000_000,
    maxPrice: 55_000_000,
    fuelTypes: ["GASOLINE"],
    pageUrl: "https://car.huzy.net/used-cars/test/car",
  });
  assert.equal(withoutStatsButWithNewMinPrice.length, 3);
  assert.ok(withoutStatsButWithNewMinPrice[0].answer.includes("집계된 중고차 시세 통계 데이터가 없어"));
  assert.ok(!withoutStatsButWithNewMinPrice[0].answer.includes("실거래 시세"));
  assert.ok(withoutStatsButWithNewMinPrice[1].answer.includes("예상 취득세를 자동 산출하지 않았습니다"));
  assert.ok(!withoutStatsButWithNewMinPrice[1].answer.includes("4,500만"));
  assert.ok(!withoutStatsButWithNewMinPrice[1].answer.includes("315만"));
  assert.ok(
    withoutStatsButWithNewMinPrice.every(
      (f) => !f.answer.includes("NaN") && !f.answer.includes("undefined"),
    ),
  );

  const jsonLd = buildModelFaqJsonLd(
    "https://car.huzy.net/used-cars/test/car",
    withoutStatsButWithNewMinPrice,
  );
  assert.equal(jsonLd.mainEntity.length, 3);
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
