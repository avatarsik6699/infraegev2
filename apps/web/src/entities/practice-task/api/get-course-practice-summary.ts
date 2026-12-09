import { createServerFn } from "@tanstack/react-start";
import { loadCoursePracticeSummary } from "./server-loaders";

export const getCoursePracticeSummary = createServerFn({ method: "GET" })
  .validator((courseId: string) => courseId)
  .handler(({ data }) => loadCoursePracticeSummary(data));
