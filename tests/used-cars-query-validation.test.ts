import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import test from "node:test";
import {
  MAX_CATALOG_PAGE,
  MAX_PRICE_KRW,
  MAX_SEARCH_LIMIT,
  MAX_SEARCH_PAGE,
  catalogPage,
  catalogTotalPages,
  parseCarSearchParams,
  parseFuelTypeParam,
  parsePositiveIntParam,
  parseUsedCarSearchParams,
  parseUsedCarsPageParams,
  parseVehicleTypeParam,
} from "../src/lib/catalog-pagination";

const require = createRequire(import.meta.url);
const esbuild = require("esbuild");

function evalModule(relPath: string, mocks: Record<string, unknown>) {
  const fullPath = path.resolve(process.cwd(), relPath);
  const transformed = esbuild.transformSync(fs.readFileSync(fullPath, "utf8"), {
    loader: relPath.endsWith(".tsx") ? "tsx" : "ts",
    format: "cjs",
    target: "es2022",
    jsx: "automatic",
  }).code;
  const mod = { exports: {} as Record<string, any> };
  vm.runInNewContext(transformed, {
    module: mod,
    exports: mod.exports,
    URL,
    URLSearchParams,
    require: (id: string) => {
      if (!(id in mocks)) throw new Error(`Unexpected dependency in mock VM: ${id}`);
      return mocks[id];
    },
  });
  return mod.exports;
}

const nextServerMock = {
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      body,
    }),
  },
};

test("parseFuelTypeParam normalizes valid enums and ev alias, rejecting invalid values", () => {
  assert.equal(parseFuelTypeParam("ELECTRIC"), "ELECTRIC");
  assert.equal(parseFuelTypeParam("electric"), "ELECTRIC");
  assert.equal(parseFuelTypeParam("ev"), "ELECTRIC");
  assert.equal(parseFuelTypeParam(" EV "), "ELECTRIC");
  assert.equal(parseFuelTypeParam("hybrid"), "HYBRID");
  assert.equal(parseFuelTypeParam("invalid"), null);
  assert.equal(parseFuelTypeParam(["ELECTRIC"]), null);
  assert.equal(parseFuelTypeParam(undefined), null);
});

test("parseVehicleTypeParam validates Prisma VehicleType enum values", () => {
  assert.equal(parseVehicleTypeParam("suv"), "SUV");
  assert.equal(parseVehicleTypeParam("SEDAN"), "SEDAN");
  assert.equal(parseVehicleTypeParam("spaceship"), null);
  assert.equal(parseVehicleTypeParam(["SUV"]), null);
});

test("parsePositiveIntParam and catalogPage enforce safe bounds and caps", () => {
  assert.equal(parsePositiveIntParam("3000"), 3000);
  assert.equal(parsePositiveIntParam("0"), undefined);
  assert.equal(parsePositiveIntParam("-5"), undefined);
  assert.equal(parsePositiveIntParam("12.5"), undefined);
  assert.equal(parsePositiveIntParam("abc"), undefined);
  assert.equal(catalogPage(undefined), 1);
  assert.equal(catalogPage(String(MAX_CATALOG_PAGE)), MAX_CATALOG_PAGE);
  assert.equal(catalogPage(String(MAX_CATALOG_PAGE + 1)), null);
  assert.equal(catalogPage(["1"]), null);
  assert.equal(catalogTotalPages(0), 1);
  assert.equal(catalogTotalPages(15000), 500);
  assert.equal(catalogTotalPages(15001), MAX_CATALOG_PAGE);
  assert.equal(catalogTotalPages(30000), MAX_CATALOG_PAGE);
});

