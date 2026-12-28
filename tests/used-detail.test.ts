import test from "node:test";
import assert from "node:assert/strict";
import { prisma } from "../src/lib/db";
import Page, { generateMetadata } from "../src/app/used-cars/[brand]/[model]/page";

const props = { params: Promise.resolve({ brand: "test", model: "sample" }) };

for (const { prices, stats } of [
  { prices: [], stats: false },
  { prices: [], stats: true },
  { prices: [12000000, 9000000], stats: false },
]) {
  test(`used detail: ${prices.length} listings, stats=${stats}`, async (t) => {
    const model = {
      nameKo: "테스트", slug: "sample", brand: { nameKo: "브랜드", slug: "test" },
      minPrice: 30000000, maxPrice: 40000000,
      marketStats: stats ? [{ year: 2024, avgPrice: 10000000, minPrice: 8000000,
        maxPrice: 12000000, depreciationRate: 50 }] : [],
      usedCars: prices.map((price, id) => ({ id, price, mileageKm: 1000 })),
    };
    const original = prisma.carModel.findFirst;
    t.after(() => { prisma.carModel.findFirst = original; });
    prisma.carModel.findFirst = (async () => model) as unknown as typeof original;
    const metadata = await generateMetadata(props);
    const page = await Page(props);
    const json = JSON.parse(page.props.children[0].props.dangerouslySetInnerHTML.__html);
    const car = json["@graph"].find((item: { model?: string }) => item.model === model.nameKo);
    const content = JSON.stringify(page, ["props", "children", "href"]);
    if (!prices.length) {
      assert.equal(car.offers, undefined);
      assert.doesNotMatch(content, /calculator\/(installment|tax)\?price=/);
    } else {
      assert.equal(car.offers.offerCount, 2);
      assert.equal(car.offers.lowPrice, 9000000);
      assert.equal(car.offers.highPrice, 12000000);
    }
    for (const calculator of ["installment", "tax"]) {
      const query = prices.length ? "?price=12000000" : "";
      assert.ok(content.includes(`"/calculator/${calculator}${query}"`));
    }
    assert.doesNotMatch(JSON.stringify(metadata) + car.description + content, /실거래 (시세|데이터)/);
    assert.match(String(metadata.title), /추정/);
  });
}
