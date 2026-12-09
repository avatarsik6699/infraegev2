import { createFileRoute, notFound } from "@tanstack/react-router";
import { getAccessState } from "~/entities/access";
import { getOffer } from "~/entities/billing";
import { safeReturnTo } from "~/features/account";
import { PricingPage } from "~/pages/pricing";
import { pageHead } from "~/shared/lib/seo";

const title = "Полный доступ к урокам ЕГЭ по информатике — Кодумка";
const description =
  "Месяц или год полного доступа ко всем сложным темам ЕГЭ по информатике (задания 17–27) и курсам: разовый платёж, без автопродления.";

export const Route = createFileRoute("/pricing")({
  validateSearch: (search: Record<string, unknown>): { from?: string } =>
    typeof search.from === "string" ? { from: search.from } : {},
  loader: async () => {
    const [offer, access] = await Promise.all([getOffer(), getAccessState()]);
    // Change 192: plans exist only while selling is on (flag BILLING_ENABLED).
    if (!offer?.billing) throw notFound();
    return { offer, access };
  },
  head: ({ loaderData }) => {
    const head = pageHead.create({
      title,
      description,
      path: "/pricing",
    });
    const plans = loaderData?.offer?.plans ?? [];
    return pageHead.withStructuredData(head, [
      pageHead.createBreadcrumbStructuredData([
        { name: "Главная", path: "/" },
        { name: "Доступ к урокам", path: "/pricing" },
      ]),
      ...(plans.length > 0
        ? [
            pageHead.createPricingStructuredData({
              name: "Полный доступ к Кодумке",
              description,
              path: "/pricing",
              offers: plans.map((plan) => ({
                name: `${plan.title} (${plan.days} дн.)`,
                priceRub: Math.round(plan.priceKopecks / 100),
              })),
            }),
          ]
        : []),
    ]);
  },
  component: PricingRoute,
});

function PricingRoute() {
  const data = Route.useLoaderData();
  const { from } = Route.useSearch();
  return (
    <PricingPage
      offer={data.offer}
      access={data.access}
      from={from ? safeReturnTo(from) : undefined}
    />
  );
}
