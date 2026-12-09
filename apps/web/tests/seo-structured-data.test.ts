import { describe, expect, it } from "vitest";
import { siteConfig } from "~/shared/config/site";
import { pageHead } from "~/shared/lib/seo";

describe("SEO structured data and description helpers (Change 252)", () => {
  it("truncates long descriptions at a word boundary without cutting words", () => {
    const short = "Короткое описание урока.";
    expect(pageHead.truncateDescription(short, 165)).toBe(short);

    const long =
      "Задание 10 ЕГЭ по информатике (Поиск в текстовом процессоре). " +
      "Из каких зон состоит текстовый документ, почему нельзя искать по всему файлу целиком, " +
      "когда просят одну главу, и как исключить сноски в Word и Writer.";
    const truncated = pageHead.truncateDescription(long, 165);
    expect(truncated.length).toBeLessThanOrEqual(165);
    expect(truncated.endsWith("…")).toBe(true);
    expect(truncated).not.toMatch(/[,:;—–-]…$/u);
  });

  it("emits WebSite structured data with SearchAction pointing to /practice?q=", () => {
    const website = pageHead.createWebsiteStructuredData();
    expect(website).toEqual({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Кодумка",
      alternateName: "kodumka.ru",
      url: "https://kodumka.ru/",
      description: siteConfig.description,
      inLanguage: "ru",
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: "https://kodumka.ru/practice?q={search_term_string}",
        },
        "query-input": "required name=search_term_string",
      },
    });
  });

  it("emits 1-indexed BreadcrumbList with absolute canonical URLs", () => {
    const crumbs = pageHead.createBreadcrumbStructuredData([
      { name: "Главная", path: "/" },
      { name: "Темы ЕГЭ", path: "/ege" },
      {
        name: "Задание 10. Поиск в текстовом процессоре",
        path: "/ege/10-poisk-v-tekstovom-processore/oblast-i-snoski",
      },
    ]);
    expect(crumbs["@type"]).toBe("BreadcrumbList");
    expect(crumbs.itemListElement).toEqual([
      {
        "@type": "ListItem",
        position: 1,
        name: "Главная",
        item: "https://kodumka.ru/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Темы ЕГЭ",
        item: "https://kodumka.ru/ege",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "Задание 10. Поиск в текстовом процессоре",
        item: "https://kodumka.ru/ege/10-poisk-v-tekstovom-processore/oblast-i-snoski",
      },
    ]);
  });

  it("emits LearningResource + Article with paywall hasPart strictly when gated", () => {
    const freeDoc = pageHead.createLearningResourceStructuredData({
      title:
        "Задание 10 ЕГЭ по информатике: Поиск в текстовом процессоре — Кодумка",
      description: "Теория и практика по заданию 10.",
      path: "/ege/10-poisk-v-tekstovom-processore/oblast-i-snoski",
      teaches: ["Поиск в текстовом процессоре"],
      hasPaywall: false,
    });
    expect(freeDoc["@type"]).toEqual(["LearningResource", "Article"]);
    expect(freeDoc.isAccessibleForFree).toBe(true);
    expect(freeDoc).not.toHaveProperty("hasPart");
    expect(freeDoc.dateModified).toBe(siteConfig.staticContentUpdatedAt);

    const gatedDoc = pageHead.createLearningResourceStructuredData({
      title: "Задание 25 ЕГЭ: практика и итог — Кодумка",
      description: "Итоговая практика по заданию 25.",
      path: "/ege/25-deliteli-i-maski/praktika",
      learningResourceType: "Практика",
      hasPaywall: true,
    });
    expect(gatedDoc.isAccessibleForFree).toBe(false);
    expect(gatedDoc.hasPart).toEqual({
      "@type": "WebPageElement",
      isAccessibleForFree: false,
      cssSelector: ".paywall",
    });
  });

  it("emits Course and Product/Offer structured data with RUB currency", () => {
    const course = pageHead.createCourseStructuredData({
      name: "Python с нуля",
      description: "Курс Python для ЕГЭ.",
      path: "/courses/python",
      isAccessibleForFree: false,
      teaches: ["Переменные", "Циклы"],
    });
    expect(course["@type"]).toBe("Course");
    expect(course.url).toBe("https://kodumka.ru/courses/python");
    expect(course.teaches).toEqual(["Переменные", "Циклы"]);

    const pricing = pageHead.createPricingStructuredData({
      name: "Полный доступ к Кодумке",
      description: "Месяц или год полного доступа.",
      path: "/pricing",
      offers: [
        { name: "Месяц (30 дн.)", priceRub: 490 },
        { name: "Год (365 дн.)", priceRub: 2990 },
      ],
    });
    expect(pricing["@type"]).toBe("Product");
    expect(pricing.offers).toHaveLength(2);
    expect(pricing.offers[0]).toMatchObject({
      "@type": "Offer",
      price: 490,
      priceCurrency: "RUB",
      availability: "https://schema.org/InStock",
    });
  });

  it("appends multiple JSON-LD scripts cleanly via withStructuredData", () => {
    const base = pageHead.create({
      title: "Проверка — Кодумка",
      description: "Описание.",
      path: "/ege",
    });
    const combined = pageHead.withStructuredData(base, [
      pageHead.createBreadcrumbStructuredData([{ name: "Главная", path: "/" }]),
      pageHead.createCollectionPageStructuredData({
        name: "Темы ЕГЭ",
        description: "Все темы.",
        path: "/ege",
      }),
    ]);
    expect(combined.scripts).toHaveLength(2);
    expect(combined.scripts[0]?.type).toBe("application/ld+json");
    expect(JSON.parse(combined.scripts[0]!.children)["@type"]).toBe(
      "BreadcrumbList",
    );
    expect(JSON.parse(combined.scripts[1]!.children)["@type"]).toBe(
      "CollectionPage",
    );
  });
});