test("parseUsedCarSearchParams distinguishes absent/valid/invalid, duplicates, zero semantics, and page/limit caps", () => {
  const empty = parseUsedCarSearchParams(new URLSearchParams());
  assert.equal(empty.ok, true);
  if (empty.ok) {
    assert.equal(empty.value.page, 1);
    assert.equal(empty.value.limit, 20);
    assert.equal(empty.value.minPrice, undefined);
  }

  const zeroValid = parseUsedCarSearchParams(
    new URLSearchParams("fuel=ev&minPrice=0&maxPrice=0&maxMileage=0&certified=false&page=200&limit=50")
  );
  assert.equal(zeroValid.ok, true);
  if (zeroValid.ok) {
    assert.equal(zeroValid.value.fuel, "ELECTRIC");
    assert.equal(zeroValid.value.minPrice, 0);
    assert.equal(zeroValid.value.maxPrice, 0);
    assert.equal(zeroValid.value.maxMileage, 0);
    assert.equal(zeroValid.value.certifiedOnly, false);
    assert.equal(zeroValid.value.page, MAX_SEARCH_PAGE);
    assert.equal(zeroValid.value.limit, MAX_SEARCH_LIMIT);
  }

  // Prisma price columns store KRW won directly; normal budgets (5M, 30M, MAX_PRICE_KRW) must pass
  for (const validPriceQs of [
    "maxPrice=5000000",
    "minPrice=5000000&maxPrice=30000000",
    `maxPrice=${MAX_PRICE_KRW}`,
  ]) {
    const res = parseUsedCarSearchParams(new URLSearchParams(validPriceQs));
    assert.equal(res.ok, true, `expected valid KRW price for: ${validPriceQs}`);
  }

  const badQueries = [
    "fuel=invalid",
    "fuel=ELECTRIC&fuel=DIESEL",
    "brand=hyundai&brand=kia",
    "page=0",
    "page=201",
    "page=2147483647",
    "limit=0",
    "limit=51",
    "maxPrice=-1",
    "maxPrice=01",
    "maxPrice=abc",
    `maxPrice=${MAX_PRICE_KRW + 1}`,
    "maxPrice=2147483648",
    "maxPrice=9999999999",
    "minPrice=5000000&maxPrice=3000000",
    "minYear=2025&maxYear=2020",
    "certified=yes",
  ];
  for (const qs of badQueries) {
    const res = parseUsedCarSearchParams(new URLSearchParams(qs));
    assert.equal(res.ok, false, `expected invalid for: ${qs}`);
  }
});

test("parseCarSearchParams rejects malformed, duplicate, out-of-cap, and inverted ranges", () => {
  const valid = parseCarSearchParams(
    new URLSearchParams("fuel=ev&type=suv&carType=used&minPrice=0&maxPrice=0&page=1&limit=10")
  );
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.value.fuelType, "ELECTRIC");
    assert.equal(valid.value.vehicleType, "SUV");
    assert.equal(valid.value.carType, "USED");
    assert.equal(valid.value.minPrice, 0);
    assert.equal(valid.value.maxPrice, 0);
  }

  const validBudget = parseCarSearchParams(
    new URLSearchParams(`minPrice=5000000&maxPrice=30000000`)
  );
  assert.equal(validBudget.ok, true);
  if (validBudget.ok) {
    assert.equal(validBudget.value.minPrice, 5000000);
    assert.equal(validBudget.value.maxPrice, 30000000);
  }

  for (const qs of [
    "fuel=bad",
    "type=bad",
    "carType=MOTORCYCLE",
    "q=a&q=b",
    "page=201",
    "limit=51",
    "minPrice=30000000&maxPrice=10000000",
    "maxPrice=-5",
    `maxPrice=${MAX_PRICE_KRW + 1}`,
    "maxPrice=9999999999",
  ]) {
    const res = parseCarSearchParams(new URLSearchParams(qs));
    assert.equal(res.ok, false, `expected invalid for: ${qs}`);
  }
});

