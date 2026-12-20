const BASE_URL = "https://car.huzy.net";

export interface BreadcrumbItemInput {
  name: string;
  url: string;
}

export interface FaqItemInput {
  question: string;
  answer: string;
}

export interface CalculatorJsonLdOptions {
  url: string;
  name: string;
  description: string;
  breadcrumbs: BreadcrumbItemInput[];
  faqs?: FaqItemInput[];
}

/**
 * Builds a schema.org BreadcrumbList node with 1-indexed ListItems.
 */
export function buildBreadcrumbListJsonLd(
  items: BreadcrumbItemInput[],
  id?: string,
) {
  return {
    "@type": "BreadcrumbList" as const,
    ...(id ? { "@id": id } : {}),
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem" as const,
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/**
 * Builds a consolidated @graph JSON-LD payload for calculator pages
 * containing BreadcrumbList, WebApplication, and optional FAQPage.
 */
export function buildCalculatorJsonLd(options: CalculatorJsonLdOptions) {
  const { url, name, description, breadcrumbs, faqs } = options;

  const graph: Record<string, unknown>[] = [
    buildBreadcrumbListJsonLd(breadcrumbs, `${url}#breadcrumb`),
    {
      "@type": "WebApplication",
      "@id": `${url}#webapp`,
      name,
      url,
      description,
      operatingSystem: "All",
      applicationCategory: "FinanceApplication",
      browserRequirements: "Requires JavaScript",
      inLanguage: "ko-KR",
      isPartOf: { "@id": `${BASE_URL}/#website` },
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "KRW",
      },
    },
  ];

  if (faqs && faqs.length > 0) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${url}#faq`,
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    });
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}
