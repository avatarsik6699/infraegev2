import { createServerOnlyFn } from "@tanstack/react-start";
import type { PracticeCatalogTypes } from "../practice-catalog.types";
import * as lessons from "./load-practice-tasks.server";
import * as catalog from "./load-catalog.server";
import * as discovery from "./load-discovery.server";

export const loadLessonPractice = createServerOnlyFn(
  (kind: "topic" | "course", id: string) =>
    lessons.fetchLessonPractice(kind, id),
);
export const loadCoursePracticeSummary = createServerOnlyFn((id: string) =>
  lessons.fetchCoursePracticeSummary(id),
);
export const loadTopicPracticeSummary = createServerOnlyFn(() =>
  lessons.fetchTopicPracticeSummary(),
);
export const loadPracticeCatalog = createServerOnlyFn(
  (search: PracticeCatalogTypes.Search) => catalog.fetchPracticeCatalog(search),
);
export const loadPracticeFacets = createServerOnlyFn(() =>
  catalog.fetchPracticeFacets(),
);
export const loadRelatedPracticeTasks = createServerOnlyFn(
  (topicId: string, excludeId: string, limit?: number) =>
    catalog.fetchRelatedTasks(topicId, excludeId, limit),
);
export const loadPracticeSuggestions = createServerOnlyFn(
  (search: PracticeCatalogTypes.Search) =>
    catalog.fetchPracticeSuggestions(search),
);
export const loadStandaloneTask = createServerOnlyFn((id: string) =>
  catalog.fetchStandaloneTask(id),
);
export const loadTaskSitemapIndex = createServerOnlyFn(() =>
  discovery.fetchTaskSitemapIndex(),
);
export const loadTaskSitemapPage = createServerOnlyFn((page: number) =>
  discovery.fetchTaskSitemapPage(page),
);
export const loadTaskSolution = createServerOnlyFn((id: string) =>
  lessons.fetchTaskSolution(id),
);
