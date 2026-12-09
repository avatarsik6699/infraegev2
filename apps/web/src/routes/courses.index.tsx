import { createFileRoute } from "@tanstack/react-router";
import {
  CourseCatalogPage,
  getCatalogPracticeSummaries,
} from "~/pages/course-catalog";
import { pageHead } from "~/shared/lib/seo";

export const Route = createFileRoute("/courses/")({
  loader: () => getCatalogPracticeSummaries(),
  head: () => {
    const title = "Курсы Python и Excel для ЕГЭ по информатике — Кодумка";
    const description =
      "Мини-курсы по Python (30 уроков) и Excel (16 уроков) для подготовки к ЕГЭ по информатике: теория с примерами и задачи с проверкой ответа.";
    return pageHead.withStructuredData(
      pageHead.create({ title, description, path: "/courses" }),
      [
        pageHead.createBreadcrumbStructuredData([
          { name: "Главная", path: "/" },
          { name: "Мини-курсы", path: "/courses" },
        ]),
        pageHead.createCollectionPageStructuredData({
          name: title,
          description,
          path: "/courses",
        }),
      ],
    );
  },
  component: CourseCatalogRoute,
});

function CourseCatalogRoute() {
  const summaries = Route.useLoaderData();
  return <CourseCatalogPage summaries={summaries} />;
}
