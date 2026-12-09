import { createServerFn } from "@tanstack/react-start";
import {
  setResponseHeader,
  setResponseStatus,
} from "@tanstack/react-start/server";
import { loadPracticeCatalog, practiceCatalog } from "~/entities/practice-task";
import { sessionCookie } from "~/shared/api/session-cookie.server";

export const getPracticeCatalog = createServerFn({ method: "GET" })
  .validator((data: Record<string, unknown>) => practiceCatalog.search(data))
  .handler(async ({ data }) => {
    const hasSession = Boolean(sessionCookie.header());
    const result = await loadPracticeCatalog(data);
    if (result.status !== "ready") {
      setResponseHeader("Cache-Control", "no-store");
      setResponseStatus(result.status === "invalid" ? 400 : 503);
    } else if (hasSession) {
      setResponseHeader("Cache-Control", "private, no-store");
    }
    return result;
  });
