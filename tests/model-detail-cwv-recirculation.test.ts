import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pickCompetitorModels } from "../src/lib/related-models";

const carImage = fs.readFileSync(
  path.join(process.cwd(), "src/components/cars/car-image.tsx"),
  "utf8",
);
const priceTrendChart = fs.readFileSync(
  path.join(process.cwd(), "src/components/used-cars/price-trend-chart.tsx"),
  "utf8",
);
const newCarModelPage = fs.readFileSync(
  path.join(process.cwd(), "src/app/new-cars/[brand]/[model]/page.tsx"),
  "utf8",
);
const usedCarModelPage = fs.readFileSync(
  path.join(process.cwd(), "src/app/used-cars/[brand]/[model]/page.tsx"),
  "utf8",
);
const relatedModelsSection = fs.readFileSync(
  path.join(process.cwd(), "src/components/cars/related-models-section.tsx"),
  "utf8",
);

describe("CarImage CWV attributes", () => {
  it("sets eager/high-priority hints for hero images and lazy/async for cards", () => {
    assert.match(carImage, /loading=\{priority \? "eager" : "lazy"\}/);
    assert.match(carImage, /fetchPriority=\{priority \? "high" : "auto"\}/);
    assert.match(carImage, /decoding=\{priority \? "sync" : "async"\}/);
  });

  it("includes explicit width and height attributes to prevent CLS", () => {
    assert.match(carImage, /width=\{width\}/);
    assert.match(carImage, /height=\{height\}/);
    assert.match(carImage, /width = 800/);
    assert.match(carImage, /height = 450/);
  });
});

describe("Model detail CWV & layout stability", () => {
  it("uses priority hero images with explicit aspect ratios on both detail routes", () => {
    assert.match(newCarModelPage, /aspect-\[16\/9\]/);
    assert.match(newCarModelPage, /priority/);
    assert.match(newCarModelPage, /width=\{1200\}/);
    assert.match(newCarModelPage, /height=\{675\}/);

    assert.match(usedCarModelPage, /aspect-square/);
    assert.match(usedCarModelPage, /priority/);
    assert.match(usedCarModelPage, /width=\{160\}/);
    assert.match(usedCarModelPage, /height=\{160\}/);
  });

  it("reserves stable min-height on charts, tables, and market stats adjacent to ads", () => {
    assert.match(priceTrendChart, /min-h-\[288px\]/);
    assert.match(priceTrendChart, /min-h-\[256px\]/);
    assert.match(newCarModelPage, /min-h-\[160px\]/);
    assert.match(newCarModelPage, /min-h-\[112px\]/);
    assert.match(usedCarModelPage, /min-h-\[288px\]/);
  });
});

describe("Model detail next-step finance & competitor recirculation", () => {
  it("renders SSR next-step recirculation links with >=44px touch targets on both detail routes", () => {
    for (const source of [newCarModelPage, usedCarModelPage]) {
      assert.match(source, /id="next-step-recirculation"/);
      assert.match(source, /\/calculator\/budget/);
      assert.match(source, /\/calculator\/installment\?price=/);
      assert.match(source, /\/calculator\/tax\?price=/);
      assert.match(source, /\/compare\?car1=\$\{encodeURIComponent\(model\.slug\)\}/);
      assert.match(source, /grid-cols-1 sm:grid-cols-2 lg:grid-cols-3/);
      assert.match(source, /min-h-\[44px\]/);
      assert.match(source, /flex-wrap/);
    }
  });

  it("links same-segment competitor models directly to compare with >=44px targets", () => {
    assert.match(relatedModelsSection, /pickCompetitorModels/);
    assert.match(relatedModelsSection, /\/compare\?car1=\$\{encodeURIComponent\(compareBaseSlug\)\}&car2=\$\{encodeURIComponent\(m\.slug\)\}/);
    assert.match(relatedModelsSection, /grid-cols-1 sm:grid-cols-2 lg:grid-cols-3/);
    assert.match(relatedModelsSection, /min-h-\[44px\]/);
  });
});

describe("pickCompetitorModels", () => {
  const mk = (id: string, brandSlug: string, vehicleType: string, minPrice: number) => ({
    id,
    slug: id,
    nameKo: id,
    vehicleType,
    minPrice,
    maxPrice: minPrice + 500,
    brand: { slug: brandSlug, nameKo: brandSlug },
  });

  it("picks cross-brand same-segment competitors sorted by closest price", () => {
    const result = pickCompetitorModels(
      [
        mk("cur", "hyundai", "SEDAN", 3000),
        mk("same-brand", "hyundai", "SEDAN", 3050),
        mk("wrong-seg", "kia", "SUV", 3000),
        mk("no-price", "genesis", "SEDAN", 0),
        mk("k5", "kia", "SEDAN", 3100),
        mk("sm6", "renault", "SEDAN", 2800),
        mk("g70", "genesis", "SEDAN", 4400),
      ],
      { id: "cur", brandSlug: "hyundai", vehicleType: "SEDAN", minPrice: 3000 },
      2,
    );
    assert.deepEqual(
      result.map((m) => m.id),
      ["k5", "sm6"],
    );
  });
});
