import { test } from "node:test";
import assert from "node:assert/strict";
import { pickRelatedModels } from "../src/lib/related-models";

const brand = { slug: "hyundai", nameKo: "현대" };
const mk = (id: string, vehicleType: string, minPrice: number) => ({
  id, slug: id, nameKo: id, vehicleType, minPrice, maxPrice: minPrice + 100, brand,
});

test("excludes current model and priceless candidates", () => {
  const result = pickRelatedModels(
    [mk("a", "SEDAN", 2000), mk("b", "SEDAN", 2100), mk("c", "SEDAN", 0)],
    { id: "a", vehicleType: "SEDAN", minPrice: 2000 }
  );
  assert.deepEqual(result.map((m) => m.id), ["b"]);
});

test("same vehicle type first, then closest price", () => {
  const result = pickRelatedModels(
    [mk("suv-close", "SUV", 2010), mk("sedan-far", "SEDAN", 3000), mk("sedan-close", "SEDAN", 2200)],
    { id: "cur", vehicleType: "SEDAN", minPrice: 2000 }
  );
  assert.deepEqual(result.map((m) => m.id), ["sedan-close", "sedan-far", "suv-close"]);
});

test("respects limit", () => {
  const many = Array.from({ length: 10 }, (_, i) => mk(`m${i}`, "SEDAN", 2000 + i));
  assert.equal(pickRelatedModels(many, { id: "cur", vehicleType: "SEDAN", minPrice: 2000 }).length, 6);
});
