import { siteConfig } from "~/shared/config/site";

type PageHeadRobots = "index,follow" | "noindex,follow" | "noindex,nofollow";

type PageHeadOptions = {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  noIndex?: boolean;
  robots?: PageHeadRobots;
  imagePath?: string;
  imageAlt?: string;
};

type BreadcrumbItem = {
  name: string;
  path: string;
};

type LearningResourceOptions = {
  title: string;
  description: string;
  path: string;
  educationalLevel?: string;
  learningResourceType?: string;
  teaches?: readonly string[];
  hasPaywall?: boolean;
  imagePath?: string;
};

type CourseOptions = {
  name: string;
  description: string;
  path: string;
  isAccessibleForFree: boolean;
  teaches?: readonly string[];
};

type PricingOfferItem = {
  name: string;
  priceRub: number;
};

function truncateDescription(text: string, maxLength = 165): string {
  const normalized = text
    .replace(/\*\*([^*]+)\*\*/gu, "$1")
    .replace(/`([^`]+)`/gu, "$1")
    .replace(/\s+/gu, " ")
    .trim();
  if (normalized.length <= maxLength) return normalized;
  const slice = normalized.slice(0, maxLength - 1);
  const lastSpace = slice.lastIndexOf(" ");
  const cut =
    lastSpace >= Math.floor(maxLength * 0.6)
      ? slice.slice(0, lastSpace)
      : slice;
  return `${cut.replace(/[,:;—–-]+$/u, "").trim()}…`;
}

function topicOgImagePath(taskNumbers: readonly number[]): string {
  const first = taskNumbers[0];
  const last = taskNumbers[taskNumbers.length - 1];
  if (first === undefined || last === undefined)
    return siteConfig.socialImagePath;
  const range =
    first === last ? String(first) : `${String(first)}-${String(last)}`;
  return `/og/ege-${range}.png`;
}

function courseOgImagePath(courseRouteSlug: string): string {
  return `/og/course-${courseRouteSlug}.png`;
}

function create(options: PageHeadOptions) {
  const canonical = new URL(options.path, siteConfig.origin).toString();
  const socialImage = new URL(
    options.imagePath ?? siteConfig.socialImagePath,
    siteConfig.origin,
  ).toString();
  const imageAlt = options.imageAlt ?? siteConfig.socialImageAlt;
  const description = truncateDescription(options.description);
  const robots =
    options.robots ?? (options.noIndex ? "noindex,nofollow" : "index,follow");

  return {
    meta: [
      { title: options.title },
      { name: "description", content: description },
      { name: "robots", content: robots },
      { property: "og:site_name", content: siteConfig.name },
      { property: "og:type", content: options.type ?? "website" },
      { property: "og:title", content: options.title },
      { property: "og:description", content: description },
      { property: "og:url", content: canonical },
      { property: "og:locale", content: "ru_RU" },
      { property: "og:image", content: socialImage },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: imageAlt },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: options.title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: socialImage },
      { name: "twitter:image:alt", content: imageAlt },
    ],
    links: [{ rel: "canonical", href: canonical }],
  };
}

function createWebsiteStructuredData() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    alternateName: "kodumka.ru",
    url: `${siteConfig.origin}/`,
    description: siteConfig.description,
    inLanguage: "ru",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteConfig.origin}/practice?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  } as const;
}

function createBreadcrumbStructuredData(items: readonly BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: new URL(item.path, siteConfig.origin).toString(),
    })),
  };
}

function createCollectionPageStructuredData(options: {
  name: string;
  description: string;
  path: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: options.name,
    description: truncateDescription(options.description),
    url: new URL(options.path, siteConfig.origin).toString(),
    inLanguage: "ru",
    isPartOf: {
      "@type": "WebSite",
      name: siteConfig.name,
      url: `${siteConfig.origin}/`,
    },
  };
}

/**
 * Change 192 / 252 (SPEC §6.1, no cloaking): every lesson, practice and task page
 * emits `LearningResource` + `Article` JSON-LD; `isAccessibleForFree: false` and
 * `hasPart` (`.paywall`) are included only when the paywall gate is actually rendered.
 */
function createLearningResourceStructuredData(
  options: LearningResourceOptions,
) {
  const hasPaywall = Boolean(options.hasPaywall);
  return {
    "@context": "https://schema.org",
    "@type": ["LearningResource", "Article"],
    name: options.title,
    headline: options.title,
    description: truncateDescription(options.description),
    url: new URL(options.path, siteConfig.origin).toString(),
    inLanguage: "ru",
    image: new URL(
      options.imagePath ?? siteConfig.socialImagePath,
      siteConfig.origin,
    ).toString(),
    dateModified: siteConfig.staticContentUpdatedAt,
    isAccessibleForFree: !hasPaywall,
    educationalLevel: options.educationalLevel ?? "ЕГЭ по информатике",
    learningResourceType: options.learningResourceType ?? "Урок",
    ...(options.teaches?.length ? { teaches: [...options.teaches] } : {}),
    isPartOf: {
      "@type": "WebSite",
      name: siteConfig.name,
      url: `${siteConfig.origin}/`,
    },
    ...(hasPaywall
      ? {
          hasPart: {
            "@type": "WebPageElement",
            isAccessibleForFree: false,
            cssSelector: ".paywall",
          },
        }
      : {}),
  };
}

function createCourseStructuredData(options: CourseOptions) {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: options.name,
    description: truncateDescription(options.description),
    url: new URL(options.path, siteConfig.origin).toString(),
    inLanguage: "ru",
    educationalLevel: "ЕГЭ по информатике",
    isAccessibleForFree: options.isAccessibleForFree,
    ...(options.teaches?.length ? { teaches: [...options.teaches] } : {}),
    provider: {
      "@type": "WebSite",
      name: siteConfig.name,
      url: `${siteConfig.origin}/`,
    },
  };
}

function createPricingStructuredData(options: {
  name: string;
  description: string;
  path: string;
  offers: readonly PricingOfferItem[];
}) {
  const url = new URL(options.path, siteConfig.origin).toString();
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: options.name,
    description: truncateDescription(options.description),
    url,
    offers: options.offers.map((offer) => ({
      "@type": "Offer",
      name: offer.name,
      price: offer.priceRub,
      priceCurrency: "RUB",
      availability: "https://schema.org/InStock",
      url,
    })),
  };
}

function createPaidArticleStructuredData(options: {
  title: string;
  description: string;
  path: string;
}) {
  return createLearningResourceStructuredData({
    ...options,
    hasPaywall: true,
  });
}

function withStructuredData(
  head: ReturnType<typeof create> & {
    scripts?: { type: string; children: string }[];
  },
  schemas: readonly Record<string, unknown>[],
) {
  const existing = head.scripts ?? [];
  return {
    ...head,
    scripts: [
      ...existing,
      ...schemas.map((schema) => ({
        type: "application/ld+json",
        children: JSON.stringify(schema),
      })),
    ],
  };
}

function withPaidArticle(
  head: ReturnType<typeof create>,
  options: { title: string; description: string; path: string },
) {
  return withStructuredData(head, [createPaidArticleStructuredData(options)]);
}

export const pageHead = {
  truncateDescription,
  topicOgImagePath,
  courseOgImagePath,
  create,
  createWebsiteStructuredData,
  createBreadcrumbStructuredData,
  createCollectionPageStructuredData,
  createLearningResourceStructuredData,
  createCourseStructuredData,
  createPricingStructuredData,
  createPaidArticleStructuredData,
  withStructuredData,
  withPaidArticle,
} as const;
