import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const seoJsonLdUrl = new URL("../src/lib/seo-jsonld.ts", import.meta.url).href;
const { buildBreadcrumbListJsonLd, buildCalculatorJsonLd } = await import(seoJsonLdUrl);

const root = process.cwd();

describe("Calculator & Guide JSON-LD SEO regression", () => {
  it("builds 1-indexed BreadcrumbList with clean canonical URLs", () => {
    const breadcrumb = buildBreadcrumbListJsonLd(
      [
        { name: "홈", url: "https://car.huzy.net" },
        { name: "자동차 계산기", url: "https://car.huzy.net/calculator" },
        { name: "내 예산 맞춤 추천 계산기", url: "https://car.huzy.net/calculator/budget" },
      ],
      "https://car.huzy.net/calculator/budget#breadcrumb",
    );

    assert.equal(breadcrumb["@type"], "BreadcrumbList");
    assert.equal(breadcrumb["@id"], "https://car.huzy.net/calculator/budget#breadcrumb");
    assert.equal(breadcrumb.itemListElement.length, 3);
    assert.deepEqual(
      breadcrumb.itemListElement.map((el: { position: number; item: string }) => [el.position, el.item]),
      [
        [1, "https://car.huzy.net"],
        [2, "https://car.huzy.net/calculator"],
        [3, "https://car.huzy.net/calculator/budget"],
      ],
    );
  });

  it("builds WebApplication + BreadcrumbList graph without duplicate @type conflicts", () => {
    const withoutFaq = buildCalculatorJsonLd({
      url: "https://car.huzy.net/calculator/budget",
      name: "CAR HUZY 내 예산 맞춤 자동차 추천 계산기",
      description: "예산 맞춤 차량 추천",
      breadcrumbs: [
        { name: "홈", url: "https://car.huzy.net" },
        { name: "자동차 계산기", url: "https://car.huzy.net/calculator" },
        { name: "내 예산 맞춤 추천 계산기", url: "https://car.huzy.net/calculator/budget" },
      ],
    });

    assert.equal(withoutFaq["@context"], "https://schema.org");
    const typesWithoutFaq = withoutFaq["@graph"].map((node: { "@type": string }) => node["@type"]);
    assert.deepEqual(typesWithoutFaq, ["BreadcrumbList", "WebApplication"]);
    assert.equal(new Set(typesWithoutFaq).size, typesWithoutFaq.length);

    const webapp = withoutFaq["@graph"][1];
    assert.equal(webapp.url, "https://car.huzy.net/calculator/budget");
    assert.equal(webapp["@id"], "https://car.huzy.net/calculator/budget#webapp");
    assert.equal(webapp.applicationCategory, "FinanceApplication");
    assert.equal(webapp.inLanguage, "ko-KR");
    assert.equal(webapp.offers.priceCurrency, "KRW");

    const withFaq = buildCalculatorJsonLd({
      url: "https://car.huzy.net/calculator/tax",
      name: "CAR HUZY 2026 자동차세 & 취등록세 계산기",
      description: "자동차세 계산기",
      breadcrumbs: [
        { name: "홈", url: "https://car.huzy.net" },
        { name: "자동차 계산기", url: "https://car.huzy.net/calculator" },
        { name: "자동차세·취등록세 계산기", url: "https://car.huzy.net/calculator/tax" },
      ],
      faqs: [{ question: "질문", answer: "답변" }],
    });

    const typesWithFaq = withFaq["@graph"].map((node: { "@type": string }) => node["@type"]);
    assert.deepEqual(typesWithFaq, ["BreadcrumbList", "WebApplication", "FAQPage"]);
    assert.equal(new Set(typesWithFaq).size, typesWithFaq.length);
  });

  it("wires buildCalculatorJsonLd across all calculator routes without SoftwareApplication conflicts", () => {
    const calculatorFiles = [
      { file: "src/app/calculator/page.tsx", canonical: "https://car.huzy.net/calculator", expectFaq: true },
      { file: "src/app/calculator/tax/layout.tsx", canonical: "https://car.huzy.net/calculator/tax", expectFaq: true },
      { file: "src/app/calculator/installment/layout.tsx", canonical: "https://car.huzy.net/calculator/installment", expectFaq: true },
      { file: "src/app/calculator/budget/layout.tsx", canonical: "https://car.huzy.net/calculator/budget", expectFaq: false },
    ];

    for (const entry of calculatorFiles) {
      const source = fs.readFileSync(path.join(root, entry.file), "utf8");
      assert.ok(source.includes("buildCalculatorJsonLd"), `${entry.file} must use buildCalculatorJsonLd`);
      assert.ok(source.includes(`canonical: "${entry.canonical}"`), `${entry.file} must keep canonical URL`);
      assert.ok(!source.includes("SoftwareApplication"), `${entry.file} must not retain SoftwareApplication`);
      assert.equal(source.includes("faqs:"), entry.expectFaq, `${entry.file} FAQ presence mismatch`);
    }
  });

  it("keeps guide JSON-LD and SSR AdSense loader intact", () => {
    const guideIndex = fs.readFileSync(path.join(root, "src/app/guide/page.tsx"), "utf8");
    assert.ok(guideIndex.includes('"@type": "BreadcrumbList"'));
    assert.ok(guideIndex.includes('"@type": "CollectionPage"'));

    const guideDetail = fs.readFileSync(path.join(root, "src/app/guide/[slug]/page.tsx"), "utf8");
    assert.ok(guideDetail.includes('"@type": "BreadcrumbList"'));
    assert.ok(guideDetail.includes('"@type": "Article"'));
    assert.ok(guideDetail.includes('"@type": "FAQPage"'));

    const rootLayout = fs.readFileSync(path.join(root, "src/app/layout.tsx"), "utf8");
    assert.ok(rootLayout.includes("ADSENSE_SRC"));
    assert.ok(rootLayout.includes('data-car-adsense="ssr"'));
  });
});
