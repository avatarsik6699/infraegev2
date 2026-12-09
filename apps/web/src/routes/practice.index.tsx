import { createFileRoute } from "@tanstack/react-router";
import {
  PracticeCatalogPage,
  getPracticeCatalog,
} from "~/pages/practice-catalog";
import { practiceCatalog } from "~/entities/practice-task";
import { pageHead } from "~/shared/lib/seo";
export const Route = createFileRoute("/practice/")({
  validateSearch: practiceCatalog.search,
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => getPracticeCatalog({ data: deps }),
  staleTime: 0,
  head: ({ loaderData, match }) => {
    const hasSearch = Object.values(match.search).some((v) => v !== undefined);
    const unavailable = loaderData?.status !== "ready";
    let robots: "index,follow" | "noindex,follow" | "noindex,nofollow" =
      "index,follow";
    if (unavailable) robots = "noindex,nofollow";
    else if (hasSearch) robots = "noindex,follow";
    const title =
      "Банк задач ЕГЭ по информатике 2027: практика с проверкой — Кодумка";
    const description =
      "Задачи ЕГЭ по информатике 1–27 с автоматической проверкой ответа, подсказками и разборами решений на Python и в Excel.";
    const path =
      !unavailable && hasSearch
        ? practiceCatalog.href(match.search)
        : "/practice";
    const head = pageHead.create({
      title,
      description,
      path,
      robots,
    });
    return robots === "index,follow"
      ? pageHead.withStructuredData(head, [
          pageHead.createBreadcrumbStructuredData([
            { name: "Главная", path: "/" },
            { name: "Практика", path: "/practice" },
          ]),
          pageHead.createCollectionPageStructuredData({
            name: title,
            description,
            path: "/practice",
          }),
        ])
      : head;
  },
  component: PracticeCatalogRoute,
});
function PracticeCatalogRoute() {
  return (
    <PracticeCatalogPage
      search={Route.useSearch()}
      result={Route.useLoaderData()}
    />
  );
}
