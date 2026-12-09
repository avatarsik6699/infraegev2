import { createFileRoute } from "@tanstack/react-router";
import { getOffer } from "~/entities/billing";
import { OfferPage } from "~/pages/legal";
import { pageHead } from "~/shared/lib/seo";

export const Route = createFileRoute("/oferta")({
  loader: async () => ({
    billing: Boolean((await getOffer().catch(() => undefined))?.billing),
  }),
  staleTime: 60_000,
  head: ({ loaderData }) =>
    pageHead.create({
      title: "Публичная оферта — Кодумка",
      description:
        "Условия предоставления доступа к платным материалам Кодумки.",
      path: "/oferta",
      noIndex: !loaderData?.billing,
    }),
  component: () => <OfferPage />,
});
