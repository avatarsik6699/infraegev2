import { createFileRoute } from "@tanstack/react-router";
import { FoundationPage } from "~/pages/foundation";
import { pageHead } from "~/shared/lib/seo";

export const Route = createFileRoute("/")({
  head: () => {
    const head = pageHead.create({
      title: "ЕГЭ по информатике 2027: теория, разборы и практика — Кодумка",
      description:
        "Бесплатная подготовка к ЕГЭ по информатике 2027: все 25 тем заданий 1–27 с разборами, курсы Python и Excel и банк задач с автоматической проверкой.",
      path: "/",
    });
    return pageHead.withStructuredData(head, [
      pageHead.createWebsiteStructuredData(),
    ]);
  },
  component: FoundationRoute,
});

function FoundationRoute() {
  return <FoundationPage />;
}
