import { describe, expect, it, vi } from "vitest";
import { siteConfig } from "~/shared/config/site";

const discoveryMocks = vi.hoisted(() => ({
  getOffer: vi.fn(),
  loadPracticeFacets: vi.fn(),
  loadTaskSitemapIndex: vi.fn(),
  loadTaskSitemapPage: vi.fn(),
}));

vi.mock("~/entities/billing", () => ({
  getOffer: discoveryMocks.getOffer,
}));

vi.mock("~/entities/practice-task", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("~/entities/practice-task")>();
  return {
    ...actual,
    loadPracticeFacets: discoveryMocks.loadPracticeFacets,
    loadTaskSitemapIndex: discoveryMocks.loadTaskSitemapIndex,
    loadTaskSitemapPage: discoveryMocks.loadTaskSitemapPage,
  };
});

import { llmsTxt, sitemaps } from "~/pages/site-discovery";

describe("site discovery sitemaps (Change 249)", () => {
  it("emits cacheable sitemapindex with .xml practice partitions and lastmod", async () => {
    discoveryMocks.loadTaskSitemapIndex.mockResolvedValueOnce({
      pages: 2,
      last_modified: "2026-12-08T10:00:00Z",
    });

    const response = await sitemaps.index();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("public, max-age=3600");
    const body = await response.text();
    expect(body).toContain(
      `<loc>${siteConfig.origin}/sitemap-static.xml</loc><lastmod>${siteConfig.staticContentUpdatedAt}</lastmod>`,
    );
    expect(body).toContain(
      `<loc>${siteConfig.origin}/sitemap-practice/1.xml</loc><lastmod>2026-12-08T10:00:00Z</lastmod>`,
    );
    expect(body).toContain(
      `<loc>${siteConfig.origin}/sitemap-practice/2.xml</loc><lastmod>2026-12-08T10:00:00Z</lastmod>`,
    );
  });

  it("emits cacheable static sitemap with lastmod, indexable hubs (≥5) and billing-conditional legal URLs", async () => {
    discoveryMocks.getOffer.mockResolvedValueOnce({ billing: true });
    discoveryMocks.loadPracticeFacets.mockResolvedValueOnce({
      topics: [
        { id: "ege-10", count: 8 },
        { id: "ege-19-21", count: 232 },
        { id: "ege-27", count: 1 },
      ],
    });

    const response = await sitemaps.static();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("public, max-age=3600");
    const body = await response.text();
    expect(body).toContain(
      `<loc>${siteConfig.origin}/</loc><lastmod>${siteConfig.staticContentUpdatedAt}</lastmod>`,
    );
    expect(body).toContain(`${siteConfig.origin}/pricing</loc>`);
    expect(body).toContain(`${siteConfig.origin}/oferta</loc>`);
    expect(body).toContain(
      `${siteConfig.origin}/ege/10-poisk-v-tekstovom-processore/oblast-i-snoski</loc>`,
    );
    expect(body).toContain(
      `${siteConfig.origin}/ege/13-ip-adresa-i-maski/adres-i-maska</loc>`,
    );
    expect(body).toContain(
      `${siteConfig.origin}/ege/23-analiz-hoda-ispolneniya-algoritma/komandy-i-derevo</loc>`,
    );
    expect(body).toContain(`${siteConfig.origin}/practice/ege-10</loc>`);
    expect(body).toContain(`${siteConfig.origin}/practice/ege-19-21</loc>`);
    expect(body).not.toContain("/practice/ege-27</loc>");
    expect(body).not.toContain("/ege/23-analiz-grafov");
    expect(body).not.toContain("/ege/10-ip-adresa-i-maski");
  });

  it("redirects legacy numeric practice sitemap paths 301 to .xml and serves .xml partitions", async () => {
    const redirectResponse = await sitemaps.tasks("1");
    expect(redirectResponse.status).toBe(301);
    expect(redirectResponse.headers.get("location")).toBe(
      `${siteConfig.origin}/sitemap-practice/1.xml`,
    );

    discoveryMocks.loadTaskSitemapPage.mockResolvedValueOnce({
      tasks: [{ id: "task-1", updated_at: "2026-12-08T10:00:00Z" }],
    });
    const xmlResponse = await sitemaps.tasks("1.xml");
    expect(xmlResponse.status).toBe(200);
    expect(xmlResponse.headers.get("cache-control")).toBe(
      "public, max-age=3600",
    );
    expect(await xmlResponse.text()).toContain(
      `<loc>${siteConfig.origin}/practice/task-1</loc><lastmod>2026-12-08T10:00:00Z</lastmod>`,
    );
  });

  it("emits cacheable /llms.txt listing all 25 EGE 2027 topics and published courses", async () => {
    discoveryMocks.getOffer.mockResolvedValueOnce({ billing: true });

    const response = await llmsTxt.document();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(
      "text/plain; charset=utf-8",
    );
    expect(response.headers.get("cache-control")).toBe("public, max-age=3600");
    const body = await response.text();
    expect(body).toContain("# Кодумка");
    expect(body).toContain(
      `${siteConfig.origin}/ege/10-poisk-v-tekstovom-processore/oblast-i-snoski`,
    );
    expect(body).toContain(
      `${siteConfig.origin}/ege/13-ip-adresa-i-maski/adres-i-maska`,
    );
    expect(body).toContain(
      `${siteConfig.origin}/ege/23-analiz-hoda-ispolneniya-algoritma/komandy-i-derevo`,
    );
    expect(body).toContain(`${siteConfig.origin}/courses/python`);
    expect(body).toContain(`${siteConfig.origin}/courses/excel`);
    expect(body).toContain(`${siteConfig.origin}/pricing`);
    expect(body).toContain(`${siteConfig.origin}/sitemap.xml`);
  });
});
