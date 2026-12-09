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
    return pageHead.create({
      title: "Практика — Кодумка",
      description:
        "Самостоятельные задачи по информатике: выбирайте навык, номер ЕГЭ и сложность, решайте с подсказками и разбором.",
      path:
        !unavailable && hasSearch
          ? practiceCatalog.href(match.search)
          : "/practice",
      robots,
    });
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
