import { createFileRoute } from "@tanstack/react-router";
import { llmsTxt } from "~/pages/site-discovery";

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: () => llmsTxt.document(),
    },
  },
});