test("/api/used-cars/search returns 400 with ZERO Prisma calls on invalid/duplicate/overflow params and preserves zero semantics", async () => {
  let dbCalls = 0;
  let lastWhere: any = null;
  const prismaMock = {
    usedCarListing: {
      findMany: async (args: any) => {
        dbCalls++;
        lastWhere = args.where;
        return [];
      },
      count: async () => {
        dbCalls++;
        return 0;
      },
    },
  };
  const catalogPagination = await import("../src/lib/catalog-pagination");
  const route = evalModule("src/app/api/used-cars/search/route.ts", {
    "next/server": nextServerMock,
    "@/lib/db": { prisma: prismaMock },
    "@/lib/catalog-pagination": catalogPagination,
  });

  for (const qs of [
    "fuel=invalid",
    "fuel=ELECTRIC&fuel=HYBRID",
    "page=2147483647",
    "maxPrice=abc",
    "maxPrice=-10",
    `maxPrice=${MAX_PRICE_KRW + 1}`,
    "maxPrice=9999999999",
    "minPrice=5000000&maxPrice=1000000",
  ]) {
    const res = await route.GET({ url: `https://car.huzy.net/api/used-cars/search?${qs}` });
    assert.equal(res.status, 400, `expected 400 for ${qs}`);
    assert.equal(res.body.success, false);
  }
  assert.equal(dbCalls, 0, "malformed/duplicate requests must make zero DB calls");

  const budgetRes = await route.GET({
    url: "https://car.huzy.net/api/used-cars/search?minPrice=5000000&maxPrice=30000000",
  });
  assert.equal(budgetRes.status, 200);
  assert.equal(dbCalls, 2);
  assert.deepEqual({...lastWhere.price}, { gte: 5000000, lte: 30000000 });

  const zeroRes = await route.GET({
    url: "https://car.huzy.net/api/used-cars/search?fuel=ev&minPrice=0&maxPrice=0&maxMileage=0",
  });
  assert.equal(zeroRes.status, 200);
  assert.equal(dbCalls, 4);
  assert.equal(lastWhere.fuelType, "ELECTRIC");
  assert.deepEqual({...lastWhere.price}, { gte: 0, lte: 0 });
  assert.deepEqual({...lastWhere.mileageKm}, { lte: 0 });
});

test("/api/cars/search returns 400 with ZERO Prisma calls on invalid/duplicate params and respects carType + zero semantics", async () => {
  let trimCalls = 0;
  let usedCalls = 0;
  let lastUsedWhere: any = null;
  const prismaMock = {
    carTrim: {
      findMany: async () => {
        trimCalls++;
        return [];
      },
    },
    usedCarListing: {
      findMany: async (args: any) => {
        usedCalls++;
        lastUsedWhere = args.where;
        return [];
      },
    },
  };
  const catalogPagination = await import("../src/lib/catalog-pagination");
  const route = evalModule("src/app/api/cars/search/route.ts", {
    "next/server": nextServerMock,
    "@/lib/db": { prisma: prismaMock },
    "@/lib/catalog-pagination": catalogPagination,
  });

  for (const qs of [
    "fuel=invalid",
    "type=invalid",
    "carType=invalid",
    "brand=a&brand=b",
    "page=201",
    "limit=100",
    "minPrice=50000000&maxPrice=10000000",
    `maxPrice=${MAX_PRICE_KRW + 1}`,
  ]) {
    const res = await route.GET({ url: `https://car.huzy.net/api/cars/search?${qs}` });
    assert.equal(res.status, 400, `expected 400 for ${qs}`);
  }
  assert.equal(trimCalls + usedCalls, 0, "invalid /api/cars/search must make zero DB calls");

  const budgetRes = await route.GET({
    url: "https://car.huzy.net/api/cars/search?maxPrice=30000000&carType=used",
  });
  assert.equal(budgetRes.status, 200);
  assert.equal(usedCalls, 1);
  assert.deepEqual({...lastUsedWhere.price}, { lte: 30000000 });

  const okRes = await route.GET({
    url: "https://car.huzy.net/api/cars/search?fuel=ev&type=suv&carType=used&minPrice=0&maxPrice=0",
  });
  assert.equal(okRes.status, 200);
  assert.equal(trimCalls, 0);
  assert.equal(usedCalls, 2);
  assert.equal(lastUsedWhere.fuelType, "ELECTRIC");
  assert.deepEqual({...lastUsedWhere.model}, { vehicleType: "SUV" });
  assert.deepEqual({...lastUsedWhere.price}, { gte: 0, lte: 0 });
});

