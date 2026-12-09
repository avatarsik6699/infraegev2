import { createFileRoute } from "@tanstack/react-router";
import { siteConfig } from "~/shared/config/site";

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(
          // Change 194 / 249: account and sign-in pages carry `noindex`, so robots must still
          // reach them; task statement images/files stay readable under /api/tasks/*/files/
          // (non-images emit X-Robots-Tag: noindex), while machine APIs stay closed.
          // Yandex drops service, UTM and practice filter parameters via Clean-param.
          [
            "User-agent: *",
            "Allow: /",
            "Allow: /api/tasks/*/files/",
            "Disallow: /api/",
            "Disallow: /_serverFn/",
            "Clean-param: returnTo&from&plan&utm_source&utm_medium&utm_campaign&utm_content&utm_term&q&topics&sort&limit&skill&exam_number&difficulty&page",
            "",
            `Sitemap: ${siteConfig.origin}/sitemap.xml`,
            "",
          ].join("\n"),
          {
            headers: {
              "Content-Type": "text/plain; charset=utf-8",
              "Cache-Control": "public, max-age=3600",
            },
          },
        ),
    },
  },
});
