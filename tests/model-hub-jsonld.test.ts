import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const seoJsonLdUrl = new URL("../src/lib/seo-jsonld.ts", import.meta.url).href;
const {
  buildBreadcrumbListJsonLd,
  buildItemListJsonLd,
  buildWebApplicationJsonLd,
  buildCollectionPageJsonLd,
} = await import(seoJsonLdUrl);

const root = process.cwd();

function read(file: string) {
  return fs.readFileSync(path.join(root, file), "utf8");
}

describe("Car model/brand/hub JSON-LD & internal links regression", () => {
  it("builds ItemList nodes whose count always matches the emitted items", () => {
    const items = [
      { name: "현대 신차 가격표", url: "https://car.huzy.net/new-cars/hyundai" },
      { name: "기아 신차 가격표", url: "https://car.huzy.net/new-cars/kia" },
    ];
    const list = buildItemListJsonLd("브랜드별 신차 가격표", items);

    assert.equal(list["@type"], "ItemList");
    assert.equal(list.numberOfItems, 2);
    assert.deepEqual(
      list.itemListElement.map((el: { position: number; url: string }) => [el.position, el.url]),
      [
        [1, items[0].url],
        [2, items[1].url],
      ],
    );

    const explicit = buildItemListJsonLd("중고차", items, { id: "https://car.huzy.net/used-cars#list", numberOfItems: 2 });
    assert.equal(explicit["@id"], "https://car.huzy.net/used-cars#list");
  });

  it("builds CollectionPage referencing the breadcrumb node without duplicate types", () => {
    const url = "https://car.huzy.net/used-cars/hyundai";
    const list = buildItemListJsonLd("현대 중고차", [
      { name: "그랜저 중고차 시세", url: "https://car.huzy.net/used-cars/hyundai/grandeur" },
    ]);
    const page = buildCollectionPageJsonLd({
      url,
      name: "현대 중고차 시세 & 모델별 감가 분석",
      mainEntity: list,
    });

    assert.equal(page["@type"], "CollectionPage");
    assert.equal(page["@id"], `${url}#webpage`);
    assert.equal(page.breadcrumb["@id"], `${url}#breadcrumb`);
    assert.equal(page.isPartOf["@id"], "https://car.huzy.net/#website");
    assert.equal(page.mainEntity, list);

    const graph = [
      buildBreadcrumbListJsonLd(
        [
          { name: "홈", url: "https://car.huzy.net" },
          { name: "중고차", url: "https://car.huzy.net/used-cars" },
          { name: "현대", url },
        ],
        `${url}#breadcrumb`,
      ),
      page,
    ];
    const types = graph.map((node: { "@type": string }) => node["@type"]);
    assert.deepEqual(types, ["BreadcrumbList", "CollectionPage"]);
    assert.equal(new Set(types).size, types.length);
  });

  it("builds WebApplication nodes for compare/lookup tools", () => {
    const url = "https://car.huzy.net/compare";
    const app = buildWebApplicationJsonLd({
      url,
      name: "CAR HUZY 자동차 제원·할부·유지비 비교",
      description: "최대 3개 차량 비교",
    });

    assert.equal(app["@type"], "WebApplication");
    assert.equal(app["@id"], `${url}#webapp`);
    assert.equal(app.url, url);
    assert.equal(app.applicationCategory, "AutomotiveApplication");
    assert.equal(app.inLanguage, "ko-KR");
    assert.equal(app.offers.price, "0");
    assert.equal(app.offers.priceCurrency, "KRW");

    const finance = buildWebApplicationJsonLd({
      url: "https://car.huzy.net/calculator/tax",
      name: "세금 계산기",
      description: "세금",
      applicationCategory: "FinanceApplication",
    });
    assert.equal(finance.applicationCategory, "FinanceApplication");
  });

  it("wires BreadcrumbList, CollectionPage/ItemList and internal links on new-car & used-car pages", () => {
    const cases: Array<{
      file: string;
      builders: string[];
      links: string[];
      literals: string[];
    }> = [
      {
        file: "src/app/new-cars/page.tsx",
        builders: ["buildBreadcrumbListJsonLd", "buildCollectionPageJsonLd", "buildItemListJsonLd"],
        links: ["/used-cars", "/calculator/tax", "/calculator/installment", "/calculator/budget", "/compare", "/guide"],
        literals: ['aria-label="이동 경로"'],
      },
      {
        file: "src/app/new-cars/[brand]/page.tsx",
        builders: ["buildBreadcrumbListJsonLd", "buildCollectionPageJsonLd", "buildItemListJsonLd", '"@type": "FAQPage"'],
        links: ["/used-cars/${brand.slug}", "/calculator/tax", "/calculator/installment", "/calculator/budget", "/compare", "/guide"],
        literals: ["`${pageUrl}#faq`"],
      },
      {
        file: "src/app/new-cars/[brand]/[model]/page.tsx",
        builders: ["buildBreadcrumbListJsonLd", '"@type": "Car"', "mainEntityOfPage: pageUrl", '`${pageUrl}#car`'],
        links: [
          "/calculator/budget",
          "/calculator/tax",
          "/calculator/installment",
          "/compare",
          `\`/new-cars/\${model.brand.slug}\``,
          `\`/used-cars/\${model.brand.slug}\``,
        ],
        literals: ["RelatedModelsSection"],
      },
      {
        file: "src/app/used-cars/page.tsx",
        builders: ["buildBreadcrumbListJsonLd", "buildCollectionPageJsonLd", "buildItemListJsonLd"],
        links: ["/new-cars", "/lookup", "/calculator/installment", "/calculator/tax", "/calculator/budget", "/compare", "/guide"],
        literals: ["buildItemListJsonLd(\"중고차 모델별 시세\", modelItems)"],
      },
      {
        file: "src/app/used-cars/[brand]/page.tsx",
        builders: ["buildBreadcrumbListJsonLd", "buildCollectionPageJsonLd", "buildItemListJsonLd"],
        links: ["/lookup", `\`/used-cars/\${brand.slug}\``, "/calculator/installment", "/calculator/tax", "/calculator/budget", "/compare", "/guide"],
        literals: ["`/new-cars/${brand.slug}`"],
      },
      {
        file: "src/app/used-cars/[brand]/[model]/page.tsx",
        builders: ["buildBreadcrumbListJsonLd", '"@type": "Product"', "mainEntityOfPage: pageUrl", '`${pageUrl}#product`'],
        links: [
          "/calculator/installment",
          "/calculator/tax",
          "/calculator/budget",
          "/compare",
          `\`/new-cars/\${model.brand.slug}\``,
          `\`/used-cars/\${model.brand.slug}\``,
        ],
        literals: ["RelatedModelsSection"],
      },
    ];

    for (const entry of cases) {
      const source = read(entry.file);
      for (const token of entry.builders) {
        assert.ok(source.includes(token), `${entry.file} must contain ${token}`);
      }
      for (const link of entry.links) {
        assert.ok(source.includes(link), `${entry.file} must link to ${link}`);
      }
      for (const literal of entry.literals) {
        assert.ok(source.includes(literal), `${entry.file} must contain ${literal}`);
      }
      assert.equal(
        source.split('type="application/ld+json"').length - 1,
        1,
        `${entry.file} must emit exactly one JSON-LD script`,
      );
      assert.ok(
        !source.includes('"@type": "BreadcrumbList"'),
        `${entry.file} must build BreadcrumbList through seo-jsonld (no inline duplicate)`,
      );
    }
  });

  it("adds BreadcrumbList + WebApplication JSON-LD and SSR links to compare & lookup", () => {
    const compare = read("src/app/compare/page.tsx");
    for (const token of [
      "buildBreadcrumbListJsonLd",
      "buildWebApplicationJsonLd",
      'type="application/ld+json"',
      "/new-cars",
      "/used-cars",
      "/calculator/installment",
      "/calculator/tax",
      "/calculator/budget",
      "/lookup",
      "/guide",
      'aria-label="이동 경로"',
    ]) {
      assert.ok(compare.includes(token), `compare/page.tsx must contain ${token}`);
    }
    assert.equal(compare.split('type="application/ld+json"').length - 1, 1);
    assert.ok(!compare.includes('"@type": "BreadcrumbList"'));

    const lookupLayout = read("src/app/lookup/layout.tsx");
    for (const token of [
      "buildBreadcrumbListJsonLd",
      "buildWebApplicationJsonLd",
      'type="application/ld+json"',
    ]) {
      assert.ok(lookupLayout.includes(token), `lookup/layout.tsx must contain ${token}`);
    }
    assert.equal(lookupLayout.split('type="application/ld+json"').length - 1, 1);

    const lookupPage = read("src/app/lookup/page.tsx");
    for (const token of [
      'aria-label="이동 경로"',
      "/new-cars",
      "/used-cars",
      "/calculator/installment",
      "/calculator/tax",
      "/calculator/budget",
      "/compare",
      "/guide",
    ]) {
      assert.ok(lookupPage.includes(token), `lookup/page.tsx must contain ${token}`);
    }
  });

  it("keeps calculator, guide detail structured data and AdSense SSR untouched", () => {
    const calculator = read("src/app/calculator/page.tsx");
    assert.ok(calculator.includes("buildCalculatorJsonLd"));
    const guideDetail = read("src/app/guide/[slug]/page.tsx");
    assert.ok(guideDetail.includes('"@type": "BreadcrumbList"'));
    assert.ok(guideDetail.includes('"@type": "Article"'));
    const rootLayout = read("src/app/layout.tsx");
    assert.ok(rootLayout.includes('data-car-adsense="ssr"'));
    assert.ok(rootLayout.includes("ADSENSE_SRC"));
  });
});
