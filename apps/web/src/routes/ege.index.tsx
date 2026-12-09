import { createFileRoute } from "@tanstack/react-router";
import { TopicCatalogPage } from "~/pages/topic-catalog";
import { pageHead } from "~/shared/lib/seo";

export const Route = createFileRoute("/ege/")({
  head: () => {
    const title = "Темы ЕГЭ по информатике 2027: все задания 1–27 — Кодумка";
    const description =
      "Все 25 тем ЕГЭ по информатике 2027 (задания 1–27): пошаговая теория, схемы, разборы на Python и Excel и задачи с проверкой ответа.";
    return pageHead.withStructuredData(
      pageHead.create({ title, description, path: "/ege" }),
      [
        pageHead.createBreadcrumbStructuredData([
          { name: "Главная", path: "/" },
          { name: "Темы ЕГЭ", path: "/ege" },
        ]),
        pageHead.createCollectionPageStructuredData({
          name: title,
          description,
          path: "/ege",
        }),
      ],
    );
  },
  component: TopicCatalogPage,
});
