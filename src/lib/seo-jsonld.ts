const BASE_URL = "https://car.huzy.net";
export const DEFAULT_OG_IMAGE_URL = `${BASE_URL}/icon-512.png`;

export interface BreadcrumbItemInput {
  name: string;
  url: string;
}

export interface FaqItemInput {
  question: string;
  answer: string;
}

export interface ItemListEntryInput {
  name: string;
  url: string;
}

export interface WebApplicationJsonLdOptions {
  url: string;
  name: string;
  description: string;
  applicationCategory?: string;
}

export interface CollectionPageJsonLdOptions {
  url: string;
  name: string;
  description?: string;
  mainEntity?: Record<string, unknown>;
  hasPart?: Record<string, unknown>[];
}

export interface CalculatorJsonLdOptions {
  url: string;
  name: string;
  description: string;
  breadcrumbs: BreadcrumbItemInput[];
  faqs?: FaqItemInput[];
}

export interface DiscussionForumCommentInput {
  text: string;
  authorName: string;
  dateCreated: string;
}

export interface DiscussionForumPostingJsonLdOptions {
  url: string;
  headline: string;
  text: string;
  authorName: string;
  datePublished: string;
  dateModified?: string;
  articleSection?: string;
  likeCount?: number;
  commentCount?: number;
  comments?: DiscussionForumCommentInput[];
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
 * Builds a schema.org ItemList node matching the on-page link order.
 */
export function buildItemListJsonLd(
  name: string,
  items: ItemListEntryInput[],
  options?: { id?: string; numberOfItems?: number },
) {
  return {
    "@type": "ItemList" as const,
    ...(options?.id ? { "@id": options.id } : {}),
    name,
    numberOfItems: options?.numberOfItems ?? items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem" as const,
      position: index + 1,
      name: item.name,
      url: item.url,
    })),
  };
}

/**
 * Builds a schema.org WebApplication node for the free browser tools
 * (comparison matrix, plate lookup) without duplicating page-level types.
 */
export function buildWebApplicationJsonLd(options: WebApplicationJsonLdOptions) {
  const { url, name, description, applicationCategory = "AutomotiveApplication" } = options;
  return {
    "@type": "WebApplication" as const,
    "@id": `${url}#webapp`,
    name,
    url,
    description,
    operatingSystem: "All",
    applicationCategory,
    browserRequirements: "Requires JavaScript",
    inLanguage: "ko-KR",
    image: DEFAULT_OG_IMAGE_URL,
    isPartOf: { "@id": `${BASE_URL}/#website` },
    offers: {
      "@type": "Offer" as const,
      price: "0",
      priceCurrency: "KRW",
    },
  };
}

/**
 * Builds a schema.org CollectionPage node for car hub/brand listing pages.
 * It references the BreadcrumbList node by @id so the graph has no duplicates.
 */
export function buildCollectionPageJsonLd(options: CollectionPageJsonLdOptions) {
  const { url, name, description, mainEntity, hasPart } = options;
  return {
    "@type": "CollectionPage" as const,
    "@id": `${url}#webpage`,
    name,
    ...(description ? { description } : {}),
    url,
    inLanguage: "ko-KR",
    isPartOf: { "@id": `${BASE_URL}/#website` },
    breadcrumb: { "@id": `${url}#breadcrumb` },
    image: DEFAULT_OG_IMAGE_URL,
    primaryImageOfPage: {
      "@type": "ImageObject" as const,
      url: DEFAULT_OG_IMAGE_URL,
    },
    ...(mainEntity ? { mainEntity } : {}),
    ...(hasPart ? { hasPart } : {}),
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
      image: DEFAULT_OG_IMAGE_URL,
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

/**
 * Builds a schema.org DiscussionForumPosting node for community threads.
 */
export function buildDiscussionForumPostingJsonLd(
  options: DiscussionForumPostingJsonLdOptions,
) {
  const {
    url,
    headline,
    text,
    authorName,
    datePublished,
    dateModified,
    articleSection,
    likeCount = 0,
    commentCount,
    comments,
  } = options;

  return {
    "@type": "DiscussionForumPosting" as const,
    "@id": `${url}#post`,
    url,
    headline,
    text,
    datePublished,
    ...(dateModified ? { dateModified } : {}),
    ...(articleSection ? { articleSection } : {}),
    inLanguage: "ko-KR",
    image: DEFAULT_OG_IMAGE_URL,
    author: {
      "@type": "Person" as const,
      name: authorName,
    },
    publisher: { "@id": `${BASE_URL}/#organization` },
    isPartOf: { "@id": `${BASE_URL}/#website` },
    mainEntityOfPage: url,
    interactionStatistic: [
      {
        "@type": "InteractionCounter" as const,
        interactionType: "https://schema.org/LikeAction",
        userInteractionCount: likeCount,
      },
      {
        "@type": "InteractionCounter" as const,
        interactionType: "https://schema.org/CommentAction",
        userInteractionCount: commentCount ?? comments?.length ?? 0,
      },
    ],
    ...(comments && comments.length > 0
      ? {
          comment: comments.slice(0, 10).map((c) => ({
            "@type": "Comment" as const,
            text: c.text,
            dateCreated: c.dateCreated,
            author: {
              "@type": "Person" as const,
              name: c.authorName,
            },
          })),
        }
      : {}),
  };
}
