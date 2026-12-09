import { createFileRoute } from "@tanstack/react-router";
import { getOffer } from "~/entities/billing";
import { RefundPage } from "~/pages/legal";
import { pageHead } from "~/shared/lib/seo";

export const Route = createFileRoute("/vozvrat")({
  loader: async () => ({
    billing: Boolean((await getOffer().catch(() => undefined))?.billing),
  }),
  staleTime: 60_000,
  head: ({ loaderData }) =>
    pageHead.create({
      title: "Возврат оплаты — Кодумка",
      description:
        "Как вернуть деньги за неиспользованные дни доступа к Кодумке.",
      path: "/vozvrat",
      noIndex: !loaderData?.billing,
    }),
  component: RefundPage,
});
