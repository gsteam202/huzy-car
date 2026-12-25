import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  parseFuelTypeParam,
  parsePositiveIntParam,
  parseVehicleTypeParam,
} from "../src/lib/catalog-pagination";

test("parseFuelTypeParam normalizes valid enums and ev alias, rejecting invalid values", () => {
  assert.equal(parseFuelTypeParam("ELECTRIC"), "ELECTRIC");
  assert.equal(parseFuelTypeParam("electric"), "ELECTRIC");
  assert.equal(parseFuelTypeParam("ev"), "ELECTRIC");
  assert.equal(parseFuelTypeParam(" EV "), "ELECTRIC");
  assert.equal(parseFuelTypeParam("hybrid"), "HYBRID");
  assert.equal(parseFuelTypeParam("GASOLINE"), "GASOLINE");
  assert.equal(parseFuelTypeParam("invalid"), null);
  assert.equal(parseFuelTypeParam(""), null);
  assert.equal(parseFuelTypeParam(undefined), null);
  assert.equal(parseFuelTypeParam(["ELECTRIC"]), null);
});

test("parseVehicleTypeParam validates Prisma VehicleType enum values", () => {
  assert.equal(parseVehicleTypeParam("suv"), "SUV");
  assert.equal(parseVehicleTypeParam("SEDAN"), "SEDAN");
  assert.equal(parseVehicleTypeParam("invalid"), null);
  assert.equal(parseVehicleTypeParam(null), null);
});

test("parsePositiveIntParam rejects NaN, non-positive, fractional, and overflow inputs", () => {
  assert.equal(parsePositiveIntParam("30000000"), 30000000);
  assert.equal(parsePositiveIntParam("abc"), undefined);
  assert.equal(parsePositiveIntParam("0"), undefined);
  assert.equal(parsePositiveIntParam("-500"), undefined);
  assert.equal(parsePositiveIntParam("12.5"), undefined);
  assert.equal(parsePositiveIntParam("999999999999"), undefined);
  assert.equal(parsePositiveIntParam(null), undefined);
});

test("used-cars page and search APIs validate fuel/numeric params before Prisma queries", () => {
  for (const rel of [
    "src/app/used-cars/page.tsx",
    "src/app/api/used-cars/search/route.ts",
    "src/app/api/cars/search/route.ts",
  ]) {
    const src = fs.readFileSync(path.join(process.cwd(), rel), "utf8");
    assert.match(src, /parseFuelTypeParam/);
    assert.match(src, /parsePositiveIntParam/);
    assert.doesNotMatch(src, /where\.fuelType\s*=\s*fuel\s+as\s+any/);
    assert.doesNotMatch(src, /whereUsed\.fuelType\s*=\s*fuelType\s+as\s+any/);
  }
});
