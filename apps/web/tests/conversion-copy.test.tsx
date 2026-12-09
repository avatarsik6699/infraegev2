import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { BillingTypes } from "~/entities/billing";
import { FoundationPage } from "~/pages/foundation";
import { PricingPage } from "~/pages/pricing";

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@tanstack/react-router")>();
  const RouterLink = ({
    children,
    params,
    to,
    ...props
  }: React.ComponentProps<"a"> & {
    to: string;
    params?: Record<string, string>;
  }) => {
    const href = Object.entries(params ?? {}).reduce(
      (path, [key, value]) => path.replace(`$${key}`, value),
      to,
    );
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  };
  return {
    ...actual,
    createLink:
      (Component: React.ComponentType<React.ComponentProps<"a">>) =>
      ({
        children,
        params,
        to,
        ...props
      }: React.ComponentProps<"a"> & {
        to: string;
        params?: Record<string, string>;
      }) => {
        const href = Object.entries(params ?? {}).reduce(
          (path, [key, value]) => path.replace(`$${key}`, value),
          to,
        );
        return (
          <Component href={href} {...props}>
            {children}
          </Component>
        );
      },
    Link: RouterLink,
  };
});

vi.mock("~/widgets/public-header", () => ({
  PublicHeader: () => <header data-testid="header" />,
}));

vi.mock("~/widgets/public-footer", () => ({
  PublicFooter: () => <footer data-testid="footer" />,
}));

vi.mock("~/shared/lib/media-query", () => ({
  useMediaQuery: () => true,
}));

vi.mock("~/shared/lib/use-in-viewport", () => ({
  useInViewport: () => false,
}));

const offer: BillingTypes.Offer = {
  billing: true,
  paywall: true,
  offerVersion: "2026-10-17",
  plans: [
    {
      id: "month",
      title: "Месяц",
      priceKopecks: 49000,
      days: 30,
      monthlyEquivalentKopecks: 49000,
      monthsPriceKopecks: 49000,
    },
    {
      id: "year",
      title: "Год",
      priceKopecks: 299000,
      days: 365,
      monthlyEquivalentKopecks: 24575,
      monthsPriceKopecks: 596167,
    },
  ],
};

afterEach(cleanup);

describe("conversion and site copy (Change 255)", () => {
  it("shows EGE-2027 topics, both Python and Excel courses, and practice bank in the home hero facts", () => {
    render(<FoundationPage />);
    const facts = screen.getByRole("list", { name: "Что есть на сайте" });
    expect(facts.textContent).toContain("25 тем ЕГЭ-2027");
    expect(facts.textContent).toContain("Python и Excel");
    expect(facts.textContent).toContain("Банк задач с проверкой");
    expect(screen.getByText(/без регистрации и смс/u)).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Открыть банк задач" }),
    ).toBeTruthy();
  });

  it("renders /pricing with explicit free-scope copy and the billing FAQ with refund link", () => {
    render(
      <PricingPage
        offer={offer}
        access={{
          status: "ready",
          paywall: true,
          signedIn: false,
          granted: false,
          until: null,
          restriction: null,
        }}
      />,
    );
    const faq = screen.getByRole("region", {
      name: "Частые вопросы об оплате",
    });
    expect(faq.textContent).toContain("Будут ли автоматические списания?");
    expect(faq.textContent).toContain(
      "Можно ли вернуть деньги, если не подойдёт?",
    );
    const refundLink = within(faq).getByRole("link", {
      name: "условий возврата",
    });
    expect(refundLink.getAttribute("href")).toBe("/refund");
  });
});
