import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { practiceCatalog, practiceHubs } from "~/entities/practice-task";
import { topicCatalog } from "~/entities/topic-catalog";
import { getPracticeCatalog, PracticeHubPage } from "~/pages/practice-catalog";
import { pageHead } from "~/shared/lib/seo";

type HubSearch = { page?: number };

function validateHubSearch(raw: Record<string, unknown>): HubSearch {
  const value = raw.page;
  let num: number | undefined;
  if (typeof value === "number") num = value;
  else if (typeof value === "string" && /^[1-9]\d{0,3}$/u.test(value))
    num = Number(value);
  return num && num >= 2 ? { page: num } : {};
}

export const Route = createFileRoute("/practice/ege-{$number}")({
  validateSearch: validateHubSearch,
  beforeLoad: ({ params, search }) => {
    const resolved = practiceHubs.resolve(params.number);
    if (resolved.kind === "not-found") throw notFound();
    if (resolved.kind === "redirect") {
      throw redirect({
        to: "/practice/ege-{$number}",
        params: { number: resolved.toParam },
        search: search.page ? { page: search.page } : undefined,
        statusCode: 301,
      });
    }
  },
  loaderDeps: ({ search }) => ({ page: search.page ?? 1 }),
  loader: async ({ params, deps }) => {
    const resolved = practiceHubs.resolve(params.number);
    if (resolved.kind !== "hub") throw notFound();
    const result = await getPracticeCatalog({
      data: {
        topics: [resolved.hub.topicId],
        page: deps.page > 1 ? deps.page : undefined,
      },
    });
    return { hub: resolved.hub, pageNumber: deps.page, result };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { hub, pageNumber, result } = loaderData;
    const taskLabel = topicCatalog.formatTaskNumbers(hub.taskNumbers);
    const total = result.status === "ready" ? (result.page?.total ?? 0) : 0;
    const title = `${taskLabel} ЕГЭ по информатике 2027 — задачи с проверкой: ${hub.title} — Кодумка`;
    const countPart =
      total > 0
        ? `${practiceCatalog.countLabel(total)} с автоматической проверкой ответа, подсказками и разборами.`
        : "Задачи с автоматической проверкой ответа, подсказками и разборами.";
    const description = `${taskLabel} ЕГЭ по информатике (${hub.title}): ${countPart} ${hub.summary}`;
    const path = practiceHubs.pageHref(hub.param, pageNumber);

    let robots: "index,follow" | "noindex,follow" | "noindex,nofollow" =
      "noindex,follow";
    if (result.status !== "ready") robots = "noindex,nofollow";
    else if (pageNumber === 1 && practiceHubs.isIndexable(total))
      robots = "index,follow";

    const imagePath = pageHead.topicOgImagePath(hub.taskNumbers);
    const head = pageHead.create({
      title,
      description,
      path,
      robots,
      imagePath,
      imageAlt: `${taskLabel} ЕГЭ по информатике: ${hub.title}`,
    });
    return pageHead.withStructuredData(head, [
      pageHead.createBreadcrumbStructuredData([
        { name: "Главная", path: "/" },
        { name: "Практика", path: "/practice" },
        { name: `${taskLabel}. ${hub.title}`, path: hub.path },
      ]),
      pageHead.createCollectionPageStructuredData({
        name: title,
        description,
        path,
      }),
    ]);
  },
  component: PracticeHubRoute,
});

function PracticeHubRoute() {
  const data = Route.useLoaderData();
  return (
    <PracticeHubPage
      hub={data.hub}
      pageNumber={data.pageNumber}
      result={data.result}
    />
  );
}
