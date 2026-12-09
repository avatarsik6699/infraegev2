import { getOffer } from "~/entities/billing";
import {
  loadPracticeFacets,
  loadTaskSitemapIndex,
  loadTaskSitemapPage,
  practiceHubs,
} from "~/entities/practice-task";
import { siteConfig } from "~/shared/config/site";
import { publicPaths } from "../public-paths";

function escape(value: string) {
  return value.replace(
    /[<>&"']/g,
    (char) =>
      ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        '"': "&quot;",
        "'": "&apos;",
      })[char]!,
  );
}
function xml(body: string) {
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}\n`, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
function urlset(entries: { path: string; updated?: string }[]) {
  return xml(
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.map((entry) => `<url><loc>${escape(siteConfig.origin + entry.path)}</loc>${entry.updated ? `<lastmod>${escape(entry.updated)}</lastmod>` : ""}</url>`).join("")}</urlset>`,
  );
}
function unavailable() {
  return new Response("Sitemap temporarily unavailable", {
    status: 503,
    headers: { "Cache-Control": "no-store", "Retry-After": "60" },
  });
}
async function index() {
  try {
    const data = await loadTaskSitemapIndex();
    const practiceLastMod = data.last_modified ?? undefined;
    const entries: { path: string; updated?: string }[] = [
      {
        path: "/sitemap-static.xml",
        updated: siteConfig.staticContentUpdatedAt,
      },
      ...Array.from({ length: data.pages }, (_, index) => ({
        path: `/sitemap-practice/${index + 1}.xml`,
        updated: practiceLastMod,
      })),
    ];
    return xml(
      `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.map((entry) => `<sitemap><loc>${escape(siteConfig.origin + entry.path)}</loc>${entry.updated ? `<lastmod>${escape(entry.updated)}</lastmod>` : ""}</sitemap>`).join("")}</sitemapindex>`,
    );
  } catch {
    return unavailable();
  }
}
async function tasks(rawPage: string) {
  // Change 249: legacy numeric paths (/sitemap-practice/1) redirect 301 to .xml.
  if (/^[1-9]\d{0,4}$/.test(rawPage) && Number(rawPage) <= 49999) {
    return new Response(null, {
      status: 301,
      headers: {
        Location: `${siteConfig.origin}/sitemap-practice/${rawPage}.xml`,
        "Cache-Control": "public, max-age=3600",
      },
    });
  }
  const match = /^([1-9]\d{0,4})\.xml$/.exec(rawPage);
  if (!match || Number(match[1]) > 49999)
    return new Response("Not found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  const pageNumber = Number(match[1]);
  try {
    const data = await loadTaskSitemapPage(pageNumber);
    if (data.tasks.length === 0)
      return new Response("Not found", {
        status: 404,
        headers: { "Cache-Control": "no-store" },
      });
    return urlset(
      data.tasks.map((task: { id: string; updated_at: string }) => ({
        path: `/practice/${task.id}`,
        updated: task.updated_at,
      })),
    );
  } catch {
    return unavailable();
  }
}
export const sitemaps = {
  index,
  tasks,
  // Change 194 / 253: plans and their terms are public pages only while selling is on;
  // /practice/ege-$number hubs join sitemap-static once they reach the ≥ 5 task threshold.
  static: async () => {
    const [offer, facets] = await Promise.all([
      getOffer().catch(() => undefined),
      loadPracticeFacets().catch(() => null),
    ]);
    const billing = Boolean(offer?.billing);
    const topicCounts = new Map(
      (facets?.topics ?? []).map((topic) => [topic.id, topic.count]),
    );
    const hubPaths = practiceHubs
      .all()
      .filter((hub) =>
        practiceHubs.isIndexable(topicCounts.get(hub.topicId) ?? 0),
      )
      .map((hub) => hub.path);
    const paths = [
      ...publicPaths,
      ...hubPaths,
      ...(billing ? ["/pricing", "/oferta", "/vozvrat"] : []),
    ];
    return urlset(
      paths.map((path) => ({
        path,
        updated: siteConfig.staticContentUpdatedAt,
      })),
    );
  },
};