test("/used-cars SSR rejects array/invalid filters without scanning usedCarListing and preserves canonical/noindex + zero semantics", async () => {
  const jsx = (type: unknown, props: unknown) => ({ type, props });
  let listingCalls = 0;
  let lastWhere: any = null;
  const catalogPagination = await import("../src/lib/catalog-pagination");
  const canonicalSlug = await import("../src/lib/canonical-slug");
  const pageMod = evalModule("src/app/used-cars/page.tsx", {
    "react/jsx-runtime": { jsx, jsxs: jsx },
    react: { Fragment: "fragment" },
    "next/link": { __esModule: true, default: "a" },
    "next/cache": { unstable_cache: (fn: unknown) => fn },
    "next/navigation": {
      notFound: () => {
        throw new Error("NOT_FOUND_404");
      },
    },
    "lucide-react": new Proxy({}, { get: (_, k) => k }),
    "@/lib/catalog-pagination": catalogPagination,
    "@/lib/canonical-slug": canonicalSlug,
    "@/components/common/catalog-pagination": { CatalogPagination: "nav" },
    "@/lib/db": {
      prisma: {
        carBrand: { findMany: async () => [] },
        usedCarListing: {
          count: async (args: any) => {
            listingCalls++;
            lastWhere = args.where;
            return 0;
          },
          findMany: async () => {
            listingCalls++;
            return [];
          },
        },
      },
    },
    "@/lib/finance": { formatKoreanMoney: String },
    "@/components/ads/ad-banner": { __esModule: true, default: "aside" },
    "@/components/cars/car-image": { CarImage: "img" },
    "@/lib/metadata": { carDisplayName: (b: string, m: string) => `${b} ${m}` },
    "@/lib/seo-jsonld": new Proxy({}, { get: (_, k) => (...args: unknown[]) => ({ k, args }) }),
  });

  // Invalid / array filters on page 1 -> zero usedCarListing DB calls + noindex,follow + clean canonical
  for (const params of [
    { fuel: "invalid" },
    { brand: ["hyundai", "kia"] },
    { model: ["ioniq5", "avante"] },
    { q: ["a", "b"] },
    { maxPrice: "-10" },
    { maxPrice: "abc" },
    { maxPrice: String(MAX_PRICE_KRW + 1) },
    { maxPrice: "9999999999" },
  ]) {
    const meta = await pageMod.generateMetadata({ searchParams: Promise.resolve(params) });
    assert.equal(meta.alternates.canonical, "https://car.huzy.net/used-cars");
    assert.deepEqual({...meta.robots}, { index: false, follow: true });
    await pageMod.default({ searchParams: Promise.resolve(params) });
  }
  assert.equal(listingCalls, 0, "invalid SSR filters must not query usedCarListing");

  // Invalid filter on page 2 -> 404 without DB query
  await assert.rejects(
    () => pageMod.default({ searchParams: Promise.resolve({ fuel: "invalid", page: "2" }) }),
    /NOT_FOUND_404/
  );
  assert.equal(listingCalls, 0);

  // Valid KRW won budget filters (5M, 30M) must query usedCarListing with KRW won price
  await pageMod.default({ searchParams: Promise.resolve({ maxPrice: "30000000" }) });
  assert.equal(listingCalls, 2);
  assert.deepEqual({...lastWhere.price}, { lte: 30000000 });

  // Valid fuel=ev + maxPrice=0 -> normalized ELECTRIC + explicit price <= 0
  await pageMod.default({ searchParams: Promise.resolve({ fuel: "ev", maxPrice: "0" }) });
  assert.equal(listingCalls, 4);
  assert.equal(lastWhere.fuelType, "ELECTRIC");
  assert.deepEqual({...lastWhere.price}, { lte: 0 });

  // Parsed page helper sanity
  const parsedBudget = parseUsedCarsPageParams({ maxPrice: "5000000" });
  assert.equal(parsedBudget.hasInvalidFilter, false);
  assert.equal(parsedBudget.maxPrice, 5000000);
  assert.equal(parsedBudget.paginationFilters.maxPrice, "5000000");

  const parsedEv = parseUsedCarsPageParams({ fuel: "ev", maxPrice: "0" });
  assert.equal(parsedEv.hasInvalidFilter, false);
  assert.equal(parsedEv.paginationFilters.fuel, "ELECTRIC");
  assert.equal(parsedEv.paginationFilters.maxPrice, "0");
});
